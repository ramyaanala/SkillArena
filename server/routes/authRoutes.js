const express = require('express');
const router = express.Router();
const {
  sendOtp,
  verifyOtpAndRegister,
  googleAuth,
  register,
  login,
  getMe,
  logout,
} = require('../controllers/authController');

const { validate, schemas } = require('../middleware/validateMiddleware');
const { sendOtpLimiter, loginLimiter } = require('../middleware/rateLimitMiddleware');

router.post('/send-otp', sendOtpLimiter, validate({ body: schemas.auth.sendOtp }), sendOtp);
router.post('/verify-otp-register', validate({ body: schemas.auth.verifyOtpRegister }), verifyOtpAndRegister);
router.post('/google', validate({ body: schemas.auth.googleAuth }), googleAuth);
router.post('/register', validate({ body: schemas.auth.verifyOtpRegister }), register);
router.post('/login', loginLimiter, validate({ body: schemas.auth.login }), login);
router.get('/me', getMe);
router.post('/logout', logout);

module.exports = router;
