import axios from 'axios';
import config from '../config/index.js';
import { createLog } from './loggingService.js';
import { createAlert } from './alertService.js';
import { updateUserRiskScore } from './riskScoreService.js';
import { logCategories } from '../utils/logger.js';
import logger from '../utils/logger.js';

export const analyzeLoginAnomaly = async (userId, loginHistory) => {
  try {
    const response = await axios.post(
      `${config.aiEngineUrl}/api/analyze/login-anomaly`,
      { user_id: userId, login_history: loginHistory },
      { timeout: 10000 }
    );
    return response.data;
  } catch (err) {
    logger.warn(`AI engine unavailable: ${err.message}`);
    return analyzeLoginAnomalyLocal(loginHistory);
  }
};

const analyzeLoginAnomalyLocal = (loginHistory) => {
  if (!loginHistory || loginHistory.length < 2) {
    return { anomaly_detected: false, risk_score: 0, recommendation: 'Insufficient data' };
  }

  const recent = loginHistory.slice(-10);
  const locations = [...new Set(recent.map((l) => l.location).filter(Boolean))];
  const timeSpan = recent.length >= 2
    ? recent[recent.length - 1].timestamp - recent[0].timestamp
    : Infinity;

  const rapidLocationChange = locations.length >= 3 && timeSpan < 600000;
  const failedAttempts = recent.filter((l) => !l.success).length;

  let riskScore = failedAttempts * 10;
  if (rapidLocationChange) riskScore += 50;

  return {
    anomaly_detected: riskScore >= 30,
    risk_score: Math.min(100, riskScore),
    locations,
    recommendation: rapidLocationChange
      ? 'Impossible travel detected - force MFA and investigate'
      : failedAttempts > 3
        ? 'Multiple failed login attempts detected'
        : 'Normal activity',
  };
};

export const analyzeLogs = async (logs) => {
  try {
    const response = await axios.post(
      `${config.aiEngineUrl}/api/analyze/logs`,
      { logs },
      { timeout: 15000 }
    );
    return response.data;
  } catch (err) {
    logger.warn(`AI log analysis unavailable: ${err.message}`);
    return { anomalies: [], risk_score: 0 };
  }
};

export const handleAnomalyDetection = async (userId, analysis) => {
  if (!analysis.anomaly_detected) return;

  await updateUserRiskScore(userId, analysis.risk_score || 30);

  await createLog({
    category: logCategories.AI,
    user: userId,
    attackType: 'anomaly',
    severity: analysis.risk_score >= 61 ? 'critical' : 'high',
    message: analysis.recommendation || 'AI anomaly detected',
    metadata: analysis,
  });

  await createAlert({
    title: 'AI Anomaly Detected',
    message: analysis.recommendation || 'Suspicious user behavior detected by AI engine',
    attackType: 'anomaly',
    severity: analysis.risk_score >= 61 ? 'critical' : 'high',
    source: 'ai_engine',
    user: userId,
    metadata: analysis,
  });
};

export default { analyzeLoginAnomaly, analyzeLogs, handleAnomalyDetection };
