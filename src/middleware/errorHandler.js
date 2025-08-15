const logger = require('../utils/logger');

class AppError extends Error {
  constructor(message, statusCode, isOperational = true) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';
    
    Error.captureStackTrace(this, this.constructor);
  }
}

const handleJoiError = (error) => {
  const message = error.details.map(detail => detail.message).join('. ');
  return new AppError(`Validation error: ${message}`, 400);
};

const handleAxiosError = (error) => {
  if (error.code === 'ECONNABORTED') {
    return new AppError('Request timeout - external service is not responding', 408);
  }
  
  if (error.response) {
    const status = error.response.status;
    const message = error.response.data?.message || 'External API error';
    return new AppError(`External API error (${status}): ${message}`, 502);
  }
  
  if (error.request) {
    return new AppError('Network error - unable to reach external service', 503);
  }
  
  return new AppError('Unexpected error occurred', 500);
};

const sendErrorDev = (err, res) => {
  res.status(err.statusCode).json({
    success: false,
    error: err,
    message: err.message,
    stack: err.stack,
  });
};

const sendErrorProd = (err, res) => {
  // Operational, trusted error: send message to client
  if (err.isOperational) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
    });
  } else {
    // Programming or other unknown error: don't leak error details
    logger.error('Unexpected error:', err);
    
    res.status(500).json({
      success: false,
      message: 'Something went wrong!',
    });
  }
};

const errorHandler = (err, req, res, next) => {
  err.statusCode = err.statusCode || 500;
  err.status = err.status || 'error';
  
  logger.error('Error occurred:', {
    message: err.message,
    stack: err.stack,
    url: req.originalUrl,
    method: req.method,
    ip: req.ip,
  });
  
  let error = { ...err };
  error.message = err.message;
  
  // Handle specific error types
  if (err.name === 'ValidationError') error = handleJoiError(err);
  if (err.isAxiosError) error = handleAxiosError(err);
  
  if (process.env.NODE_ENV === 'development') {
    sendErrorDev(error, res);
  } else {
    sendErrorProd(error, res);
  }
};

module.exports = errorHandler;
module.exports.AppError = AppError;