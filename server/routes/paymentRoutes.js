const express = require('express');
const router = express.Router();
const {
  createOrder,
  verifyPayment,
  payWithWallet,
  refundEnrollment,
  refundContest,
  withdrawWinnings,
  getMyTransactions,
  getAllAdminTransactions,
} = require('../controllers/paymentController');
const { protect, adminOnly } = require('../middleware/authMiddleware');
const { validate, validateObjectId, schemas } = require('../middleware/validateMiddleware');

// Student Payment & Wallet Actions
router.post('/create-order', protect, validate({ body: schemas.payment.createOrder }), createOrder);
router.post('/verify-payment', protect, validate({ body: schemas.payment.verifyPayment }), verifyPayment);
router.post('/pay-with-wallet', protect, validate({ body: schemas.payment.payWithWallet }), payWithWallet);
router.post('/withdraw-winnings', protect, validate({ body: schemas.payment.withdrawWinnings }), withdrawWinnings);
router.get('/my-transactions', protect, getMyTransactions);

// Staff (Admin / Super Admin) Actions
router.get('/admin/all-transactions', protect, adminOnly, getAllAdminTransactions);
router.post('/refund-enrollment', protect, adminOnly, validate({ body: schemas.payment.refundEnrollment }), refundEnrollment);
router.post('/refund-contest/:contestId', protect, adminOnly, validateObjectId('contestId'), refundContest);

module.exports = router;
