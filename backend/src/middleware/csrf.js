import { validateCsrfToken, generateCsrfToken } from '../security/csrfManager.js';
import { createLog } from '../services/loggingService.js';
import { createAlert } from '../services/alertService.js';
import { logCategories } from '../utils/logger.js';

const CSRF_EXEMPT = ['/api/auth/login', '/api/auth/register', '/api/auth/forgot-password', '/api/auth/reset-password', '/api/health'];

export const csrfProtection = (req, res, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  if (CSRF_EXEMPT.some((p) => req.path.startsWith(p))) return next();

  const token = req.headers['x-csrf-token'] || req.body?._csrf;
  const sessionId = req.user?._id?.toString() || req.cookies?.sessionId || req.ip;

  const result = validateCsrfToken(token, sessionId);

  if (!result.valid) {
    const ipAddress = req.ip;

    createLog({
      category: logCategories.ATTACK,
      user: req.user?._id,
      ipAddress,
      endpoint: req.originalUrl,
      method: req.method,
      attackType: 'csrf',
      severity: 'high',
      status: 'blocked',
      message: `CSRF validation failed: ${result.reason}`,
      blocked: true,
    });

    createAlert({
      title: 'CSRF Attack Blocked',
      message: `CSRF token validation failed from ${ipAddress}`,
      attackType: 'csrf',
      severity: 'high',
      ipAddress,
      user: req.user?._id,
    });

    return res.status(403).json({ success: false, message: 'CSRF validation failed' });
  }

  next();
};

export const provideCsrfToken = (req, res) => {
  const sessionId = req.user?._id?.toString() || req.cookies?.sessionId || req.ip;
  const token = generateCsrfToken(sessionId);
  res.json({ success: true, csrfToken: token });
};

export default { csrfProtection, provideCsrfToken };
