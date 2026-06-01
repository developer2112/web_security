import rateLimit from 'express-rate-limit';
import { createLog } from '../services/loggingService.js';
import { createAlert } from '../services/alertService.js';
import { logCategories } from '../utils/logger.js';

export const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  message: { success: false, message: 'Too many requests' },
  standardHeaders: true,
  legacyHeaders: false,
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { success: false, message: 'Too many authentication attempts' },
  handler: async (req, res) => {
    const ipAddress = req.ip;
    await createLog({
      category: logCategories.ATTACK,
      ipAddress,
      endpoint: req.originalUrl,
      attackType: 'brute_force',
      severity: 'high',
      message: 'Rate limit exceeded on auth endpoint',
      blocked: true,
    });
    await createAlert({
      title: 'Brute Force Attack Detected',
      message: `Rate limit exceeded from ${ipAddress}`,
      attackType: 'brute_force',
      severity: 'high',
      ipAddress,
    });
    res.status(429).json({ success: false, message: 'Too many authentication attempts' });
  },
});

export const apiLimiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: 60,
  message: { success: false, message: 'API rate limit exceeded' },
});

export default { generalLimiter, authLimiter, apiLimiter };
