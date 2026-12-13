/**
 * Custom application error for explicit HTTP status responses.
 */
class AppError extends Error {
  constructor(statusCode, message, details = null) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.details = details;
    this.isOperational = true;
    Error.captureStackTrace?.(this, this.constructor);
  }
}

/**
 * Check whether an error indicates MongoDB is disconnected/offline.
 */
const isMongoOfflineError = (err) => {
  if (!err) return false;
  if (err.name === 'MongoNetworkError' || err.name === 'MongoServerSelectionError') {
    return true;
  }
  const msg = typeof err.message === 'string' ? err.message : '';
  return (
    err.name === 'MongooseError' &&
    (msg.includes('buffering timed out') ||
      msg.includes('before initial connection is complete') ||
      msg.includes('Client must be connected'))
  );
};

/**
 * Format 404 for unmatched API routes.
 */
const notFoundHandler = (req, res) => {
  return res.status(404).json({
    error: 'Route not found',
    details: [{ field: 'path', message: `${req.method} ${req.originalUrl} does not exist` }],
  });
};

/**
 * Central Express error-handling middleware.
 * Always returns uniform shape: { error, details }
 * Never leaks stack traces in production.
 */
const errorHandler = (err, req, res, _next) => {
  const isProd = process.env.NODE_ENV === 'production';

  // Explicit operational error
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: err.message,
      details: err.details || null,
    });
  }

  // Malformed JSON request body
  if (err && (err.type === 'entity.parse.failed' || (err instanceof SyntaxError && err.status === 400))) {
    return res.status(400).json({
      error: 'Malformed JSON payload',
      details: null,
    });
  }

  // Zod validation error (if forwarded via next(err))
  if (err && (err.name === 'ZodError' || Array.isArray(err.issues))) {
    const details = err.issues.map((issue) => ({
      field: Array.isArray(issue.path) ? issue.path.join('.') : '',
      message: issue.message,
    }));
    return res.status(400).json({
      error: 'Validation failed',
      details,
    });
  }

  // Mongoose invalid ObjectId / CastError -> 400
  if (err && err.name === 'CastError') {
    return res.status(400).json({
      error: 'Invalid resource identifier',
      details: [{ field: err.path || 'id', message: `Invalid value for ${err.path || 'id'}` }],
    });
  }

  // Mongoose schema ValidationError -> 400
  if (err && err.name === 'ValidationError' && err.errors) {
    const details = Object.keys(err.errors).map((field) => ({
      field,
      message: err.errors[field].message,
    }));
    return res.status(400).json({
      error: 'Validation failed',
      details,
    });
  }

  // MongoDB duplicate key error (E11000) -> 409
  if (err && err.code === 11000) {
    const keys = err.keyValue ? Object.keys(err.keyValue) : [];
    const details = keys.length
      ? keys.map((field) => ({
          field,
          message: `Duplicate value for ${field}`,
        }))
      : null;
    return res.status(409).json({
      error: 'Duplicate resource already exists',
      details,
    });
  }

  // MongoDB offline / unreachable -> 503
  if (isMongoOfflineError(err)) {
    if (!isProd) {
      console.warn('[Database Offline]:', err.message);
    }
    return res.status(503).json({
      error: 'Service temporarily unavailable (database offline)',
      details: null,
    });
  }

  // Fallback internal server error
  const statusCode = err && Number.isInteger(err.statusCode) && err.statusCode >= 400 ? err.statusCode : 500;
  if (!isProd) {
    console.error('Unhandled server error:', err);
  } else {
    console.error('Unhandled server error:', err?.message || 'Unknown error');
  }

  return res.status(statusCode).json({
    error: isProd ? 'Internal Server Error' : (err?.message || 'Internal Server Error'),
    details: null,
  });
};

module.exports = {
  AppError,
  notFoundHandler,
  errorHandler,
  isMongoOfflineError,
};
