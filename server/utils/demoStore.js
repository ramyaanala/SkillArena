const crypto = require('crypto');
const mongoose = require('mongoose');

const DEMO_USER_ID = '000000000000000000000001';
const DEMO_CONTEST_QUIZ_ID = '670000000000000000000001';
const DEMO_CONTEST_CODING_ID = '670000000000000000000002';
const DEMO_CONTEST_TEMPLATE_ID = '670000000000000000000003';
const DEMO_EMAIL = 'student@contest.com';
const DEMO_PASSWORD = 'password123';

const isDbConnected = () => mongoose.connection.readyState === 1;

// Active bearer tokens for demo sessions (works even when third-party iframe cookies are blocked)
const activeDemoTokens = new Set();

const createDemoToken = () => {
  const token = crypto.randomBytes(24).toString('hex');
  activeDemoTokens.add(token);
  return token;
};

const isValidDemoToken = (token) => Boolean(token && activeDemoTokens.has(token));

const revokeDemoToken = (token) => {
  if (token) activeDemoTokens.delete(token);
};

const extractBearerToken = (req) => {
  const authHeader = req?.headers?.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
};

const isDemoRequestAuthorized = (req) => {
  if (req?.session?.user?.id === DEMO_USER_ID) return true;
  const token = extractBearerToken(req);
  return isValidDemoToken(token);
};

const demoUser = {
  id: DEMO_USER_ID,
  _id: DEMO_USER_ID,
  name: 'Alex Student',
  email: DEMO_EMAIL,
  role: 'customer',
  avatar: '',
  wallet: {
    balance: 250,
    winningBalance: 50,
  },
  stats: {
    contestsEntered: 2,
    contestsWon: 1,
    totalEarnings: 50,
  },
  adminPermissions: {},
};

const now = Date.now();
const hour = 60 * 60 * 1000;
const day = 24 * hour;

const demoContests = [
  {
    _id: '670000000000000000000001',
    id: '670000000000000000000001',
    title: 'JavaScript Fundamentals Blitz Quiz',
    description:
      'Test your mastery of closures, promises, event loop, and ES6+ patterns in this fast-paced multiple choice sprint.',
    taskType: 'QUIZ',
    entryFee: 25,
    prizePool: 500,
    minEntries: 5,
    maxEntries: 50,
    currentEntries: 12,
    durationMinutes: 15,
    startTime: new Date(now - 2 * hour).toISOString(),
    endTime: new Date(now + 7 * day).toISOString(),
    status: 'RUNNING',
    winner: null,
    host: 'SkillArena Host',
    hostRole: 'admin',
    createdAt: new Date(now - day).toISOString(),
    quizData: [
      {
        question: 'Which method schedules a callback to run after the current call stack clears as a microtask?',
        options: ['setTimeout(fn, 0)', 'Promise.resolve().then(fn)', 'setInterval(fn, 0)', 'requestAnimationFrame(fn)'],
        correctOptionIndex: 1,
      },
      {
        question: 'What is the output of typeof null in JavaScript?',
        options: ['"null"', '"undefined"', '"object"', '"boolean"'],
        correctOptionIndex: 2,
      },
      {
        question: 'Which array method returns a new array without mutating the original array?',
        options: ['splice()', 'sort()', 'reverse()', 'map()'],
        correctOptionIndex: 3,
      },
      {
        question: 'What does the nullish coalescing operator (??) treat as nullish?',
        options: ['0 and ""', 'false and NaN', 'null and undefined', 'All falsy values'],
        correctOptionIndex: 2,
      },
    ],
    codingData: {},
    templateData: {},
  },
  {
    _id: DEMO_CONTEST_CODING_ID,
    id: DEMO_CONTEST_CODING_ID,
    title: 'Algorithmic Sprint: Two-Pointer Mastery',
    description:
      'Solve a classic array optimization challenge with clean O(n) time complexity and clear edge-case handling.',
    taskType: 'CODING',
    entryFee: 50,
    prizePool: 1200,
    minEntries: 5,
    maxEntries: 40,
    currentEntries: 8,
    durationMinutes: 45,
    startTime: new Date(now - hour).toISOString(),
    endTime: new Date(now + 5 * day).toISOString(),
    status: 'PUBLISHED',
    winner: null,
    host: 'SkillArena Host',
    hostRole: 'admin',
    createdAt: new Date(now - 2 * day).toISOString(),
    quizData: [],
    codingData: {
      problemStatement:
        'Given a sorted array of integers and a target sum, return the 1-based indices of the two numbers that add up to target.',
      constraints: '2 <= nums.length <= 10^5, -10^9 <= nums[i] <= 10^9',
      sampleInput: 'nums = [2, 7, 11, 15], target = 9',
      sampleOutput: '[1, 2]',
    },
    templateData: {},
  },
  {
    _id: DEMO_CONTEST_TEMPLATE_ID,
    id: DEMO_CONTEST_TEMPLATE_ID,
    title: 'SaaS Landing Page UI Blueprint',
    description:
      'Submit a structured design plan or Figma/GitHub prototype link for a conversion-focused developer tool landing page.',
    taskType: 'TEMPLATE',
    entryFee: 0,
    prizePool: 300,
    minEntries: 3,
    maxEntries: 30,
    currentEntries: 6,
    durationMinutes: 60,
    startTime: new Date(now - 3 * hour).toISOString(),
    endTime: new Date(now + 10 * day).toISOString(),
    status: 'PUBLISHED',
    winner: null,
    host: 'SkillArena Host',
    hostRole: 'admin',
    createdAt: new Date(now - 3 * day).toISOString(),
    quizData: [],
    codingData: {},
    templateData: {
      prompt:
        'Design a clean, responsive hero section, feature comparison grid, and pricing table. Submit your live preview or repository URL with brief design notes.',
    },
  },
];

