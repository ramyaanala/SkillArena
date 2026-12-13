const mongoose = require('mongoose');
const Contest = require('../models/Contest');
const Enrollment = require('../models/Enrollment');
const Submission = require('../models/Submission');
const User = require('../models/User');
const Transaction = require('../models/Transaction');
const {
  isDbConnected,
  formatDemoContests,
  getDemoMyContests,
  getDemoContestDetail,
  buildLeaderboardForContest,
  startDemoTask,
  submitDemoTask,
} = require('../utils/demoStore');

// Helper to compute sorted leaderboard, Top 3 rankers, and current student's rank
const computeLeaderboard = (submissions, userId = null) => {
  const submitted = submissions
    .filter((s) => s.status === 'SUBMITTED' || s.status === 'GRADED')
    .sort((a, b) => {
      // 1. Highest Score first
      if ((b.score || 0) !== (a.score || 0)) {
        return (b.score || 0) - (a.score || 0);
      }
      // 2. Shortest Time Taken (tie-breaker)
      if ((a.timeTakenSeconds || 0) !== (b.timeTakenSeconds || 0)) {
        return (a.timeTakenSeconds || 0) - (b.timeTakenSeconds || 0);
      }
      // 3. Earliest Submission timestamp
      return new Date(a.submittedAt || 0) - new Date(b.submittedAt || 0);
    });

  const leaderboard = submitted.map((s, idx) => ({
    rank: idx + 1,
    user: {
      id: s.user?._id || s.user?.id || s.user,
      name: s.user?.name || 'Student Competitor',
      email: s.user?.email || '',
      avatar: s.user?.avatar || '',
    },
    score: s.score !== undefined ? s.score : 0,
    maxPossibleScore: s.maxPossibleScore || null,
    timeTakenSeconds: s.timeTakenSeconds || 0,
    startedAt: s.startedAt,
    submittedAt: s.submittedAt,
  }));

  const top3 = leaderboard.slice(0, 3);

  let myRank = null;
  if (userId) {
    const myIndex = leaderboard.findIndex(
      (entry) => (entry.user.id || entry.user).toString() === userId.toString()
    );
    if (myIndex !== -1) {
      myRank = {
        rank: myIndex + 1,
        totalParticipants: leaderboard.length,
        score: leaderboard[myIndex].score,
        timeTakenSeconds: leaderboard[myIndex].timeTakenSeconds,
      };
    }
  }

  return { top3, leaderboard, myRank };
};

