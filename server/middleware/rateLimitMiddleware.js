const rateLimit = require('express-rate-limit');

/**
 * Factory for consistent JSON rate-limit responses: { error, details }.
 */
const createRateLimiter = ({ windowMs, max, message }) =>
  rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, res, _next, options) => {
      return res.status(options.statusCode || 429).json({
        error: message || 'Too many requests, please try again later.',
        details: [
          {
            field: 'rateLimit',
            message: `Limit of ${options.limit} requests per ${Math.round(options.windowMs / 60000)} minute(s) exceeded`,
          },
        ],
      });
    },
  });

// General API rate limiter
const apiLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: 'Too many API requests, please try again later.',
});

// Strict limiter on OTP dispatch to prevent email abuse
const sendOtpLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: 'Too many OTP requests. Please wait before requesting another code.',
});

// Strict limiter on login to mitigate brute-force attacks
const loginLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'Too many login attempts. Please try again later.',
});

module.exports = {
  createRateLimiter,
  apiLimiter,
  sendOtpLimiter,
  loginLimiter,
};