// Mutable in-memory state for the demo student
const demoEnrollments = new Map();

const demoSubmissions = new Map();

const demoTransactions = [
  {
    _id: 'demo-tx-1',
    user: DEMO_USER_ID,
    type: 'WALLET_TOPUP',
    amount: 250,
    status: 'SUCCESS',
    description: 'Demo Starter Wallet Credit',
    createdAt: new Date(now - 3 * day).toISOString(),
  },
  {
    _id: 'demo-tx-2',
    user: DEMO_USER_ID,
    type: 'PRIZE_PAYOUT',
    amount: 50,
    status: 'SUCCESS',
    description: 'Runner-up Prize — Weekly Logic Sprint',
    createdAt: new Date(now - 2 * day).toISOString(),
  },
  {
    _id: 'demo-tx-3',
    user: DEMO_USER_ID,
    contest: {
      _id: '670000000000000000000001',
      title: 'JavaScript Fundamentals Blitz Quiz',
      taskType: 'QUIZ',
      entryFee: 25,
      prizePool: 500,
      status: 'RUNNING',
    },
    type: 'CONTEST_ENTRY',
    amount: 25,
    status: 'SUCCESS',
    description: 'Entry fee for JavaScript Fundamentals Blitz Quiz',
    createdAt: new Date(now - 90 * 60 * 1000).toISOString(),
  },
];

const peerSubmissions = [
  {
    contestId: '670000000000000000000001',
    user: { id: 'peer-1', name: 'Priya Nair', email: 'priya@example.com', avatar: '' },
    score: 4,
    maxPossibleScore: 4,
    timeTakenSeconds: 185,
    submittedAt: new Date(now - 60 * 60 * 1000).toISOString(),
  },
  {
    contestId: '670000000000000000000001',
    user: { id: 'peer-2', name: 'Rohan Mehta', email: 'rohan@example.com', avatar: '' },
    score: 3,
    maxPossibleScore: 4,
    timeTakenSeconds: 210,
    submittedAt: new Date(now - 45 * 60 * 1000).toISOString(),
  },
];

const verifyDemoCredentials = (email, password) => {
  if (!email || !password) return false;
  return email.toLowerCase().trim() === DEMO_EMAIL && password === DEMO_PASSWORD;
};

const getDemoUserResponse = () => ({
  id: demoUser.id,
  name: demoUser.name,
  email: demoUser.email,
  role: demoUser.role,
  avatar: demoUser.avatar,
  wallet: { ...demoUser.wallet },
  stats: { ...demoUser.stats },
  adminPermissions: {},
});

const buildLeaderboardForContest = (contestId, userId) => {
  const entries = peerSubmissions
    .filter((s) => s.contestId === contestId)
    .map((s) => ({ ...s }));

  const mySub = demoSubmissions.get(contestId);
  if (mySub && (mySub.status === 'SUBMITTED' || mySub.status === 'GRADED')) {
    entries.push({
      contestId,
      user: { id: demoUser.id, name: demoUser.name, email: demoUser.email, avatar: '' },
      score: mySub.score || 0,
      maxPossibleScore: mySub.maxPossibleScore || null,
      timeTakenSeconds: mySub.timeTakenSeconds || 0,
      submittedAt: mySub.submittedAt,
    });
  }

  entries.sort((a, b) => {
    if ((b.score || 0) !== (a.score || 0)) return (b.score || 0) - (a.score || 0);
    return (a.timeTakenSeconds || 0) - (b.timeTakenSeconds || 0);
  });

  const leaderboard = entries.map((e, idx) => ({
    rank: idx + 1,
    user: e.user,
    score: e.score,
    maxPossibleScore: e.maxPossibleScore,
    timeTakenSeconds: e.timeTakenSeconds,
    submittedAt: e.submittedAt,
  }));

  const top3 = leaderboard.slice(0, 3);
  let myRank = null;
  if (userId) {
    const idx = leaderboard.findIndex((entry) => entry.user.id === userId);
    if (idx !== -1) {
      myRank = {
        rank: idx + 1,
        totalParticipants: leaderboard.length,
        score: leaderboard[idx].score,
        timeTakenSeconds: leaderboard[idx].timeTakenSeconds,
      };
    }
  }

  return { top3, leaderboard, myRank };
};