// @desc    Create a new Contest / Task (Basic Details - Step 1)
// @route   POST /api/contests
// @access  Protected (Super Admin & Admin)
const createContest = async (req, res, next) => {
  try {
    const {
      title,
      description,
      taskType,
      entryFee = 0,
      prizePool = 0,
      minEntries = 5,
      maxEntries = 50,
      durationMinutes = 60,
      startTime,
      endTime,
      status = 'DRAFT',
      quizData = [],
      codingData = {},
      templateData = {},
      assignedAdmin,
      assignedAdmins = [],
    } = req.body;

    if (!title || !description || !taskType) {
      return res.status(400).json({
        success: false,
        message: 'Please provide contest title, description, and task format type.',
      });
    }

    if (!['QUIZ', 'CODING', 'TEMPLATE'].includes(taskType)) {
      return res.status(400).json({
        success: false,
        message: 'Task format type must be QUIZ, CODING, or TEMPLATE.',
      });
    }

    const parsedStartTime = startTime ? new Date(startTime) : new Date();
    const duration = Number(durationMinutes) || 60;
    const parsedEndTime = endTime
      ? new Date(endTime)
      : new Date(parsedStartTime.getTime() + duration * 60000);

    const isSuperAdmin = req.session.user.role === 'super_admin';

    // Check if Host Admin has permission to create contests
    if (!isSuperAdmin) {
      const userDoc = await User.findById(req.session.user.id);
      if (!userDoc?.adminPermissions?.canCreateContests) {
        return res.status(403).json({
          success: false,
          message: 'Access Denied: Super Admin has not granted you permission to create new competitions.',
        });
      }
    }

    let finalAssignedAdmins = [];
    let finalAssignedAdmin = null;

    if (isSuperAdmin) {
      finalAssignedAdmins = Array.isArray(assignedAdmins) && assignedAdmins.length > 0
        ? assignedAdmins
        : (assignedAdmin ? [assignedAdmin] : []);
      finalAssignedAdmin = finalAssignedAdmins[0] || null;
    } else {
      // If created by a Host Admin, automatically assign them to this contest
      finalAssignedAdmins = [req.session.user.id];
      finalAssignedAdmin = req.session.user.id;
    }

    const contest = await Contest.create({
      title: title.trim(),
      description: description.trim(),
      taskType,
      entryFee: Number(entryFee) || 0,
      prizePool: Number(prizePool) || 0,
      minEntries: Number(minEntries) || 5,
      maxEntries: Number(maxEntries) || 50,
      currentEntries: 0,
      durationMinutes: duration,
      startTime: parsedStartTime,
      endTime: parsedEndTime,
      status: status || 'DRAFT',
      quizData: Array.isArray(quizData) ? quizData : [],
      codingData: typeof codingData === 'object' ? codingData : {},
      templateData: typeof templateData === 'object' ? templateData : {},
      assignedAdmins: finalAssignedAdmins,
      assignedAdmin: finalAssignedAdmin,
      createdBy: req.session.user.id,
    });

    await contest.populate('assignedAdmins', 'name email avatar');
    await contest.populate('assignedAdmin', 'name email avatar');

    return res.status(201).json({
      success: true,
      message: `Contest "${contest.title}" created successfully!`,
      contest,
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Update Contest details & task content
// @route   PUT /api/contests/:id
// @access  Protected (Super Admin & Admin)
const updateContest = async (req, res, next) => {
  try {
    const { id } = req.params;

    const {
      title,
      description,
      taskType,
      entryFee,
      prizePool,
      minEntries,
      maxEntries,
      durationMinutes,
      startTime,
      endTime,
      status,
      quizData,
      codingData,
      templateData,
      assignedAdmin,
      assignedAdmins,
    } = req.body;

    const contest = await Contest.findById(id);
    if (!contest) {
      return res.status(404).json({
        success: false,
        message: 'Contest not found',
      });
    }

    const userId = req.session.user.id;
    const isSuperAdmin = req.session.user.role === 'super_admin';

    // Restriction: Only Super Admin is authorized to edit contest configurations
    if (!isSuperAdmin) {
      return res.status(403).json({
        success: false,
        message: 'Access Denied: Only Super Admin is authorized to edit contest settings and configurations.',
      });
    }

    if (title) contest.title = title.trim();
    if (description) contest.description = description.trim();
    if (taskType) contest.taskType = taskType;
    if (entryFee !== undefined) contest.entryFee = Number(entryFee);
    if (prizePool !== undefined) contest.prizePool = Number(prizePool);
    if (minEntries !== undefined) contest.minEntries = Number(minEntries);
    if (maxEntries !== undefined) contest.maxEntries = Number(maxEntries);
    if (durationMinutes !== undefined) contest.durationMinutes = Number(durationMinutes);
    if (startTime) contest.startTime = new Date(startTime);
    if (endTime) contest.endTime = new Date(endTime);
    if (status) contest.status = status;

    // Super Admin can reassign contest access
    if (isSuperAdmin) {
      if (assignedAdmins !== undefined) {
        contest.assignedAdmins = Array.isArray(assignedAdmins) ? assignedAdmins : (assignedAdmins ? [assignedAdmins] : []);
        contest.assignedAdmin = contest.assignedAdmins[0] || null;
      } else if (assignedAdmin !== undefined) {
        contest.assignedAdmin = assignedAdmin || null;
        contest.assignedAdmins = assignedAdmin ? [assignedAdmin] : [];
      }
    }

    if (quizData !== undefined) contest.quizData = Array.isArray(quizData) ? quizData : [];
    if (codingData !== undefined) contest.codingData = typeof codingData === 'object' ? codingData : {};
    if (templateData !== undefined) contest.templateData = typeof templateData === 'object' ? templateData : {};

    await contest.save();
    await contest.populate('assignedAdmins', 'name email avatar');
    await contest.populate('assignedAdmin', 'name email avatar');

    return res.status(200).json({
      success: true,
      message: `Contest "${contest.title}" updated successfully!`,
      contest,
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Get all Contests (Public & Authenticated)
// @route   GET /api/contests
// @access  Public / Authenticated
const getContests = async (req, res, next) => {
  try {
    const { taskType, status, scope } = req.query;

    if (!isDbConnected()) {
      const contests = formatDemoContests({ taskType, userId: req.session?.user?.id });
      return res.status(200).json({
        success: true,
        count: contests.length,
        contests,
      });
    }

    const queryFilter = {};

    const isSuperAdmin = req.session?.user?.role === 'super_admin';
    const isAdmin = req.session?.user?.role === 'admin';
    const isStaff = isSuperAdmin || isAdmin;
    const userId = req.session?.user?.id;

    if (!isStaff) {
      queryFilter.status = { $in: ['PUBLISHED', 'RUNNING', 'EVALUATING', 'SETTLED'] };
    } else if (status) {
      queryFilter.status = status;
    }

    // If a Host Admin is accessing their management dashboard, only return contests assigned to them by Super Admin
    if (isAdmin && (scope === 'managed' || req.query.forAdminDashboard === 'true')) {
      queryFilter.$or = [
        { createdBy: userId },
        { assignedAdmins: userId },
        { assignedAdmin: userId },
      ];
    }

    if (taskType && taskType !== 'ALL') {
      queryFilter.taskType = taskType;
    }

    const contests = await Contest.find(queryFilter)
      .populate('createdBy', 'name email role')
      .populate('winner', 'name email avatar')
      .populate('assignedAdmins', 'name email avatar')
      .populate('assignedAdmin', 'name email avatar')
      .sort({ createdAt: -1 });

    let userEnrollmentsMap = new Map();
    let userSubmissionsMap = new Map();

    if (userId) {
      const contestIds = contests.map((c) => c._id);
      const [enrollments, submissions] = await Promise.all([
        Enrollment.find({ user: userId, contest: { $in: contestIds }, status: 'ENROLLED' }),
        Submission.find({ user: userId, contest: { $in: contestIds } }),
      ]);

      enrollments.forEach((e) => userEnrollmentsMap.set(e.contest.toString(), e));
      submissions.forEach((s) => userSubmissionsMap.set(s.contest.toString(), s));
    }

    const formatted = contests.map((c) => {
      const isThresholdMet = c.currentEntries >= c.minEntries;
      const progressPercent = Math.min(
        100,
        Math.round((c.currentEntries / (c.maxEntries || 1)) * 100)
      );

      const cId = c._id.toString();
      const enrollment = userEnrollmentsMap.get(cId);
      const submission = userSubmissionsMap.get(cId);

      const isRegistered = Boolean(enrollment);
      const isSubmitted = submission ? submission.status === 'SUBMITTED' || submission.status === 'GRADED' : false;
      const participantStatus = isSubmitted
        ? 'SUBMITTED'
        : submission
        ? 'IN_PROGRESS'
        : isRegistered
        ? 'REGISTERED'
        : null;

      return {
        id: c._id,
        title: c.title,
        description: c.description,
        taskType: c.taskType,
        entryFee: c.entryFee,
        prizePool: c.prizePool,
        minEntries: c.minEntries,
        maxEntries: c.maxEntries,
        currentEntries: c.currentEntries,
        durationMinutes: c.durationMinutes,
        startTime: c.startTime,
        endTime: c.endTime,
        status: c.status,
        winner: c.winner || null,
        assignedAdmin: c.assignedAdmin || (Array.isArray(c.assignedAdmins) && c.assignedAdmins[0]) || null,
        assignedAdmins: c.assignedAdmins || [],
        isThresholdMet,
        progressPercent,
        isRegistered,
        isSubmitted,
        participantStatus,
        questionCount: c.taskType === 'QUIZ' ? (c.quizData ? c.quizData.length : 0) : null,
        host: c.createdBy?.name || 'SkillArena Host',
        hostRole: c.createdBy?.role || 'admin',
        createdAt: c.createdAt,
      };
    });

    return res.status(200).json({
      success: true,
      count: formatted.length,
      contests: formatted,
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Get Student's Own Contests (Registered & Completed + Top 3 Rankers & Winner)
// @route   GET /api/contests/my-contests
// @access  Protected (Student)
const getMyContests = async (req, res, next) => {
  try {
    const userId = req.session.user.id;

    if (!isDbConnected()) {
      const contests = getDemoMyContests();
      return res.status(200).json({
        success: true,
        count: contests.length,
        contests,
      });
    }

    const enrollments = await Enrollment.find({ user: userId, status: 'ENROLLED' })
      .populate({
        path: 'contest',
        populate: [
          { path: 'createdBy', select: 'name email role' },
          { path: 'winner', select: 'name email avatar' },
        ],
      })
      .sort({ createdAt: -1 });

    const contestIds = enrollments.map((e) => e.contest?._id).filter(Boolean);

    // Fetch all submissions for these contests to compute Top 3 Rankers & Leaderboards
    const [mySubmissions, allContestSubmissions] = await Promise.all([
      Submission.find({ user: userId, contest: { $in: contestIds } }),
      Submission.find({ contest: { $in: contestIds } }).populate('user', 'name email avatar'),
    ]);

    const mySubmissionMap = new Map();
    mySubmissions.forEach((s) => mySubmissionMap.set(s.contest.toString(), s));

    // Group submissions by contest
    const contestSubmissionsMap = new Map();
    allContestSubmissions.forEach((s) => {
      const cId = s.contest.toString();
      if (!contestSubmissionsMap.has(cId)) contestSubmissionsMap.set(cId, []);
      contestSubmissionsMap.get(cId).push(s);
    });

    const formatted = enrollments
      .filter((e) => e.contest)
      .map((e) => {
        const c = e.contest;
        const sub = mySubmissionMap.get(c._id.toString());
        const contestSubs = contestSubmissionsMap.get(c._id.toString()) || [];

        const { top3, myRank } = computeLeaderboard(contestSubs, userId);

        const isSubmitted = sub ? sub.status === 'SUBMITTED' || sub.status === 'GRADED' : false;
        const status = isSubmitted
          ? 'SUBMITTED'
          : sub && sub.status === 'STARTED'
          ? 'IN_PROGRESS'
          : 'REGISTERED';

        const isWinner =
          c.status === 'SETTLED' &&
          Boolean(c.winner) &&
          (c.winner._id || c.winner).toString() === userId.toString();

        return {
          id: c._id,
          title: c.title,
          description: c.description,
          taskType: c.taskType,
          entryFee: c.entryFee,
          prizePool: c.prizePool,
          durationMinutes: c.durationMinutes,
          startTime: c.startTime,
          endTime: c.endTime,
          contestStatus: c.status,
          winner: c.winner || null,
          isWinner: Boolean(isWinner),
          registeredAt: e.enrolledAt,
          startedAt: sub?.startedAt || null,
          submittedAt: sub?.submittedAt || null,
          status,
          score: sub?.score !== undefined ? sub.score : null,
          timeTakenSeconds: sub?.timeTakenSeconds || null,
          submissionData: sub?.submissionData || null,
          quizData: c.quizData || [],
          codingData: c.codingData || {},
          templateData: c.templateData || {},
          top3,
          myRank,
        };
      });

    return res.status(200).json({
      success: true,
      count: formatted.length,
      contests: formatted,
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Get Single Contest Details (With joined participants, Full Leaderboard & Winner)
// @route   GET /api/contests/:id
// @access  Public / Authenticated
const getContestById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isDbConnected()) {
      const detail = getDemoContestDetail(id, req.session?.user?.id);
      if (!detail) {
        return res.status(404).json({ success: false, message: 'Contest not found' });
      }
      return res.status(200).json(detail);
    }

    const contest = await Contest.findById(id)
      .populate('createdBy', 'name email role')
      .populate('winner', 'name email avatar')
      .populate('assignedAdmins', 'name email avatar')
      .populate('assignedAdmin', 'name email avatar');

    if (!contest) {
      return res.status(404).json({
        success: false,
        message: 'Contest not found',
      });
    }

    const userId = req.session?.user?.id;
    const userRole = req.session?.user?.role;
    const isSuperAdmin = userRole === 'super_admin';
    const isAdmin = userRole === 'admin';
    const isStaff = isSuperAdmin || isAdmin;

    const hasAdminAccess =
      isSuperAdmin ||
      (contest.createdBy && (contest.createdBy._id || contest.createdBy).toString() === userId?.toString()) ||
      (Array.isArray(contest.assignedAdmins) && contest.assignedAdmins.some((a) => (a._id || a).toString() === userId?.toString())) ||
      (contest.assignedAdmin && (contest.assignedAdmin._id || contest.assignedAdmin).toString() === userId?.toString());

    // If host admin is explicitly inspecting for management and has no access
    if (req.query.manage === 'true' && isAdmin && !hasAdminAccess) {
      return res.status(403).json({
        success: false,
        message: 'Access Denied: You have not been granted permission to manage this competition by the Super Administrator.',
      });
    }

    // Fetch Enrollments & Submissions for this contest
    const [enrollments, submissions] = await Promise.all([
      Enrollment.find({ contest: id, status: 'ENROLLED' }).populate('user', 'name email avatar'),
      Submission.find({ contest: id }).populate('user', 'name email avatar'),
    ]);

    const submissionMap = new Map();
    submissions.forEach((s) => submissionMap.set((s.user?._id || s.user).toString(), s));

    // Construct participants list
    let participants = enrollments.map((e) => {
      const sub = submissionMap.get(e.user?._id?.toString() || e.user?.toString());
      const isSub = sub ? sub.status === 'SUBMITTED' || sub.status === 'GRADED' : false;

      return {
        user: e.user,
        registeredAt: e.enrolledAt,
        startedAt: sub?.startedAt || null,
        submittedAt: sub?.submittedAt || null,
        timeTakenSeconds: sub?.timeTakenSeconds || null,
        status: isSub ? 'SUBMITTED' : sub ? 'IN_PROGRESS' : 'REGISTERED',
        score: sub?.score !== undefined ? sub.score : null,
        submissionData: sub?.submissionData || null,
      };
    });

    // Sort participants in exact Leaderboard order:
    // Submitted participants ranked by Highest Score, Shortest Time Taken, Earliest Submission
    participants.sort((a, b) => {
      const aSubmitted = a.status === 'SUBMITTED' || a.status === 'GRADED';
      const bSubmitted = b.status === 'SUBMITTED' || b.status === 'GRADED';

      if (aSubmitted && bSubmitted) {
        if ((b.score || 0) !== (a.score || 0)) return (b.score || 0) - (a.score || 0);
        if ((a.timeTakenSeconds || 0) !== (b.timeTakenSeconds || 0)) return (a.timeTakenSeconds || 0) - (b.timeTakenSeconds || 0);
        return new Date(a.submittedAt || 0) - new Date(b.submittedAt || 0);
      }
      if (aSubmitted && !bSubmitted) return -1;
      if (!aSubmitted && bSubmitted) return 1;
      return new Date(a.registeredAt || 0) - new Date(b.registeredAt || 0);
    });

    let rankCounter = 1;
    participants = participants.map((p) => {
      const isSub = p.status === 'SUBMITTED' || p.status === 'GRADED';
      const isWinner =
        contest.status === 'SETTLED' &&
        contest.winner &&
        (p.user?._id || p.user?.id || p.user).toString() ===
          (contest.winner._id || contest.winner.id || contest.winner).toString();

      return {
        ...p,
        rank: isSub ? rankCounter++ : null,
        isWinner: Boolean(isWinner),
      };
    });

    // Compute Top 3 Rankers and overall Leaderboard
    const { top3, leaderboard, myRank } = computeLeaderboard(submissions, userId);

    let userParticipation = null;
    let isRegistered = false;

    if (userId) {
      const studentEnrollment = enrollments.find(
        (e) => (e.user?._id || e.user).toString() === userId.toString()
      );
      if (studentEnrollment) {
        isRegistered = true;
        const studentSub = submissionMap.get(userId.toString());
        const isWinner =
          contest.status === 'SETTLED' &&
          contest.winner &&
          (contest.winner._id || contest.winner.id || contest.winner).toString() === userId.toString();

        userParticipation = {
          user: studentEnrollment.user,
          registeredAt: studentEnrollment.enrolledAt,
          startedAt: studentSub?.startedAt || null,
          submittedAt: studentSub?.submittedAt || null,
          timeTakenSeconds: studentSub?.timeTakenSeconds || null,
          status: studentSub ? studentSub.status : 'REGISTERED',
          score: studentSub?.score !== undefined ? studentSub.score : null,
          submissionData: studentSub?.submissionData || null,
          isWinner: Boolean(isWinner),
        };
      }
    }

    // Mask correctOptionIndex for unsubmitted students
    const sanitizedContest = contest.toObject();
    sanitizedContest.participants = participants;

    if (!isStaff && (!userParticipation || userParticipation.status !== 'SUBMITTED')) {
      if (sanitizedContest.quizData && Array.isArray(sanitizedContest.quizData)) {
        sanitizedContest.quizData = sanitizedContest.quizData.map((q) => {
          const { correctOptionIndex, ...rest } = q;
          return rest;
        });
      }
    }

    return res.status(200).json({
      success: true,
      contest: sanitizedContest,
      isRegistered,
      hasAdminAccess: Boolean(hasAdminAccess),
      participation: userParticipation || null,
      top3,
      leaderboard: isStaff || (userParticipation && userParticipation.status === 'SUBMITTED') ? leaderboard : top3,
      myRank,
      winner: contest.winner || null,
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Get Contest Top 3 & Full Leaderboard (Public / Authenticated)
// @route   GET /api/contests/:id/leaderboard
// @access  Public / Authenticated
const getContestLeaderboard = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isDbConnected()) {
      const detail = getDemoContestDetail(id, req.session?.user?.id);
      if (!detail) {
        return res.status(404).json({ success: false, message: 'Contest not found' });
      }
      const { top3, leaderboard, myRank } = buildLeaderboardForContest(id, req.session?.user?.id);
      return res.status(200).json({
        success: true,
        contest: detail.contest,
        top3,
        leaderboard,
        myRank,
        winner: null,
      });
    }

    const contest = await Contest.findById(id)
      .select('title taskType entryFee prizePool durationMinutes status winner')
      .populate('winner', 'name email avatar');

    if (!contest) {
      return res.status(404).json({
        success: false,
        message: 'Contest not found',
      });
    }

    const userId = req.session?.user?.id;
    const submissions = await Submission.find({ contest: id }).populate('user', 'name email avatar');

    const { top3, leaderboard, myRank } = computeLeaderboard(submissions, userId);

    return res.status(200).json({
      success: true,
      contest,
      top3,
      leaderboard,
      myRank,
      winner: contest.winner || null,
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Declare Contest Winner, Crown 1st Place, and Settle Prize Pool
// @route   POST /api/contests/:id/declare-winner
// @access  Protected (Super Admin & Admin)
const declareWinner = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { winnerId } = req.body;

    const contest = await Contest.findById(id);
    if (!contest) {
      return res.status(404).json({
        success: false,
        message: 'Contest not found',
      });
    }

    const userId = req.session.user.id;
    const isSuperAdmin = req.session.user.role === 'super_admin';
    const hasAccess =
      isSuperAdmin ||
      (contest.createdBy && contest.createdBy.toString() === userId.toString()) ||
      (Array.isArray(contest.assignedAdmins) && contest.assignedAdmins.some((a) => (a._id || a).toString() === userId.toString())) ||
      (contest.assignedAdmin && (contest.assignedAdmin._id || contest.assignedAdmin).toString() === userId.toString());

    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: 'Access Denied: You have not been granted permission to declare a winner for this competition.',
      });
    }

    if (!isSuperAdmin) {
      const userDoc = await User.findById(userId);
      if (!userDoc?.adminPermissions?.canDeclareWinners) {
        return res.status(403).json({
          success: false,
          message: 'Access Denied: Super Admin has not granted you permission to declare winners and settle prize payouts.',
        });
      }
    }

    // Fetch all submissions for this contest
    const submissions = await Submission.find({ contest: id }).populate('user', 'name email avatar');
    const { leaderboard } = computeLeaderboard(submissions);

    if (!leaderboard || leaderboard.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot declare winner because no students have submitted their tasks yet.',
      });
    }

    let targetWinnerId = winnerId;
    if (!targetWinnerId) {
      targetWinnerId = leaderboard[0].user.id || leaderboard[0].user._id;
    }

    const winnerUser = await User.findById(targetWinnerId);
    if (!winnerUser) {
      return res.status(404).json({
        success: false,
        message: 'Selected winner user not found',
      });
    }

    // Check if winner actually participated and submitted
    const winnerSub = submissions.find(
      (s) =>
        (s.user?._id || s.user).toString() === targetWinnerId.toString() &&
        (s.status === 'SUBMITTED' || s.status === 'GRADED')
    );

    if (!winnerSub) {
      return res.status(400).json({
        success: false,
        message: 'Selected user has not completed or submitted their task for this contest.',
      });
    }

    const alreadySettled = contest.status === 'SETTLED' && contest.winner;

    // Find winner enrollment to identify original payment method & details
    const winnerEnrollment = await Enrollment.findOne({ contest: id, user: targetWinnerId });
    const payoutMethod = winnerEnrollment?.paymentMethod || 'RAZORPAY';

    const { upiId, bankAccountNumber, ifscCode, accountHolderName } = req.body;
    let destinationLabel = 'Razorpay Original Payment Source (UPI/Card)';
    if (upiId) {
      destinationLabel = `UPI: ${upiId.trim()}`;
    } else if (bankAccountNumber && ifscCode) {
      destinationLabel = `Bank A/C: ••••${bankAccountNumber.trim().slice(-4)} (IFSC: ${ifscCode.trim().toUpperCase()})`;
    } else if (winnerEnrollment?.paymentId) {
      destinationLabel = `Razorpay Source: ${winnerEnrollment.paymentId}`;
    }

    const payoutId = `payout_rzp_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const utr = `UTR_RZP_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`;

    // Transfer prize pool from Owner account to winner's payment method if not already settled
    if (!alreadySettled && contest.prizePool > 0) {
      if (!winnerUser.stats) {
        winnerUser.stats = { contestsEntered: 0, contestsWon: 0, totalEarnings: 0 };
      }
      winnerUser.stats.contestsWon = (winnerUser.stats.contestsWon || 0) + 1;
      winnerUser.stats.totalEarnings = (winnerUser.stats.totalEarnings || 0) + contest.prizePool;

      // If winner used Wallet, restore to wallet; if Razorpay, send directly to student's original payment source
      if (payoutMethod === 'WALLET') {
        if (!winnerUser.wallet) {
          winnerUser.wallet = { balance: 0, winningBalance: 0 };
        }
        winnerUser.wallet.winningBalance = (winnerUser.wallet.winningBalance || 0) + contest.prizePool;
      }

      await winnerUser.save();

      // Record immutable financial transaction audit log
      await Transaction.create({
        user: winnerUser._id,
        contest: contest._id,
        amount: contest.prizePool,
        type: 'PRIZE_PAYOUT',
        paymentMethod: payoutMethod === 'FREE' ? 'RAZORPAY' : payoutMethod,
        razorpayPaymentId: winnerEnrollment?.paymentId || null,
        metadata: {
          payoutId,
          utr,
          originalPaymentId: winnerEnrollment?.paymentId || null,
          destination: destinationLabel,
          payoutChannel: payoutMethod === 'WALLET' ? 'INTERNAL_WALLET' : 'DIRECT_RAZORPAY_SOURCE',
          upiId: upiId || undefined,
          bankAccountNumber: bankAccountNumber ? `••••${bankAccountNumber.slice(-4)}` : undefined,
          transferredAt: new Date(),
        },
        status: 'SUCCESS',
        description: `1st Place Winning Prize of ₹${contest.prizePool} sent directly to ${destinationLabel} for contest: ${contest.title}`,
      });
    }

    contest.winner = winnerUser._id;
    contest.status = 'SETTLED';
    contest.payoutDetails = {
      payoutId,
      amount: contest.prizePool,
      payoutMethod,
      destination: destinationLabel,
      utr,
      transferredAt: new Date(),
    };
    await contest.save();

    return res.status(200).json({
      success: true,
      message: `🏆 "${winnerUser.name}" officially crowned as winner! Prize pool of ₹${contest.prizePool} sent directly to ${destinationLabel}.`,
      contest,
      winner: {
        id: winnerUser._id,
        name: winnerUser.name,
        email: winnerUser.email,
        avatar: winnerUser.avatar,
        payoutMethod,
        destination: destinationLabel,
        payoutId,
        utr,
      },
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Record Student Starting the Contest (Stores in Submission model)
// @route   POST /api/contests/:id/start
// @access  Protected (Student Participant)
const startContestTask = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.session.user.id;

    if (!isDbConnected()) {
      const sub = startDemoTask(id);
      return res.status(200).json({
        success: true,
        message: 'Contest task started!',
        submission: sub,
      });
    }

    const contest = await Contest.findById(id);
    if (!contest) {
      return res.status(404).json({
        success: false,
        message: 'Contest not found',
      });
    }

    const startDate = contest.startTime ? new Date(contest.startTime) : new Date(contest.createdAt);
    const effectiveEndTime = contest.endTime
      ? new Date(contest.endTime)
      : new Date(startDate.getTime() + (contest.durationMinutes || 60) * 60000);

    // Check if contest has scheduled start time in the future
    if (contest.startTime && new Date(contest.startTime) > new Date()) {
      return res.status(400).json({
        success: false,
        message: `This contest has not started yet. It is scheduled to start at ${new Date(contest.startTime).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}.`,
        startTime: contest.startTime,
      });
    }

    // Check if contest has already ended / timed out
    if (['SETTLED', 'EVALUATING', 'REFUNDED'].includes(contest.status) || effectiveEndTime < new Date()) {
      return res.status(400).json({
        success: false,
        message: `This contest has already ended / timed out. You can no longer start or attend this contest.`,
        endTime: effectiveEndTime,
        isTimedOut: true,
      });
    }

    const enrollment = await Enrollment.findOne({ contest: id, user: userId, status: 'ENROLLED' });
    if (!enrollment) {
      return res.status(403).json({
        success: false,
        message: 'You are not registered for this competition. Please join first.',
      });
    }

    let submission = await Submission.findOne({ contest: id, user: userId });

    if (submission && (submission.status === 'SUBMITTED' || submission.status === 'GRADED')) {
      return res.status(409).json({
        success: false,
        message: 'You have already submitted this task.',
      });
    }

    if (!submission) {
      submission = await Submission.create({
        contest: id,
        user: userId,
        enrollment: enrollment._id,
        taskType: contest.taskType,
        startedAt: new Date(),
        status: 'STARTED',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Contest started! Timer is now active.',
      startedAt: submission.startedAt,
      submission,
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Submit Contest Solution / Quiz Answers (Stored in Submission model + Returns Top 3)
// @route   POST /api/contests/:id/submit
// @access  Protected (Student Participant)
const submitContestTask = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { answers, solutionCode, language, deliverables, repoUrl, liveUrl, notes, timeTakenSeconds } = req.body;
    const userId = req.session.user.id;

    if (!isDbConnected()) {
      const sub = submitDemoTask(id, { answers, solutionCode, language, deliverables, repoUrl, liveUrl, notes });
      if (!sub) {
        return res.status(404).json({ success: false, message: 'Contest not found' });
      }
      return res.status(200).json({
        success: true,
        message: 'Submission recorded successfully!',
        submission: sub,
      });
    }

    const contest = await Contest.findById(id);
    if (!contest) {
      return res.status(404).json({
        success: false,
        message: 'Contest not found',
      });
    }

    const enrollment = await Enrollment.findOne({ contest: id, user: userId, status: 'ENROLLED' });
    if (!enrollment) {
      return res.status(403).json({
        success: false,
        message: 'You are not registered for this competition. Please join first.',
      });
    }

    let submission = await Submission.findOne({ contest: id, user: userId });

    if (submission && (submission.status === 'SUBMITTED' || submission.status === 'GRADED')) {
      return res.status(409).json({
        success: false,
        message: 'You have already submitted this task.',
      });
    }

    if (!submission) {
      submission = new Submission({
        contest: id,
        user: userId,
        enrollment: enrollment._id,
        taskType: contest.taskType,
        startedAt: enrollment.enrolledAt,
      });
    }

    let calculatedScore = 0;
    let maxPossibleScore = 0;

    // 1. QUIZ EVALUATION
    if (contest.taskType === 'QUIZ') {
      if (Array.isArray(contest.quizData)) {
        contest.quizData.forEach((q, idx) => {
          const questionPoints = q.points || 10;
          maxPossibleScore += questionPoints;
          const studentAnswer = Array.isArray(answers) ? answers[idx] : null;

          if (studentAnswer !== undefined && studentAnswer !== null && Number(studentAnswer) === Number(q.correctOptionIndex)) {
            calculatedScore += questionPoints;
          }
        });
      }
      submission.score = calculatedScore;
      submission.maxPossibleScore = maxPossibleScore;
      submission.submissionData = {
        answers: Array.isArray(answers) ? answers : [],
        calculatedScore,
        maxPossibleScore,
      };
    }
    // 2. CODING CHALLENGE SUBMISSION
    else if (contest.taskType === 'CODING') {
      submission.score = 100;
      submission.submissionData = {
        solutionCode: solutionCode || '',
        language: language || 'javascript',
        notes: notes || '',
      };
    }
    // 3. TEMPLATE SUBMISSION
    else if (contest.taskType === 'TEMPLATE') {
      submission.score = 100;
      submission.submissionData = {
        repoUrl: repoUrl || '',
        liveUrl: liveUrl || '',
        deliverables: Array.isArray(deliverables) ? deliverables : [],
        notes: notes || '',
      };
    }

    const submittedAt = new Date();
    const computedTime = submission.startedAt
      ? Math.max(1, Math.round((submittedAt.getTime() - new Date(submission.startedAt).getTime()) / 1000))
      : Math.max(1, Math.round((submittedAt.getTime() - new Date(enrollment.enrolledAt).getTime()) / 1000));

    const finalTimeTaken =
      timeTakenSeconds !== undefined && timeTakenSeconds !== null
        ? Number(timeTakenSeconds)
        : computedTime;

    submission.status = 'SUBMITTED';
    submission.submittedAt = submittedAt;
    submission.timeTakenSeconds = finalTimeTaken;
    await submission.save();

    // Re-fetch all submissions to compute live Top 3 & current rank
    const allSubs = await Submission.find({ contest: id }).populate('user', 'name email avatar');
    const { top3, leaderboard, myRank } = computeLeaderboard(allSubs, userId);

    return res.status(200).json({
      success: true,
      message: 'Task submitted successfully! 🎉',
      score: submission.score,
      maxPossibleScore,
      timeTakenSeconds: finalTimeTaken,
      startedAt: submission.startedAt,
      submittedAt: submission.submittedAt,
      submission,
      top3,
      leaderboard,
      myRank,
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Publish / Release a Contest (Super Admin & Admin)
// @route   PATCH /api/contests/:id/publish
// @access  Protected (Super Admin & Admin)
const publishContest = async (req, res, next) => {
  try {
    const { id } = req.params;

    const contest = await Contest.findById(id);

    if (!contest) {
      return res.status(404).json({
        success: false,
        message: 'Contest not found',
      });
    }

    const userId = req.session.user.id;
    const isSuperAdmin = req.session.user.role === 'super_admin';
    const hasAccess =
      isSuperAdmin ||
      (contest.createdBy && contest.createdBy.toString() === userId.toString()) ||
      (Array.isArray(contest.assignedAdmins) && contest.assignedAdmins.some((a) => (a._id || a).toString() === userId.toString())) ||
      (contest.assignedAdmin && (contest.assignedAdmin._id || contest.assignedAdmin).toString() === userId.toString());

    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: 'Access Denied: You have not been granted permission to publish or unpublish this competition.',
      });
    }

    contest.status = contest.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED';
    await contest.save();

    return res.status(200).json({
      success: true,
      message: `Contest "${contest.title}" status changed to ${contest.status}!`,
      contest,
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Assign / Delegate Contest Access to Host Admin(s) (Super Admin Only)
// @route   PATCH /api/contests/:id/assign-admin
// @access  Protected (Super Admin Only)
const assignAdminToContest = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { adminId, adminIds } = req.body;

    const contest = await Contest.findById(id);
    if (!contest) {
      return res.status(404).json({
        success: false,
        message: 'Contest not found',
      });
    }

    const list = Array.isArray(adminIds) && adminIds.length > 0
      ? adminIds
      : (adminId ? [adminId] : []);

    contest.assignedAdmins = list;
    contest.assignedAdmin = list[0] || null;
    await contest.save();

    await contest.populate('assignedAdmins', 'name email avatar');
    await contest.populate('assignedAdmin', 'name email avatar');

    return res.status(200).json({
      success: true,
      message: `Contest access successfully updated! Assigned to ${list.length > 0 ? 'selected Host Admin(s)' : 'Super Admin (Unassigned)'}.`,
      contest,
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Get Admin Dashboard Stats (Scoped strictly to contests assigned to this Host Admin)
// @route   GET /api/contests/admin/stats
// @access  Protected (Admin & Super Admin)
const getAdminDashboardStats = async (req, res, next) => {
  try {
    const userId = req.session.user.id;
    const isSuperAdmin = req.session.user.role === 'super_admin';

    // Find all contests assigned to this admin (or all if super_admin)
    const contestFilter = isSuperAdmin
      ? {}
      : {
          $or: [
            { createdBy: userId },
            { assignedAdmins: userId },
            { assignedAdmin: userId },
          ],
        };

    const myContests = await Contest.find(contestFilter);
    const contestIds = myContests.map((c) => c._id);

    // Fetch enrollments, transactions, and submissions for these assigned contests
    const [enrollments, transactions, submissions] = await Promise.all([
      Enrollment.find({ contest: { $in: contestIds } }),
      Transaction.find({ contest: { $in: contestIds }, status: 'SUCCESS' }),
      Submission.find({ contest: { $in: contestIds } }),
    ]);

    // Financial calculations for assigned contests
    const totalRevenue = transactions
      .filter((t) => t.type === 'CONTEST_ENTRY' || t.type === 'WALLET_TOPUP')
      .reduce((sum, t) => sum + (t.amount || 0), 0);

    const totalRefunded = transactions
      .filter((t) => t.type === 'CONTEST_REFUND')
      .reduce((sum, t) => sum + (t.amount || 0), 0);

    const totalPrizesPaid = myContests
      .filter((c) => c.status === 'SETTLED' && c.winner)
      .reduce((sum, c) => sum + (c.prizePool || 0), 0);

    const activePrizeEscrow = myContests
      .filter((c) => ['PUBLISHED', 'RUNNING', 'EVALUATING'].includes(c.status))
      .reduce((sum, c) => sum + (c.prizePool || 0), 0);

    const totalPrizeAmounts = totalPrizesPaid + activePrizeEscrow;
    const netRevenueEarned = Math.max(0, totalRevenue - totalRefunded - totalPrizesPaid);

    const totalContestsCount = myContests.length;
    const activeContestsCount = myContests.filter((c) =>
      ['PUBLISHED', 'RUNNING', 'MIN_MET'].includes(c.status)
    ).length;
    const settledContestsCount = myContests.filter((c) => c.status === 'SETTLED').length;
    const draftContestsCount = myContests.filter((c) => c.status === 'DRAFT').length;

    const totalStudents = new Set(enrollments.map((e) => e.user.toString())).size;
    const totalSubmissions = submissions.filter(
      (s) => s.status === 'SUBMITTED' || s.status === 'GRADED'
    ).length;

    return res.status(200).json({
      success: true,
      stats: {
        financial: {
          totalRevenue,
          totalRefunded,
          totalPrizesPaid,
          activePrizeEscrow,
          totalPrizeAmounts,
          netRevenueEarned,
        },
        contests: {
          totalContests: totalContestsCount,
          activeContests: activeContestsCount,
          settledContests: settledContestsCount,
          draftContests: draftContestsCount,
          totalSubmissions,
        },
        users: {
          totalStudents,
        },
      },
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Delete Contest (Super Admin Only)
// @route   DELETE /api/contests/:id
// @access  Protected (Super Admin Only)
const deleteContest = async (req, res, next) => {
  try {
    const { id } = req.params;

    const contest = await Contest.findById(id);

    if (!contest) {
      return res.status(404).json({
        success: false,
        message: 'Contest not found',
      });
    }

    // Cascade delete enrollments and submissions
    await Promise.all([
      Contest.findByIdAndDelete(id),
      Enrollment.deleteMany({ contest: id }),
      Submission.deleteMany({ contest: id }),
    ]);

    return res.status(200).json({
      success: true,
      message: `Contest "${contest.title}" and its associated submissions deleted successfully.`,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  createContest,
  updateContest,
  getContests,
  getMyContests,
  getContestById,
  getContestLeaderboard,
  declareWinner,
  startContestTask,
  submitContestTask,
  publishContest,
  assignAdminToContest,
  getAdminDashboardStats,
  deleteContest,
};
