import SecurityLog from '../models/SecurityLog.js';
import logger, { logCategories } from '../utils/logger.js';

export const createLog = async ({
  category,
  user,
  userEmail,
  ipAddress,
  endpoint,
  method,
  request,
  attackType,
  severity = 'low',
  status = 'detected',
  message,
  payload,
  blocked = false,
  metadata = {},
}) => {
  const logEntry = {
    category: category || logCategories.SECURITY,
    user,
    userEmail,
    ipAddress,
    endpoint,
    method,
    request: request
      ? {
          headers: sanitizeHeaders(request.headers),
          body: sanitizeBody(request.body),
          query: request.query,
          params: request.params,
        }
      : undefined,
    attackType,
    severity,
    status,
    message,
    payload,
    blocked,
    metadata,
  };

  // Ensure payload is storable (string) to avoid schema casting issues
  if (payload && typeof payload === 'object') {
    try {
      logEntry.payload = JSON.stringify(payload);
    } catch (e) {
      logEntry.payload = String(payload);
    }
  }

  logger.log({
    level: blocked ? 'warn' : 'info',
    message: message || `${attackType || category} event`,
    ...logEntry,
  });

  try {
    const saved = await SecurityLog.create(logEntry);
    return saved;
  } catch (err) {
    // Log full error stack and include the attempted entry for diagnostics
    logger.error('Failed to persist security log', { error: err instanceof Error ? err.stack : String(err), entry: logEntry });
    // also print to console in dev for immediate visibility
    if (process.env.NODE_ENV !== 'production') {
      // eslint-disable-next-line no-console
      console.error('Failed to persist security log', err, logEntry);
    }
    return null;
  }
};

const sanitizeHeaders = (headers) => {
  if (!headers) return {};
  const safe = { ...headers };
  delete safe.authorization;
  delete safe.cookie;
  return safe;
};

const sanitizeBody = (body) => {
  if (!body) return {};
  const safe = { ...body };
  if (safe.password) safe.password = '[REDACTED]';
  if (safe.token) safe.token = '[REDACTED]';
  return safe;
};

export const getLogs = async (filters = {}, page = 1, limit = 50) => {
  const query = {};
  if (filters.category) query.category = filters.category;
  if (filters.attackType) query.attackType = filters.attackType;
  if (filters.severity) {
    // allow comma-separated severities
    if (typeof filters.severity === 'string' && filters.severity.includes(',')) {
      query.severity = { $in: filters.severity.split(',').map((s) => s.trim()) };
    } else {
      query.severity = filters.severity;
    }
  }
  if (filters.blocked !== undefined) {
    // parse string booleans
    if (typeof filters.blocked === 'string') {
      query.blocked = filters.blocked === 'true' || filters.blocked === '1';
    } else {
      query.blocked = !!filters.blocked;
    }
  }
  if (filters.startDate || filters.endDate) {
    query.timestamp = {};
    if (filters.startDate) query.timestamp.$gte = new Date(filters.startDate);
    if (filters.endDate) query.timestamp.$lte = new Date(filters.endDate);
  }

  const skip = (page - 1) * limit;
  const [logs, total] = await Promise.all([
    SecurityLog.find(query).sort({ timestamp: -1 }).skip(skip).limit(limit).populate('user', 'email firstName lastName'),
    SecurityLog.countDocuments(query),
  ]);

  return { logs, total, page, pages: Math.ceil(total / limit) };
};

export const getAttackStats = async (hours = 24) => {
  const since = new Date(Date.now() - hours * 60 * 60 * 1000);

  const stats = await SecurityLog.aggregate([
    { $match: { timestamp: { $gte: since }, category: 'attack' } },
    {
      $group: {
        _id: '$attackType',
        count: { $sum: 1 },
        blocked: { $sum: { $cond: ['$blocked', 1, 0] } },
      },
    },
    { $sort: { count: -1 } },
  ]);

  const severityStats = await SecurityLog.aggregate([
    { $match: { timestamp: { $gte: since }, category: 'attack' } },
    { $group: { _id: '$severity', count: { $sum: 1 } } },
  ]);

  const timeline = await SecurityLog.aggregate([
    { $match: { timestamp: { $gte: since }, category: 'attack' } },
    {
      $group: {
        _id: {
          hour: { $hour: '$timestamp' },
          date: { $dateToString: { format: '%Y-%m-%d', date: '$timestamp' } },
        },
        count: { $sum: 1 },
      },
    },
    { $sort: { '_id.date': 1, '_id.hour': 1 } },
  ]);

  return { byType: stats, bySeverity: severityStats, timeline };
};

export default { createLog, getLogs, getAttackStats };