const formatDemoContests = ({ taskType, userId } = {}) => {
  return demoContests
    .filter((c) => !taskType || taskType === 'ALL' || c.taskType === taskType)
    .map((c) => {
      const isRegistered = userId === DEMO_USER_ID && demoEnrollments.has(c._id);
      const sub = userId === DEMO_USER_ID ? demoSubmissions.get(c._id) : null;
      const isSubmitted = sub ? sub.status === 'SUBMITTED' || sub.status === 'GRADED' : false;
      const participantStatus = isSubmitted
        ? 'SUBMITTED'
        : sub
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
        winner: c.winner,
        assignedAdmin: null,
        assignedAdmins: [],
        isThresholdMet: c.currentEntries >= c.minEntries,
        progressPercent: Math.min(100, Math.round((c.currentEntries / (c.maxEntries || 1)) * 100)),
        isRegistered,
        isSubmitted,
        participantStatus,
        questionCount: c.taskType === 'QUIZ' ? c.quizData.length : null,
        host: c.host,
        hostRole: c.hostRole,
        createdAt: c.createdAt,
      };
    });
};

const getDemoMyContests = () => {
  return Array.from(demoEnrollments.values())
    .map((enrollment) => {
      const c = demoContests.find((item) => item._id === enrollment.contestId);
      if (!c) return null;
      const sub = demoSubmissions.get(c._id);
      const isSubmitted = sub ? sub.status === 'SUBMITTED' || sub.status === 'GRADED' : false;
      const status = isSubmitted ? 'SUBMITTED' : sub ? 'IN_PROGRESS' : 'REGISTERED';
      const { top3, myRank } = buildLeaderboardForContest(c._id, DEMO_USER_ID);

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
        winner: c.winner,
        isWinner: false,
        registeredAt: enrollment.enrolledAt,
        startedAt: sub?.startedAt || null,
        submittedAt: sub?.submittedAt || null,
        status,
        score: sub?.score !== undefined ? sub.score : null,
        timeTakenSeconds: sub?.timeTakenSeconds || null,
        submissionData: sub?.submissionData || null,
        quizData: c.quizData,
        codingData: c.codingData,
        templateData: c.templateData,
        top3,
        myRank,
      };
    })
    .filter(Boolean);
};

const getDemoContestDetail = (contestId, userId) => {
  const contest = demoContests.find((c) => c._id === contestId);
  if (!contest) return null;

  const isRegistered = userId === DEMO_USER_ID && demoEnrollments.has(contestId);
  const sub = userId === DEMO_USER_ID ? demoSubmissions.get(contestId) : null;
  const enrollment = demoEnrollments.get(contestId);
  const { top3, leaderboard, myRank } = buildLeaderboardForContest(contestId, userId);

  const sanitized = { ...contest, participants: [] };
  if (!sub || sub.status !== 'SUBMITTED') {
    sanitized.quizData = (contest.quizData || []).map(({ correctOptionIndex, ...rest }) => rest);
  }

  return {
    success: true,
    contest: sanitized,
    isRegistered,
    hasAdminAccess: false,
    participation: isRegistered
      ? {
          user: { id: demoUser.id, name: demoUser.name, email: demoUser.email, avatar: '' },
          registeredAt: enrollment.enrolledAt,
          startedAt: sub?.startedAt || null,
          submittedAt: sub?.submittedAt || null,
          timeTakenSeconds: sub?.timeTakenSeconds || null,
          status: sub ? sub.status : 'REGISTERED',
          score: sub?.score !== undefined ? sub.score : null,
          submissionData: sub?.submissionData || null,
          isWinner: false,
        }
      : null,
    top3,
    leaderboard: sub && sub.status === 'SUBMITTED' ? leaderboard : top3,
    myRank,
    winner: null,
  };
};

const startDemoTask = (contestId) => {
  const existing = demoSubmissions.get(contestId);
  if (existing) return existing;
  const sub = {
    contestId,
    status: 'STARTED',
    startedAt: new Date().toISOString(),
    submittedAt: null,
    score: 0,
    timeTakenSeconds: 0,
    submissionData: null,
  };
  demoSubmissions.set(contestId, sub);
  return sub;
};

