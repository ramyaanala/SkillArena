const crypto = require('crypto');

const MIN_SESSION_SECRET_LENGTH = 32;

/**
 * Resolves and validates SESSION_SECRET.
 * Fails fast in production if missing or shorter than 32 characters.
 * In non-production, generates an ephemeral 32-byte random secret if unset.
 */
const getSessionSecret = (env = process.env) => {
  const isProd = env.NODE_ENV === 'production';
  const secret = typeof env.SESSION_SECRET === 'string' ? env.SESSION_SECRET.trim() : '';

  if (isProd) {
    if (!secret || secret.length < MIN_SESSION_SECRET_LENGTH) {
      throw new Error(
        `FATAL: SESSION_SECRET must be set and at least ${MIN_SESSION_SECRET_LENGTH} characters long when NODE_ENV=production.`
      );
    }
    return secret;
  }

  if (!secret) {
    console.warn(
      '⚠️  SESSION_SECRET is not set; using an ephemeral random secret for this non-production run.'
    );
    return crypto.randomBytes(32).toString('hex');
  }

  return secret;
};

/**
 * Returns session cookie configuration matching runtime environment.
 */
const getSessionCookieOptions = (env = process.env) => {
  const isProd = env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days in milliseconds
  };
};

module.exports = {
  MIN_SESSION_SECRET_LENGTH,
  getSessionSecret,
  getSessionCookieOptions,
};
