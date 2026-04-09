import logger from '../utils/logger.js';

const errorHandler = (err, req, res, next) => {
  err.statusCode = err.statusCode || 500;
  err.errorCode = err.errorCode || 'INTERNAL_ERROR';

  logger.error({
    message: err.message,
    statusCode: err.statusCode,
    errorCode: err.errorCode,
    url: req.originalUrl,
    method: req.method,
    userId: req.user?._id,
    stack: err.stack,
  });

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    err.statusCode = 400;
    err.errorCode = 'VALIDATION_ERROR';
    err.message = Object.values(err.errors).map((e) => e.message).join(', ');
  }

  // Mongoose duplicate key
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    err.statusCode = 409;
    err.errorCode = 'CONFLICT';
    err.message = `Duplicate value for ${field}`;
  }

  // Mongoose cast error (invalid ObjectId)
  if (err.name === 'CastError') {
    err.statusCode = 400;
    err.errorCode = 'VALIDATION_ERROR';
    err.message = `Invalid ${err.path}: ${err.value}`;
  }

  if (err.isOperational) {
    return res.status(err.statusCode).json({
      success: false,
      error: { code: err.errorCode, message: err.message },
    });
  }

  // Programming error — don't leak details
  return res.status(500).json({
    success: false,
    error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' },
  });
};

export default errorHandler;
