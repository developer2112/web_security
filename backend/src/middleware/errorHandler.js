import { createLog } from '../services/loggingService.js';
import { logCategories } from '../utils/logger.js';

export const accessLogger = (req, res, next) => {
  const start = Date.now();

  res.on('finish', () => {
    const duration = Date.now() - start;
    createLog({
      category: logCategories.ACCESS,
      user: req.user?._id,
      userEmail: req.user?.email,
      ipAddress: req.ip || req.headers['x-forwarded-for']?.split(',')[0],
      endpoint: req.originalUrl,
      method: req.method,
      status: res.statusCode >= 400 ? 'detected' : 'allowed',
      message: `${req.method} ${req.originalUrl} ${res.statusCode} ${duration}ms`,
      metadata: { statusCode: res.statusCode, duration },
    });
  });

  next();
};

export const errorHandler = (err, req, res, _next) => {
  const statusCode = err.statusCode || 500;
  const message = err.message || 'Internal server error';

  createLog({
    category: logCategories.SECURITY,
    user: req.user?._id,
    ipAddress: req.ip,
    endpoint: req.originalUrl,
    method: req.method,
    severity: statusCode >= 500 ? 'high' : 'medium',
    message: `Error: ${message}`,
    metadata: { stack: process.env.NODE_ENV === 'development' ? err.stack : undefined },
  });

  res.status(statusCode).json({
    success: false,
    message: process.env.NODE_ENV === 'production' && statusCode === 500 ? 'Internal server error' : message,
  });
};

export default { accessLogger, errorHandler };
