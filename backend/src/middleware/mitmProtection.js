import { createLog } from '../services/loggingService.js';
import { logCategories } from '../utils/logger.js';

export const mitmProtection = (req, res, next) => {
  if (process.env.NODE_ENV === 'production') {
    const proto = req.headers['x-forwarded-proto'] || req.protocol;
    if (proto !== 'https') {
      createLog({
        category: logCategories.SECURITY,
        ipAddress: req.ip,
        endpoint: req.originalUrl,
        attackType: 'mitm',
        severity: 'critical',
        message: 'Non-HTTPS request in production',
        blocked: true,
      });
      return res.status(403).json({ success: false, message: 'HTTPS required' });
    }
  }

  const forwardedProto = req.headers['x-forwarded-proto'];
  if (forwardedProto && forwardedProto.includes('http,http')) {
    createLog({
      category: logCategories.ATTACK,
      ipAddress: req.ip,
      attackType: 'mitm',
      severity: 'critical',
      message: 'Potential TLS downgrade attack detected',
      blocked: true,
    });
    return res.status(403).json({ success: false, message: 'Suspicious protocol downgrade detected' });
  }

  next();
};

export const secureHeaders = (req, res, next) => {
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self' ws: wss:;"
  );
  next();
};

export default { mitmProtection, secureHeaders };