const submitDemoTask = (contestId, submissionData) => {
  const contest = demoContests.find((c) => c._id === contestId);
  if (!contest) return null;

  const existing = startDemoTask(contestId);
  const submittedAt = new Date();
  const timeTakenSeconds = Math.max(
    1,
    Math.round((submittedAt.getTime() - new Date(existing.startedAt).getTime()) / 1000)
  );

  let score = 0;
  let maxPossibleScore = null;
  if (contest.taskType === 'QUIZ' && Array.isArray(contest.quizData)) {
    maxPossibleScore = contest.quizData.length;
    const answers = submissionData?.answers || {};
    contest.quizData.forEach((q, idx) => {
      if (Number(answers[idx]) === q.correctOptionIndex) {
        score += 1;
      }
    });
  } else {
    score = 1;
  }

  existing.status = 'SUBMITTED';
  existing.submittedAt = submittedAt.toISOString();
  existing.timeTakenSeconds = timeTakenSeconds;
  existing.score = score;
  existing.maxPossibleScore = maxPossibleScore;
  existing.submissionData = submissionData;
  demoSubmissions.set(contestId, existing);
  return existing;
};

const enrollDemoWithWallet = (contestId) => {
  const contest = demoContests.find((c) => c._id === contestId);
  if (!contest) return { error: 'Contest not found.', status: 404 };
  if (demoEnrollments.has(contestId)) {
    return { error: 'You have already enrolled in this contest!', status: 409 };
  }
  if (contest.entryFee > demoUser.wallet.balance) {
    return { error: 'Insufficient wallet balance.', status: 400 };
  }

  demoUser.wallet.balance -= contest.entryFee;
  demoUser.stats.contestsEntered += 1;
  contest.currentEntries += 1;

  const enrollment = {
    contestId,
    userId: DEMO_USER_ID,
    enrolledAt: new Date().toISOString(),
    amountPaid: contest.entryFee,
    paymentMethod: contest.entryFee === 0 ? 'FREE' : 'WALLET',
    status: 'ENROLLED',
  };
  demoEnrollments.set(contestId, enrollment);

  if (contest.entryFee > 0) {
    demoTransactions.unshift({
      _id: `demo-tx-${Date.now()}`,
      user: DEMO_USER_ID,
      contest: {
        _id: contest._id,
        title: contest.title,
        taskType: contest.taskType,
        entryFee: contest.entryFee,
        prizePool: contest.prizePool,
        status: contest.status,
      },
      type: 'CONTEST_ENTRY',
      amount: contest.entryFee,
      status: 'SUCCESS',
      description: `Entry fee for ${contest.title}`,
      createdAt: new Date().toISOString(),
    });
  }

  return {
    success: true,
    message: `Successfully enrolled in "${contest.title}"!`,
    contest,
    enrollment,
    wallet: { ...demoUser.wallet },
  };
};

const getDemoTransactionsResponse = () => {
  let totalContestEntries = 0;
  let totalPrizeMoneyWon = 0;
  let totalRefunds = 0;
  let totalWalletTopups = 0;

  demoTransactions.forEach((t) => {
    if (t.status === 'SUCCESS' || t.status === 'REFUNDED') {
      if (t.type === 'CONTEST_ENTRY') totalContestEntries += t.amount || 0;
      if (t.type === 'PRIZE_PAYOUT') totalPrizeMoneyWon += t.amount || 0;
      if (t.type === 'REFUND') totalRefunds += t.amount || 0;
      if (t.type === 'WALLET_TOPUP') totalWalletTopups += t.amount || 0;
    }
  });

  return {
    success: true,
    count: demoTransactions.length,
    transactions: demoTransactions,
    summary: {
      totalContestEntries,
      totalPrizeMoneyWon,
      totalRefunds,
      totalWalletTopups,
      walletBalance: demoUser.wallet.balance,
      winningBalance: demoUser.wallet.winningBalance,
    },
  };
};

module.exports = {
  DEMO_USER_ID,
  DEMO_EMAIL,
  DEMO_PASSWORD,
  isDbConnected,
  createDemoToken,
  isValidDemoToken,
  revokeDemoToken,
  extractBearerToken,
  isDemoRequestAuthorized,
  verifyDemoCredentials,
  getDemoUserResponse,
  buildLeaderboardForContest,
  formatDemoContests,
  getDemoMyContests,
  getDemoContestDetail,
  startDemoTask,
  submitDemoTask,
  enrollDemoWithWallet,
  getDemoTransactionsResponse,
};
