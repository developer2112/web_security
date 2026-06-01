import { scanRequest, getHighestSeverity } from '../security/securityEngine.js';
import { createLog } from '../services/loggingService.js';
import { createAlert } from '../services/alertService.js';
import { logCategories } from '../utils/logger.js';
import BlockedIp from '../models/BlockedIp.js';
import autoBlockService from '../services/autoBlockService.js';

const SAFE_METHODS = ['GET', 'HEAD', 'OPTIONS'];

export const threatDetection = async (req, res, next) => {
  if (SAFE_METHODS.includes(req.method) && !Object.keys(req.query || {}).length) {
    return next();
  }
  const ipAddress = req.ip || req.headers['x-forwarded-for']?.split(',')[0];

  // Check blocklist first
  try {
    const blocked = await BlockedIp.findOne({ ip: ipAddress, $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }] });
    if (blocked) {
      await createLog({
        category: logCategories.ATTACK,
        ipAddress,
        endpoint: req.originalUrl,
        method: req.method,
        status: 'blocked',
        message: 'IP is on blocklist',
        blocked: true,
        metadata: { blockedId: blocked._id },
      });
      return res.status(403).json({ success: false, message: 'IP blocked' });
    }
  } catch (err) {
    // log but don't fail open
    // eslint-disable-next-line no-console
    console.error('Error checking blocklist', err);
  }

  const threats = scanRequest(req);

  if (threats.length === 0) return next();

  const severity = getHighestSeverity(threats);
  const primaryThreat = threats[0];

  await createLog({
    category: logCategories.ATTACK,
    user: req.user?._id,
    userEmail: req.user?.email,
    ipAddress,
    endpoint: req.originalUrl,
    method: req.method,
    request: req,
    attackType: primaryThreat.attackType,
    severity,
    status: 'blocked',
    message: `${primaryThreat.attackType} attack detected and blocked`,
    payload: primaryThreat.payload,
    blocked: true,
    metadata: { allThreats: threats },
  });

  const alertTitles = {
    xss: 'XSS Attack Blocked',
    sql_injection: 'SQL Injection Blocked',
    command_injection: 'Command Injection Blocked',
    directory_traversal: 'Directory Traversal Blocked',
  };

  await createAlert({
    title: alertTitles[primaryThreat.attackType] || 'Security Threat Blocked',
    message: `Blocked ${primaryThreat.attackType} attempt from ${ipAddress}`,
    attackType: primaryThreat.attackType,
    severity,
    ipAddress,
    user: req.user?._id,
    metadata: { path: primaryThreat.path, payload: primaryThreat.payload },
  });

  // Attempt auto-blocking for repeated high-severity offenders
  try {
    if (severity >= 7) {
      const ab = await autoBlockService.recordThreat(ipAddress, severity);
      if (ab?.blocked) {
        return res.status(403).json({ success: false, message: 'IP blocked due to repeated attacks', blocked: true });
      }
    }
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('autoBlockService error', err);
  }

  return res.status(403).json({
    success: false,
    message: 'Request blocked by security engine',
    attackType: primaryThreat.attackType,
    severity,
  });
};

export default threatDetection;
