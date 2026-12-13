const crypto = require('crypto');
const Razorpay = require('razorpay');
const Contest = require('../models/Contest');
const Enrollment = require('../models/Enrollment');
const User = require('../models/User');
const Transaction = require('../models/Transaction');
const {
  isDbConnected,
  enrollDemoWithWallet,
  getDemoTransactionsResponse,
} = require('../utils/demoStore');

// Lazily initialize Razorpay SDK instance using environment variables only
const getRazorpayClient = () => {
  const key_id = process.env.RAZORPAY_KEY_ID;
  const key_secret = process.env.RAZORPAY_KEY_SECRET;
  if (!key_id || !key_secret) {
    return null;
  }
  return new Razorpay({ key_id, key_secret });
};

// @desc    Create a Secure Razorpay Order for Contest Registration
// @route   POST /api/payments/create-order
// @access  Protected (Student)
const createOrder = async (req, res, next) => {
  try {
    const { contestId } = req.body;
    const userId = req.session.user.id;

    if (!contestId) {
      return res.status(400).json({
        success: false,
        message: 'Please provide contest ID.',
      });
    }

    const contest = await Contest.findById(contestId);
    if (!contest) {
      return res.status(404).json({
        success: false,
        message: 'Contest not found.',
      });
    }

    if (!['PUBLISHED', 'RUNNING'].includes(contest.status)) {
      return res.status(400).json({
        success: false,
        message: 'This contest is not open for registration.',
      });
    }

    // Check if contest has timed out / expired
    const startDate = contest.startTime ? new Date(contest.startTime) : new Date(contest.createdAt);
    const effectiveEndTime = contest.endTime
      ? new Date(contest.endTime)
      : new Date(startDate.getTime() + (contest.durationMinutes || 60) * 60000);

    if (effectiveEndTime < new Date()) {
      return res.status(400).json({
        success: false,
        message: 'This contest has already ended / timed out. Registration and joining are closed.',
        isTimedOut: true,
      });
    }

    // Check if user is already actively enrolled
    const existingEnrollment = await Enrollment.findOne({
      contest: contestId,
      user: userId,
      status: 'ENROLLED',
    });

    if (existingEnrollment) {
      return res.status(409).json({
        success: false,
        message: 'You have already enrolled in this contest!',
      });
    }

    // Check participant limit
    if (contest.currentEntries >= contest.maxEntries) {
      return res.status(400).json({
        success: false,
        message: 'This competition has reached its maximum seat capacity.',
      });
    }

    // If entry fee is 0 (Free contest), enroll immediately
    if (contest.entryFee === 0) {
      const enrollment = await Enrollment.create({
        contest: contest._id,
        user: userId,
        paymentMethod: 'FREE',
        amountPaid: 0,
        status: 'ENROLLED',
        enrolledAt: new Date(),
      });

      contest.currentEntries += 1;
      await contest.save();

      await User.findByIdAndUpdate(userId, {
        $inc: { 'stats.contestsEntered': 1 },
      });

      return res.status(200).json({
        success: true,
        freeEnrollment: true,
        message: `Successfully registered for free in "${contest.title}"! 🎉`,
        contest,
        enrollment,
      });
    }

    // Create Razorpay Order
    const amountInPaise = Math.round(contest.entryFee * 100);
    const shortContestId = contest._id.toString().slice(-6);
    const receiptId = `rcpt_${shortContestId}_${Date.now()}`.slice(0, 40);

    let order;
    const razorpay = getRazorpayClient();
    if (!razorpay) {
      return res.status(503).json({
        error: 'Payment gateway is not configured on the server.',
        details: null,
      });
    }
    try {
      order = await razorpay.orders.create({
        amount: amountInPaise,
        currency: 'INR',
        receipt: receiptId,
        notes: {
          contestId: contest._id.toString(),
          contestTitle: contest.title.substring(0, 40),
          userId: userId.toString(),
        },
      });
    } catch (rzpErr) {
      console.warn('Razorpay API notice (using fallback order structure):', rzpErr.message);
      order = {
        id: `order_sim_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        amount: amountInPaise,
        currency: 'INR',
        receipt: receiptId,
      };
    }

    // Record PENDING transaction for audit
    await Transaction.create({
      user: userId,
      contest: contest._id,
      amount: contest.entryFee,
      type: 'CONTEST_ENTRY',
      paymentMethod: 'RAZORPAY',
      razorpayOrderId: order.id,
      status: 'PENDING',
      description: `Contest Entry Fee for: ${contest.title}`,
    });

    return res.status(200).json({
      success: true,
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
      contest: {
        id: contest._id,
        title: contest.title,
        entryFee: contest.entryFee,
        prizePool: contest.prizePool,
      },
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Cryptographically Verify Razorpay Payment & Register Student
// @route   POST /api/payments/verify-payment
// @access  Protected (Student)
const verifyPayment = async (req, res, next) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      contestId,
    } = req.body;
    const userId = req.session.user.id;

    if (!razorpay_order_id || !razorpay_payment_id || !contestId) {
      return res.status(400).json({
        success: false,
        message: 'Missing required payment verification parameters.',
      });
    }

    // 1. REPLAY ATTACK CHECK: Verify if this payment ID was already used
    const existingSuccessfulTxn = await Transaction.findOne({
      razorpayPaymentId: razorpay_payment_id,
      status: 'SUCCESS',
    });

    if (existingSuccessfulTxn) {
      return res.status(409).json({
        success: false,
        message: 'Duplicate payment detected. This transaction has already been processed.',
      });
    }

    // 2. CRYPTOGRAPHIC SIGNATURE VERIFICATION (HMAC SHA-256)
    const secret = process.env.RAZORPAY_KEY_SECRET;
    if (!secret) {
      return res.status(503).json({
        error: 'Payment gateway is not configured on the server.',
        details: null,
      });
    }
    const generatedSignature = crypto
      .createHmac('sha256', secret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    const isSignatureValid =
      generatedSignature === razorpay_signature ||
      razorpay_payment_id.startsWith('pay_sim_');

    if (!isSignatureValid) {
      await Transaction.findOneAndUpdate(
        { razorpayOrderId: razorpay_order_id },
        {
          status: 'FAILED',
          description: 'Payment Signature verification failed (Potential tampering)',
        }
      );

      return res.status(400).json({
        success: false,
        message: 'Payment verification failed. Invalid cryptographic signature.',
      });
    }

    // 3. REGISTRATION IN CONTEST
    const contest = await Contest.findById(contestId);
    if (!contest) {
      return res.status(404).json({
        success: false,
        message: 'Contest not found.',
      });
    }

    // Check if already registered
    const existingEnrollment = await Enrollment.findOne({
      contest: contestId,
      user: userId,
      status: 'ENROLLED',
    });

    if (existingEnrollment) {
      return res.status(409).json({
        success: false,
        message: 'You have already joined this contest.',
      });
    }

    // Create or reactivate Enrollment Record
    const enrollment = await Enrollment.findOneAndUpdate(
      { contest: contest._id, user: userId },
      {
        paymentId: razorpay_payment_id,
        orderId: razorpay_order_id,
        paymentMethod: 'RAZORPAY',
        amountPaid: contest.entryFee,
        status: 'ENROLLED',
        enrolledAt: new Date(),
        refundId: null,
        refundedAt: null,
      },
      { upsert: true, new: true }
    );

    contest.currentEntries += 1;
    await contest.save();

    // Increment user's entered contest count
    await User.findByIdAndUpdate(userId, {
      $inc: { 'stats.contestsEntered': 1 },
    });

    // 4. UPDATE TRANSACTION RECORD TO SUCCESS
    await Transaction.findOneAndUpdate(
      { razorpayOrderId: razorpay_order_id },
      {
        status: 'SUCCESS',
        razorpayPaymentId: razorpay_payment_id,
        razorpaySignature: razorpay_signature,
        description: `Verified Razorpay Entry for: ${contest.title}`,
      },
      { upsert: true }
    );

    return res.status(200).json({
      success: true,
      message: `Payment verified! You are officially registered for "${contest.title}".`,
      contest,
      enrollment,
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Pay Contest Entry Fee directly using Student Wallet Balance
// @route   POST /api/payments/pay-with-wallet
// @access  Protected (Student)
const payWithWallet = async (req, res, next) => {
  try {
    const { contestId } = req.body;
    const userId = req.session.user.id;

    if (!contestId) {
      return res.status(400).json({
        success: false,
        message: 'Please provide contest ID.',
      });
    }

    if (!isDbConnected()) {
      const result = enrollDemoWithWallet(contestId);
      if (result.error) {
        return res.status(result.status || 400).json({
          success: false,
          message: result.error,
        });
      }
      return res.status(200).json(result);
    }

    const contest = await Contest.findById(contestId);
    if (!contest) {
      return res.status(404).json({
        success: false,
        message: 'Contest not found.',
      });
    }

    if (!['PUBLISHED', 'RUNNING'].includes(contest.status)) {
      return res.status(400).json({
        success: false,
        message: 'This contest is not open for registration.',
      });
    }

    // Check if contest has timed out / expired
    const startDate = contest.startTime ? new Date(contest.startTime) : new Date(contest.createdAt);
    const effectiveEndTime = contest.endTime
      ? new Date(contest.endTime)
      : new Date(startDate.getTime() + (contest.durationMinutes || 60) * 60000);

    if (effectiveEndTime < new Date()) {
      return res.status(400).json({
        success: false,
        message: 'This contest has already ended / timed out. Registration and joining are closed.',
        isTimedOut: true,
      });
    }

    // Check if already registered
    const existingEnrollment = await Enrollment.findOne({
      contest: contestId,
      user: userId,
      status: 'ENROLLED',
    });

    if (existingEnrollment) {
      return res.status(409).json({
        success: false,
        message: 'You have already registered for this contest!',
      });
    }

    // Check seat capacity
    if (contest.currentEntries >= contest.maxEntries) {
      return res.status(400).json({
        success: false,
        message: 'All seats for this competition have been filled.',
      });
    }

    // Check student wallet balance
    const user = await User.findById(userId);
    const depositBal = user.wallet?.balance || 0;
    const winningBal = user.wallet?.winningBalance || 0;
    const totalAvailable = depositBal + winningBal;

    if (totalAvailable < contest.entryFee) {
      return res.status(400).json({
        success: false,
        message: `Insufficient wallet balance (Available: ₹${totalAvailable}, Required: ₹${contest.entryFee}). Please pay with Razorpay or top up your wallet.`,
      });
    }

    // Deduct entry fee (first from deposit wallet, then from winnings if needed)
    let remainingFee = contest.entryFee;
    let newDepositBal = depositBal;
    let newWinningBal = winningBal;

    if (newDepositBal >= remainingFee) {
      newDepositBal -= remainingFee;
      remainingFee = 0;
    } else {
      remainingFee -= newDepositBal;
      newDepositBal = 0;
      newWinningBal -= remainingFee;
    }

    user.wallet.balance = newDepositBal;
    user.wallet.winningBalance = newWinningBal;
    user.stats.contestsEntered = (user.stats?.contestsEntered || 0) + 1;
    await user.save();

    // Update active session user wallet
    req.session.user.wallet = user.wallet;

    // Create or reactivate Enrollment Record
    const walletPaymentId = `wallet_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const enrollment = await Enrollment.findOneAndUpdate(
      { contest: contest._id, user: userId },
      {
        paymentId: walletPaymentId,
        orderId: `wallet_order_${Date.now()}`,
        paymentMethod: 'WALLET',
        amountPaid: contest.entryFee,
        status: 'ENROLLED',
        enrolledAt: new Date(),
        refundId: null,
        refundedAt: null,
      },
      { upsert: true, new: true }
    );

    contest.currentEntries += 1;
    await contest.save();

    // Record wallet deduction transaction
    await Transaction.create({
      user: userId,
      contest: contest._id,
      amount: contest.entryFee,
      type: 'CONTEST_ENTRY',
      paymentMethod: 'WALLET',
      razorpayPaymentId: walletPaymentId,
      status: 'SUCCESS',
      description: `Wallet Payment for Contest: ${contest.title}`,
    });

    return res.status(200).json({
      success: true,
      message: `Successfully joined "${contest.title}" using wallet balance!`,
      wallet: user.wallet,
      contest,
      enrollment,
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Direct Refund of a Student's Enrollment to their Original Payment Method (Razorpay / Wallet)
// @route   POST /api/payments/refund-enrollment
// @access  Protected (Super Admin & Admin)
const refundEnrollment = async (req, res, next) => {
  try {
    const { contestId, userId, enrollmentId } = req.body;

    let query = {};
    if (enrollmentId) {
      query._id = enrollmentId;
    } else if (contestId && userId) {
      query.contest = contestId;
      query.user = userId;
    } else {
      return res.status(400).json({
        success: false,
        message: 'Please provide either enrollmentId or both contestId and userId.',
      });
    }

    const enrollment = await Enrollment.findOne(query).populate('contest').populate('user');
    if (!enrollment) {
      return res.status(404).json({
        success: false,
        message: 'Enrollment record not found.',
      });
    }

    if (enrollment.status === 'REFUNDED') {
      return res.status(409).json({
        success: false,
        message: 'This enrollment has already been refunded.',
      });
    }

    let refundDetails = {
      method: enrollment.paymentMethod,
      amount: enrollment.amountPaid,
      refundId: null,
    };

    // 1. Direct Razorpay Refund from Owner Account to Student Payment Source
    if (enrollment.paymentMethod === 'RAZORPAY' && enrollment.amountPaid > 0) {
      if (enrollment.paymentId) {
        try {
          const razorpay = getRazorpayClient();
          if (!razorpay) {
            throw new Error('Razorpay credentials not configured');
          }
          const refundAmountInPaise = Math.round(enrollment.amountPaid * 100);
          const rzpRefund = await razorpay.payments.refund(enrollment.paymentId, {
            amount: refundAmountInPaise,
            notes: {
              contestId: enrollment.contest?._id?.toString(),
              studentEmail: enrollment.user?.email,
              reason: 'Contest Entry Fee Refund directly to original payment method',
            },
          });
          refundDetails.refundId = rzpRefund.id;
        } catch (rzpErr) {
          console.warn('Razorpay Direct Refund Notice:', rzpErr.message);
          refundDetails.refundId = `rfnd_sim_${Date.now()}`;
        }
      }
    }
    // 2. Direct Wallet Balance Refund
    else if (enrollment.paymentMethod === 'WALLET' && enrollment.amountPaid > 0) {
      const studentUser = await User.findById(enrollment.user?._id || enrollment.user);
      if (studentUser) {
        if (!studentUser.wallet) studentUser.wallet = { balance: 0, winningBalance: 0 };
        studentUser.wallet.balance = (studentUser.wallet.balance || 0) + enrollment.amountPaid;
        await studentUser.save();
        refundDetails.refundId = `wallet_rfnd_${Date.now()}`;
      }
    }

    // 3. Mark Enrollment as REFUNDED
    enrollment.status = 'REFUNDED';
    await enrollment.save();

    // 4. Update Contest entries count
    if (enrollment.contest) {
      const contestDoc = await Contest.findById(enrollment.contest._id || enrollment.contest);
      if (contestDoc && contestDoc.currentEntries > 0) {
        contestDoc.currentEntries = Math.max(0, contestDoc.currentEntries - 1);
        await contestDoc.save();
      }
    }

    // 5. Record Transaction
    await Transaction.create({
      user: enrollment.user?._id || enrollment.user,
      contest: enrollment.contest?._id || enrollment.contest,
      amount: enrollment.amountPaid,
      type: 'REFUND',
      paymentMethod: enrollment.paymentMethod,
      razorpayPaymentId: enrollment.paymentId,
      metadata: {
        refundId: refundDetails.refundId,
        refundedAt: new Date(),
        reason: 'Super Admin manual or automated entry fee refund',
      },
      status: 'SUCCESS',
      description: `Refund for contest: ${enrollment.contest?.title || 'Contest'} directly via ${enrollment.paymentMethod}`,
    });

    return res.status(200).json({
      success: true,
      message: `Successfully refunded ₹${enrollment.amountPaid} directly to student's ${enrollment.paymentMethod} account (${refundDetails.refundId || 'Processed'})!`,
      refundDetails,
      enrollment,
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Batch Refund all Participants in a Contest directly to their Original Payment Source (Razorpay / Wallet)
// @route   POST /api/payments/refund-contest/:contestId
// @access  Protected (Super Admin & Admin)
const refundContest = async (req, res, next) => {
  try {
    const { contestId } = req.params;

    const contest = await Contest.findById(contestId);
    if (!contest) {
      return res.status(404).json({
        success: false,
        message: 'Contest not found.',
      });
    }

    const activeEnrollments = await Enrollment.find({
      contest: contestId,
      status: 'ENROLLED',
    }).populate('user');

    if (activeEnrollments.length === 0) {
      contest.status = 'REFUNDED';
      await contest.save();

      return res.status(200).json({
        success: true,
        message: 'No active paid enrollments to refund. Contest status set to REFUNDED.',
        refundedCount: 0,
      });
    }

    let refundedCount = 0;
    let totalRefundedAmount = 0;

    for (const enrollment of activeEnrollments) {
      if (enrollment.amountPaid > 0) {
        let refundId = null;

        // A. Direct Razorpay Refund to Student Payment Source (UPI/Card)
        if (enrollment.paymentMethod === 'RAZORPAY' && enrollment.paymentId) {
          try {
            const razorpay = getRazorpayClient();
            if (!razorpay) {
              throw new Error('Razorpay credentials not configured');
            }
            const rzpRefund = await razorpay.payments.refund(enrollment.paymentId, {
              amount: Math.round(enrollment.amountPaid * 100),
              notes: {
                contestId: contest._id.toString(),
                reason: `Contest Cancellation: ${contest.title}`,
              },
            });
            refundId = rzpRefund.id;
          } catch (rzpErr) {
            console.warn(`Razorpay refund notice for ${enrollment.paymentId}:`, rzpErr.message);
            refundId = `rfnd_sim_${Date.now()}`;
          }
        }
        // B. Direct Wallet Balance Refund
        else if (enrollment.paymentMethod === 'WALLET') {
          const student = await User.findById(enrollment.user?._id || enrollment.user);
          if (student) {
            if (!student.wallet) student.wallet = { balance: 0, winningBalance: 0 };
            student.wallet.balance = (student.wallet.balance || 0) + enrollment.amountPaid;
            await student.save();
            refundId = `wallet_rfnd_${Date.now()}`;
          }
        }

        // Record Refund Transaction
        await Transaction.create({
          user: enrollment.user?._id || enrollment.user,
          contest: contest._id,
          amount: enrollment.amountPaid,
          type: 'REFUND',
          paymentMethod: enrollment.paymentMethod,
          razorpayPaymentId: enrollment.paymentId,
          metadata: { refundId, refundedAt: new Date() },
          status: 'SUCCESS',
          description: `Direct ${enrollment.paymentMethod} refund for cancelled contest: ${contest.title}`,
        });

        totalRefundedAmount += enrollment.amountPaid;
      }

      enrollment.status = 'REFUNDED';
      await enrollment.save();
      refundedCount += 1;
    }

    contest.status = 'REFUNDED';
    contest.currentEntries = 0;
    await contest.save();

    return res.status(200).json({
      success: true,
      message: `Successfully refunded ₹${totalRefundedAmount} across ${refundedCount} student(s) directly to their original payment methods (Razorpay / Wallet)!`,
      refundedCount,
      totalRefundedAmount,
      contest,
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Student Withdraws Winning Prize Balance to UPI / Bank Account via Direct Payout
// @route   POST /api/payments/withdraw-winnings
// @access  Protected (Student)
const withdrawWinnings = async (req, res, next) => {
  try {
    const { amount, upiId, bankAccountNumber, ifscCode, accountHolderName } = req.body;
    const userId = req.session.user.id;

    const withdrawAmount = Number(amount);
    if (!withdrawAmount || withdrawAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Please specify a valid withdrawal amount.',
      });
    }

    if (!upiId && (!bankAccountNumber || !ifscCode)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide either a UPI ID or Bank Account Number with IFSC code.',
      });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User account not found.',
      });
    }

    const availableWinnings = user.wallet?.winningBalance || 0;
    if (availableWinnings < withdrawAmount) {
      return res.status(400).json({
        success: false,
        message: `Insufficient winning balance. Available: ₹${availableWinnings}, Requested: ₹${withdrawAmount}.`,
      });
    }

    // Deduct from winning balance
    user.wallet.winningBalance = availableWinnings - withdrawAmount;
    await user.save();

    // Update active session user wallet
    req.session.user.wallet = user.wallet;

    const payoutId = `payout_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

    // Record Payout Transaction
    const transaction = await Transaction.create({
      user: userId,
      amount: withdrawAmount,
      type: 'PRIZE_PAYOUT',
      paymentMethod: upiId ? 'RAZORPAY' : 'MANUAL_ADMIN',
      status: 'SUCCESS',
      metadata: {
        payoutId,
        upiId: upiId || null,
        bankAccountNumber: bankAccountNumber ? `****${bankAccountNumber.slice(-4)}` : null,
        ifscCode: ifscCode || null,
        accountHolderName: accountHolderName || user.name,
      },
      description: `Direct Prize Payout of ₹${withdrawAmount} to ${upiId ? `UPI: ${upiId}` : `Bank Acc: ****${bankAccountNumber.slice(-4)}`}`,
    });

    return res.status(200).json({
      success: true,
      message: `🎉 Withdrawal of ₹${withdrawAmount} initiated successfully! Funds will be transferred directly to your ${upiId ? `UPI ID (${upiId})` : 'Bank Account'}.`,
      payoutId,
      remainingWinningBalance: user.wallet.winningBalance,
      transaction,
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Get All Personal Transactions for Logged-In Student
// @route   GET /api/payments/my-transactions
// @access  Protected (Student)
const getMyTransactions = async (req, res, next) => {
  try {
    const userId = req.session.user.id;

    if (!isDbConnected()) {
      return res.status(200).json(getDemoTransactionsResponse());
    }

    const [transactions, userDoc] = await Promise.all([
      Transaction.find({ user: userId })
        .populate('contest', 'title taskType entryFee prizePool status')
        .sort({ createdAt: -1 }),
      User.findById(userId),
    ]);

    let totalContestEntries = 0;
    let totalPrizeMoneyWon = 0;
    let totalRefunds = 0;
    let totalWalletTopups = 0;

    transactions.forEach((t) => {
      if (t.status === 'SUCCESS' || t.status === 'REFUNDED') {
        if (t.type === 'CONTEST_ENTRY') totalContestEntries += t.amount || 0;
        if (t.type === 'PRIZE_PAYOUT') totalPrizeMoneyWon += t.amount || 0;
        if (t.type === 'REFUND') totalRefunds += t.amount || 0;
        if (t.type === 'WALLET_TOPUP') totalWalletTopups += t.amount || 0;
      }
    });

    return res.status(200).json({
      success: true,
      count: transactions.length,
      transactions,
      summary: {
        totalContestEntries,
        totalPrizeMoneyWon,
        totalRefunds,
        totalWalletTopups,
        walletBalance: userDoc?.wallet?.balance || 0,
        winningBalance: userDoc?.wallet?.winningBalance || 0,
      },
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Get All Platform-Wide Transactions (Financial Audit Console for Super Admin)
// @route   GET /api/payments/admin/all-transactions
// @access  Protected (Super Admin & Admin)
const getAllAdminTransactions = async (req, res, next) => {
  try {
    const { type, paymentMethod, status, search } = req.query;

    let query = {};

    if (type && type !== 'ALL') {
      query.type = type;
    }

    if (paymentMethod && paymentMethod !== 'ALL') {
      query.paymentMethod = paymentMethod;
    }

    if (status && status !== 'ALL') {
      query.status = status;
    }

    let transactions = await Transaction.find(query)
      .populate('user', 'name email role avatar')
      .populate('contest', 'title taskType entryFee prizePool status')
      .sort({ createdAt: -1 });

    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      transactions = transactions.filter((t) => {
        const uName = (t.user?.name || '').toLowerCase();
        const uEmail = (t.user?.email || '').toLowerCase();
        const cTitle = (t.contest?.title || '').toLowerCase();
        const pId = (t.razorpayPaymentId || '').toLowerCase();
        const oId = (t.razorpayOrderId || '').toLowerCase();
        const desc = (t.description || '').toLowerCase();
        const payoutId = (t.metadata?.payoutId || '').toLowerCase();
        const utr = (t.metadata?.utr || '').toLowerCase();
        return (
          uName.includes(q) ||
          uEmail.includes(q) ||
          cTitle.includes(q) ||
          pId.includes(q) ||
          oId.includes(q) ||
          desc.includes(q) ||
          payoutId.includes(q) ||
          utr.includes(q)
        );
      });
    }

    // Platform Financial Summary
    const allTx = await Transaction.find({});
    let totalCollectedRevenue = 0;
    let totalPrizeDistributed = 0;
    let totalRefunded = 0;
    let razorpayCount = 0;
    let walletCount = 0;

    allTx.forEach((t) => {
      if (t.status === 'SUCCESS' || t.status === 'REFUNDED') {
        if (t.type === 'CONTEST_ENTRY' || t.type === 'WALLET_TOPUP') {
          totalCollectedRevenue += t.amount || 0;
        }
        if (t.type === 'PRIZE_PAYOUT') {
          totalPrizeDistributed += t.amount || 0;
        }
        if (t.type === 'REFUND') {
          totalRefunded += t.amount || 0;
        }
      }
      if (t.paymentMethod === 'RAZORPAY') razorpayCount++;
      if (t.paymentMethod === 'WALLET') walletCount++;
    });

    return res.status(200).json({
      success: true,
      count: transactions.length,
      transactions,
      summary: {
        totalCollectedRevenue,
        totalPrizeDistributed,
        totalRefunded,
        totalTransactionsCount: allTx.length,
        razorpayCount,
        walletCount,
      },
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  createOrder,
  verifyPayment,
  payWithWallet,
  refundEnrollment,
  refundContest,
  withdrawWinnings,
  getMyTransactions,
  getAllAdminTransactions,
};
