const User = require('../models/User');
const Contest = require('../models/Contest');
const Enrollment = require('../models/Enrollment');
const Submission = require('../models/Submission');
const Transaction = require('../models/Transaction');
const { sendNotificationEmail } = require('../utils/emailService');

// @desc    Register a new Host Administrator (Super Admin ONLY - Zero Default Trust)
// @route   POST /api/super-admin/admins
// @access  Protected (Super Admin Only)
const createAdmin = async (req, res, next) => {
  try {
    const { name, email, password, adminPermissions = {}, assignedContests = [] } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide full name, email address, and initial password.',
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long.',
      });
    }

    const cleanEmail = email.toLowerCase().trim();

    // Check if user already exists
    const existingUser = await User.findOne({ email: cleanEmail });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: `An account with email "${cleanEmail}" is already registered (Role: ${existingUser.role}).`,
      });
    }

    // Create new Admin user with zero default permissions unless Super Admin grants them
    const newAdmin = await User.create({
      name: name.trim(),
      email: cleanEmail,
      password: password,
      role: 'admin',
      isActive: true,
      adminPermissions: {
        canManageContests: Boolean(adminPermissions.canManageContests),
        canCreateContests: Boolean(adminPermissions.canCreateContests),
        canViewStudents: Boolean(adminPermissions.canViewStudents),
        canManageWallets: Boolean(adminPermissions.canManageWallets),
        canViewTransactions: Boolean(adminPermissions.canViewTransactions),
        canDeclareWinners: Boolean(adminPermissions.canDeclareWinners),
      },
      wallet: {
        balance: 0,
        winningBalance: 0,
      },
    });

    // If initial contests are assigned, update them in MongoDB
    if (Array.isArray(assignedContests) && assignedContests.length > 0) {
      await Contest.updateMany(
        { _id: { $in: assignedContests } },
        { $addToSet: { assignedAdmins: newAdmin._id } }
      );
    }

    // Optional: Send welcome credentials email via Brevo
    try {
      const emailSubject = 'Your SkillArena Host Administrator Account is Ready';
      const emailHtml = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #0f172a; color: #f8fafc; border-radius: 12px; border: 1px solid #334155;">
          <h2 style="color: #f87171; margin-bottom: 8px;">Host Administrator Access Granted</h2>
          <p style="color: #cbd5e1; font-size: 14px;">Hello <strong>${name}</strong>,</p>
          <p style="color: #cbd5e1; font-size: 14px;">The Chief Super Administrator has provisioned your Host Administrator credentials on <strong>SkillArena</strong>.</p>
          <div style="background-color: #020617; border: 1px solid #1e293b; border-radius: 8px; padding: 16px; margin: 20px 0;">
            <p style="margin: 4px 0; font-size: 13px; color: #94a3b8;"><strong>Email:</strong> <span style="color: #ffffff;">${cleanEmail}</span></p>
            <p style="margin: 4px 0; font-size: 13px; color: #94a3b8;"><strong>Initial Password:</strong> <span style="color: #fcd34d; font-family: monospace;">${password}</span></p>
          </div>
          <p style="color: #94a3b8; font-size: 12px;">You can now log in at <a href="http://localhost:5173/login" style="color: #818cf8;">SkillArena Login Portal</a> to begin hosting contests and grading student submissions.</p>
        </div>
      `;
      sendNotificationEmail(cleanEmail, emailSubject, emailHtml).catch((err) =>
        console.warn('Admin welcome email delivery notice:', err.message)
      );
    } catch (mailErr) {
      console.warn('Mail notification failed:', mailErr.message);
    }

    return res.status(201).json({
      success: true,
      message: `Host Administrator account created successfully for ${newAdmin.name}!`,
      admin: {
        id: newAdmin._id,
        name: newAdmin.name,
        email: newAdmin.email,
        role: newAdmin.role,
        isActive: newAdmin.isActive,
        adminPermissions: newAdmin.adminPermissions,
        createdAt: newAdmin.createdAt,
      },
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Get all Host Administrators (with their granular permissions and assigned contests)
// @route   GET /api/super-admin/admins
// @access  Protected (Super Admin Only)
const getAdmins = async (req, res, next) => {
  try {
    const [admins, allContests] = await Promise.all([
      User.find({ role: 'admin' }).select('-password').sort({ createdAt: -1 }),
      Contest.find({}).select('title assignedAdmins assignedAdmin status'),
    ]);

    const formattedAdmins = admins.map((adm) => {
      const admIdStr = adm._id.toString();
      const myAssignedContests = allContests
        .filter((c) => {
          const inArray = Array.isArray(c.assignedAdmins) && c.assignedAdmins.some((id) => id.toString() === admIdStr);
          const isSingle = c.assignedAdmin && c.assignedAdmin.toString() === admIdStr;
          return inArray || isSingle;
        })
        .map((c) => ({
          id: c._id,
          title: c.title,
          status: c.status,
        }));

      return {
        id: adm._id,
        name: adm.name,
        email: adm.email,
        role: adm.role,
        isActive: adm.isActive !== undefined ? adm.isActive : true,
        status: adm.isActive !== false ? 'ACTIVE' : 'SUSPENDED',
        adminPermissions: adm.adminPermissions || {
          canManageContests: false,
          canCreateContests: false,
          canViewStudents: false,
          canManageWallets: false,
          canViewTransactions: false,
          canDeclareWinners: false,
        },
        assignedContests: myAssignedContests,
        assignedContestsCount: myAssignedContests.length,
        contestsCreated: adm.stats?.contestsEntered || 0,
        createdAt: adm.createdAt,
        lastLoginAt: adm.lastLoginAt,
        lastLoginDevice: adm.lastLoginDevice,
      };
    });

    return res.status(200).json({
      success: true,
      count: formattedAdmins.length,
      admins: formattedAdmins,
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Update Host Administrator Granular Permissions & Assigned Contests
// @route   PUT /api/super-admin/admins/:id/permissions
// @access  Protected (Super Admin Only)
const updateAdminPermissions = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { adminPermissions, assignedContests } = req.body;

    const admin = await User.findOne({ _id: id, role: 'admin' });
    if (!admin) {
      return res.status(404).json({ success: false, message: 'Host Administrator not found.' });
    }

    if (adminPermissions) {
      admin.adminPermissions = {
        canManageContests: Boolean(adminPermissions.canManageContests),
        canCreateContests: Boolean(adminPermissions.canCreateContests),
        canViewStudents: Boolean(adminPermissions.canViewStudents),
        canManageWallets: Boolean(adminPermissions.canManageWallets),
        canViewTransactions: Boolean(adminPermissions.canViewTransactions),
        canDeclareWinners: Boolean(adminPermissions.canDeclareWinners),
      };
    }

    await admin.save();

    // If assignedContests list is provided, synchronize contest assignments
    if (Array.isArray(assignedContests)) {
      // Remove this admin from contests not in the list
      await Contest.updateMany(
        { _id: { $nin: assignedContests }, assignedAdmins: admin._id },
        { $pull: { assignedAdmins: admin._id } }
      );
      // Add this admin to contests in the list
      await Contest.updateMany(
        { _id: { $in: assignedContests } },
        { $addToSet: { assignedAdmins: admin._id } }
      );
    }

    return res.status(200).json({
      success: true,
      message: `Permissions and access updated successfully for ${admin.name}.`,
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        adminPermissions: admin.adminPermissions,
      },
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Toggle Host Administrator Status (Active / Suspended)
// @route   PATCH /api/super-admin/admins/:id/toggle-status
// @access  Protected (Super Admin Only)
const toggleAdminStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const admin = await User.findOne({ _id: id, role: 'admin' });

    if (!admin) {
      return res.status(404).json({
        success: false,
        message: 'Host Administrator not found.',
      });
    }

    admin.isActive = !admin.isActive;
    await admin.save();

    return res.status(200).json({
      success: true,
      message: `Admin ${admin.name} is now ${admin.isActive ? 'Active' : 'Suspended'}.`,
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        isActive: admin.isActive,
        status: admin.isActive ? 'ACTIVE' : 'SUSPENDED',
      },
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Get Comprehensive Live Platform Analytics & Escrow Metrics for Super Admin
// @route   GET /api/super-admin/dashboard-stats
// @access  Protected (Super Admin Only)
const getDashboardStats = async (req, res, next) => {
  try {
    const [
      totalAdmins,
      totalStudents,
      contests,
      totalSubmissions,
      allTransactions,
      recentTx,
    ] = await Promise.all([
      User.countDocuments({ role: 'admin', isActive: true }),
      User.countDocuments({ role: { $in: ['customer', 'user'] } }),
      Contest.find({}).sort({ createdAt: -1 }),
      Submission.countDocuments({ status: { $in: ['SUBMITTED', 'GRADED'] } }),
      Transaction.find({ status: { $in: ['SUCCESS', 'REFUNDED'] } }),
      Transaction.find({})
        .sort({ createdAt: -1 })
        .limit(8)
        .populate('user', 'name email avatar role')
        .populate('contest', 'title'),
    ]);

    // Financial Analytics
    let totalRevenue = 0;
    let totalPrizesPaid = 0;
    let totalRefunded = 0;

    allTransactions.forEach((t) => {
      if (t.type === 'CONTEST_ENTRY' || t.type === 'WALLET_TOPUP') {
        totalRevenue += t.amount || 0;
      } else if (t.type === 'PRIZE_PAYOUT') {
        totalPrizesPaid += t.amount || 0;
      } else if (t.type === 'REFUND') {
        totalRefunded += t.amount || 0;
      }
    });

    // Contest Stats
    let activePrizeEscrow = 0;
    let activeContestsCount = 0;
    let settledContestsCount = 0;
    let refundedContestsCount = 0;

    contests.forEach((c) => {
      if (c.status === 'PUBLISHED' || c.status === 'RUNNING' || c.status === 'EVALUATING') {
        activeContestsCount += 1;
        activePrizeEscrow += c.prizePool || 0;
      } else if (c.status === 'SETTLED') {
        settledContestsCount += 1;
      } else if (c.status === 'REFUNDED') {
        refundedContestsCount += 1;
      }
    });

    const netPlatformMargin = Math.max(0, totalRevenue - totalPrizesPaid - totalRefunded);

    // Audit Feed from real transactions
    const auditFeed = recentTx.map((tx) => {
      let actionLabel = 'Financial Event';
      let iconType = 'info';
      if (tx.type === 'PRIZE_PAYOUT') {
        actionLabel = `Transferred 1st place prize ₹${tx.amount} to ${tx.user?.name || 'Winner'}`;
        iconType = 'trophy';
      } else if (tx.type === 'REFUND') {
        actionLabel = `Issued direct refund ₹${tx.amount} to ${tx.user?.name || 'Student'}`;
        iconType = 'refund';
      } else if (tx.type === 'CONTEST_ENTRY') {
        actionLabel = `${tx.user?.name || 'Student'} enrolled (₹${tx.amount}) in ${tx.contest?.title || 'Contest'}`;
        iconType = 'entry';
      } else if (tx.type === 'WALLET_TOPUP') {
        actionLabel = `${tx.user?.name || 'Student'} deposited ₹${tx.amount} to wallet`;
        iconType = 'wallet';
      }

      return {
        id: tx._id,
        user: tx.user?.name || 'Competitor',
        email: tx.user?.email,
        avatar: tx.user?.avatar,
        action: actionLabel,
        amount: tx.amount,
        type: tx.type,
        channel: tx.paymentMethod,
        ref: tx.metadata?.utr || tx.razorpayPaymentId || tx.metadata?.payoutId || tx._id,
        createdAt: tx.createdAt,
        iconType,
      };
    });

    const netRevenueEarned = Math.max(0, totalRevenue - totalRefunded);
    const totalPrizeAmounts = totalPrizesPaid + activePrizeEscrow;

    return res.status(200).json({
      success: true,
      stats: {
        financial: {
          totalRevenue, // Amount We Earned / Collected from student entry fees & deposits
          totalRefunded, // Refund Amount issued directly to students
          netRevenueEarned, // Net Revenue kept by platform
          totalPrizesPaid, // Total Prize Amount transferred to Winners
          activePrizeEscrow, // Active Prize Amount locked in live competitions
          totalPrizeAmounts, // Total Prize Amounts platform-wide
          netPlatformMargin,
          totalTransactionsCount: allTransactions.length,
        },
        contests: {
          totalContests: contests.length,
          activeContests: activeContestsCount,
          settledContests: settledContestsCount,
          refundedContests: refundedContestsCount,
          totalSubmissions,
        },
        users: {
          totalStudents,
          totalAdmins,
        },
        auditFeed,
      },
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  createAdmin,
  getAdmins,
  updateAdminPermissions,
  toggleAdminStatus,
  getDashboardStats,
};
