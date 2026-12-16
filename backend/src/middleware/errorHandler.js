const { AppError } = require('../utils/AppError');

function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      message: err.message,
      error: {
        code: err.code,
        message: err.message,
        ...(err.details ? { details: err.details } : {}),
      },
    });
  }

  if (err.name === 'ValidationError') {
    const details = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    const message = details.map((d) => d.message).join('; ');
    return res.status(400).json({
      message,
      error: {
        code: 'VALIDATION_ERROR',
        message,
        details,
      },
    });
  }

  if (err.name === 'CastError') {
    const message = `Invalid ${err.path}: "${err.value}"`;
    return res.status(400).json({
      message,
      error: {
        code: 'INVALID_ID',
        message,
      },
    });
  }

  if (err.code === 11000) {
    const fields = Object.keys(err.keyPattern || {});
    const isDuplicateReg = fields.includes('event') && fields.includes('student');
    const message = isDuplicateReg
      ? 'You are already registered for this event'
      : `Duplicate value for ${fields.join(', ') || 'unique field'}`;
    return res.status(409).json({
      message,
      error: {
        code: isDuplicateReg ? 'DUPLICATE_REGISTRATION' : 'DUPLICATE_KEY',
        message,
      },
    });
  }

  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return res.status(401).json({
      message: 'Invalid or expired authentication token',
      error: {
        code: 'INVALID_TOKEN',
        message: 'Invalid or expired authentication token',
      },
    });
  }

  console.error('Unhandled server error:', err);
  return res.status(500).json({
    message: 'Internal server error',
    error: {
      code: 'INTERNAL_ERROR',
      message: 'Internal server error',
    },
  });
}

module.exports = { errorHandler };
