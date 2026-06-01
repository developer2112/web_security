import crypto from 'crypto';

const csrfTokens = new Map();
const TOKEN_EXPIRY_MS = 3600000;

export const generateCsrfToken = (sessionId) => {
  const token = crypto.randomBytes(32).toString('hex');
  csrfTokens.set(token, {
    sessionId,
    createdAt: Date.now(),
    expiresAt: Date.now() + TOKEN_EXPIRY_MS,
  });
  return token;
};

export const validateCsrfToken = (token, sessionId) => {
  if (!token) return { valid: false, reason: 'Missing CSRF token' };

  const stored = csrfTokens.get(token);
  if (!stored) return { valid: false, reason: 'Invalid CSRF token' };

  if (Date.now() > stored.expiresAt) {
    csrfTokens.delete(token);
    return { valid: false, reason: 'CSRF token expired' };
  }

  if (sessionId && stored.sessionId !== sessionId) {
    return { valid: false, reason: 'CSRF token session mismatch' };
  }

  return { valid: true };
};

export const revokeCsrfToken = (token) => {
  csrfTokens.delete(token);
};

export const cleanupExpiredTokens = () => {
  const now = Date.now();
  for (const [token, data] of csrfTokens.entries()) {
    if (now > data.expiresAt) csrfTokens.delete(token);
  }
};

setInterval(cleanupExpiredTokens, 600000);

export default { generateCsrfToken, validateCsrfToken, revokeCsrfToken };
