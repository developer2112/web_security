import Alert from '../models/Alert.js';
import logger from '../utils/logger.js';

let ioInstance = null;

export const setSocketIO = (io) => {
  ioInstance = io;
};

export const createAlert = async ({
  title,
  message,
  attackType,
  severity = 'medium',
  source = 'system',
  ipAddress,
  user,
  metadata = {},
}) => {
  const alert = await Alert.create({
    title,
    message,
    attackType,
    severity,
    source,
    ipAddress,
    user,
    metadata,
  });

  if (ioInstance) {
    ioInstance.emit('security:alert', {
      id: alert._id,
      title: alert.title,
      message: alert.message,
      attackType: alert.attackType,
      severity: alert.severity,
      timestamp: alert.createdAt,
      ipAddress: alert.ipAddress,
    });
  }

  logger.warn(`Alert created: ${title}`, { attackType, severity });
  return alert;
};

export const getAlerts = async (filters = {}, page = 1, limit = 20) => {
  const query = {};
  if (filters.severity) query.severity = filters.severity;
  if (filters.isRead !== undefined) query.isRead = filters.isRead;
  if (filters.isResolved !== undefined) query.isResolved = filters.isResolved;

  const skip = (page - 1) * limit;
  const [alerts, total] = await Promise.all([
    Alert.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Alert.countDocuments(query),
  ]);

  return { alerts, total, page, pages: Math.ceil(total / limit) };
};

export const markAlertRead = async (alertId) => {
  return Alert.findByIdAndUpdate(alertId, { isRead: true }, { new: true });
};

export const resolveAlert = async (alertId) => {
  return Alert.findByIdAndUpdate(alertId, { isResolved: true, isRead: true }, { new: true });
};

export default { setSocketIO, createAlert, getAlerts, markAlertRead, resolveAlert };
