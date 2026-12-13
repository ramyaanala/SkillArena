const User = require('../models/User');

// @desc    Get all Customer / Student accounts (Accessible by Admin and Super Admin)
// @route   GET /api/customers
// @access  Protected (Admin & Super Admin)
const getCustomers = async (req, res, next) => {
  try {
    const userRole = req.session?.user?.role;
    if (userRole === 'admin') {
      const userDoc = await User.findById(req.session.user.id);
      if (!userDoc?.adminPermissions?.canViewStudents) {
        return res.status(403).json({
          success: false,
          message: 'Access Denied: Super Admin has not granted you permission to access the Student Directory.',
        });
      }
    }

    const { q, status } = req.query;

    const queryFilter = { role: 'customer' };

    // Search query by name or email
    if (q && q.trim() !== '') {
      const regex = new RegExp(q.trim(), 'i');
      queryFilter.$or = [{ name: regex }, { email: regex }];
    }

    // Status filter
    if (status === 'ACTIVE') {
      queryFilter.isActive = true;
    } else if (status === 'SUSPENDED') {
      queryFilter.isActive = false;
    }

    const customers = await User.find(queryFilter)
      .select('-password')
      .sort({ createdAt: -1 });

    const formattedCustomers = customers.map((c) => ({
      id: c._id,
      _id: c._id,
      name: c.name,
      email: c.email,
      avatar: c.avatar,
      googleId: !!c.googleId,
      authProvider: c.googleId ? 'Google' : 'Email OTP',
      isActive: c.isActive !== false,
      status: c.isActive !== false ? 'ACTIVE' : 'SUSPENDED',
      wallet: {
        balance: c.wallet?.balance || 0,
        winningBalance: c.wallet?.winningBalance || 0,
        totalBalance: (c.wallet?.balance || 0) + (c.wallet?.winningBalance || 0),
      },
      stats: {
        contestsEntered: c.stats?.contestsEntered || 0,
        contestsWon: c.stats?.contestsWon || 0,
        totalEarnings: c.stats?.totalEarnings || 0,
      },
      lastLoginAt: c.lastLoginAt,
      lastLoginDevice: c.lastLoginDevice || 'Not logged in yet',
      createdAt: c.createdAt,
    }));

    return res.status(200).json({
      success: true,
      count: formattedCustomers.length,
      customers: formattedCustomers,
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Toggle Customer Account Status (Active / Suspended)
// @route   PATCH /api/customers/:id/toggle-status
// @access  Protected (Admin & Super Admin)
const toggleCustomerStatus = async (req, res, next) => {
  try {
    const userRole = req.session?.user?.role;
    if (userRole === 'admin') {
      const userDoc = await User.findById(req.session.user.id);
      if (!userDoc?.adminPermissions?.canViewStudents) {
        return res.status(403).json({
          success: false,
          message: 'Access Denied: Super Admin has not granted you permission to manage student accounts.',
        });
      }
    }

    const { id } = req.params;
    const customer = await User.findOne({ _id: id, role: 'customer' });

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Customer account not found',
      });
    }

    // Toggle active status
    customer.isActive = !customer.isActive;

    // If suspended, invalidate active session immediately
    if (!customer.isActive) {
      customer.activeSessionId = null;
    }

    await customer.save();

    return res.status(200).json({
      success: true,
      message: `Customer ${customer.name} account is now ${customer.isActive ? 'Active' : 'Suspended'}.`,
      customer: {
        id: customer._id,
        name: customer.name,
        email: customer.email,
        isActive: customer.isActive,
        status: customer.isActive ? 'ACTIVE' : 'SUSPENDED',
      },
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Adjust Customer Wallet Balance (Promotional bonus / Correction)
// @route   POST /api/customers/:id/adjust-wallet
// @access  Protected (Admin & Super Admin)
const adjustCustomerWallet = async (req, res, next) => {
  try {
    const userRole = req.session?.user?.role;
    if (userRole === 'admin') {
      const userDoc = await User.findById(req.session.user.id);
      if (!userDoc?.adminPermissions?.canManageWallets) {
        return res.status(403).json({
          success: false,
          message: 'Access Denied: Super Admin has not granted you permission to adjust student wallet balances.',
        });
      }
    }
    const { id } = req.params;
    const { amount, type = 'credit', walletType = 'balance', balanceType, reason } = req.body;

    const parsedAmount = Number(amount);
    if (!parsedAmount || isNaN(parsedAmount) || parsedAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid adjustment amount greater than 0',
      });
    }

    const customer = await User.findOne({ _id: id, role: 'customer' });
    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Customer account not found',
      });
    }

    // Initialize wallet if not present
    if (!customer.wallet) {
      customer.wallet = { balance: 0, winningBalance: 0 };
    }

    const normType = (type || 'credit').toString().toLowerCase();
    const field = (walletType === 'winningBalance' || balanceType === 'WINNING') ? 'winningBalance' : 'balance';

    if (normType === 'credit') {
      customer.wallet[field] = (customer.wallet[field] || 0) + parsedAmount;
    } else if (normType === 'debit') {
      if ((customer.wallet[field] || 0) < parsedAmount) {
        return res.status(400).json({
          success: false,
          message: `Cannot debit ₹${parsedAmount}. Customer current ${field} is only ₹${customer.wallet[field]}.`,
        });
      }
      customer.wallet[field] = (customer.wallet[field] || 0) - parsedAmount;
    } else {
      return res.status(400).json({
        success: false,
        message: 'Invalid adjustment type. Must be "credit" or "debit".',
      });
    }

    await customer.save();

    return res.status(200).json({
      success: true,
      message: `Successfully ${normType === 'credit' ? 'credited' : 'debited'} ₹${parsedAmount} ${normType === 'credit' ? 'to' : 'from'} ${customer.name}'s ${field}. ${reason ? `Reason: ${reason}` : ''}`,
      wallet: customer.wallet,
      customer: {
        id: customer._id,
        _id: customer._id,
        name: customer.name,
        email: customer.email,
        wallet: customer.wallet,
      },
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getCustomers,
  toggleCustomerStatus,
  adjustCustomerWallet,
};
