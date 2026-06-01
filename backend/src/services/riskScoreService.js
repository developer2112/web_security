import SecurityLog from '../models/SecurityLog.js';
import SecurityScore from '../models/SecurityScore.js';
import User from '../models/User.js';

const getRiskLevel = (score) => {
  if (score <= 30) return 'low';
  if (score <= 60) return 'medium';
  if (score <= 80) return 'high';
  return 'critical';
};

export const calculateSecurityScore = async () => {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);

  const [
    attackCount,
    blockedCount,
    failedLogins,
    criticalCount,
    highCount,
    xssCount,
    sqliCount,
    csrfCount,
    mitmCount,
    activeThreats,
    highRiskUsers,
  ] = await Promise.all([
    SecurityLog.countDocuments({ category: 'attack', timestamp: { $gte: since } }),
    SecurityLog.countDocuments({ category: 'attack', blocked: true, timestamp: { $gte: since } }),
    SecurityLog.countDocuments({ attackType: 'brute_force', timestamp: { $gte: since } }),
    SecurityLog.countDocuments({ severity: 'critical', timestamp: { $gte: since } }),
    SecurityLog.countDocuments({ severity: 'high', timestamp: { $gte: since } }),
    SecurityLog.countDocuments({ attackType: 'xss', timestamp: { $gte: since } }),
    SecurityLog.countDocuments({ attackType: 'sql_injection', timestamp: { $gte: since } }),
    SecurityLog.countDocuments({ attackType: 'csrf', timestamp: { $gte: since } }),
    SecurityLog.countDocuments({ attackType: 'mitm', timestamp: { $gte: since } }),
    SecurityLog.countDocuments({ category: 'attack', status: { $in: ['detected', 'investigating'] }, timestamp: { $gte: since } }),
    User.countDocuments({ riskScore: { $gte: 61 } }),
  ]);

  const attackFrequency = Math.min(attackCount * 2, 30);
  const failedLoginScore = Math.min(failedLogins * 3, 20);
  const threatSeverity = Math.min(criticalCount * 10 + highCount * 5, 30);
  const aiAnomalyScore = Math.min(highRiskUsers * 5, 20);

  const overallScore = Math.min(
    100,
    Math.round(attackFrequency + failedLoginScore + threatSeverity + aiAnomalyScore)
  );

  const recommendations = generateRecommendations({
    xssCount,
    sqliCount,
    csrfCount,
    failedLogins,
    criticalCount,
    highRiskUsers,
    overallScore,
  });

  const scoreDoc = await SecurityScore.create({
    overallScore,
    riskLevel: getRiskLevel(overallScore),
    breakdown: {
      attackFrequency,
      failedLogins: failedLoginScore,
      threatSeverity,
      aiAnomalyScore,
    },
    metrics: {
      xssAttempts: xssCount,
      sqlInjectionAttempts: sqliCount,
      csrfAttempts: csrfCount,
      mitmAlerts: mitmCount,
      failedLoginAttempts: failedLogins,
      blockedRequests: blockedCount,
      activeThreats,
    },
    recommendations,
    period: 'realtime',
  });

  return scoreDoc;
};

const generateRecommendations = (metrics) => {
  const recs = [];
  if (metrics.xssCount > 0) recs.push('Enable strict Content Security Policy (CSP) headers to mitigate XSS attacks.');
  if (metrics.sqliCount > 0) recs.push('Review and enforce parameterized queries across all database operations.');
  if (metrics.csrfCount > 0) recs.push('Ensure CSRF tokens are validated on all state-changing requests.');
  if (metrics.failedLogins > 5) recs.push('Implement account lockout policies and consider enabling MFA for all users.');
  if (metrics.criticalCount > 0) recs.push('Investigate critical severity events immediately and review incident response procedures.');
  if (metrics.highRiskUsers > 0) recs.push('Review high-risk user accounts flagged by AI anomaly detection.');
  if (metrics.overallScore > 60) recs.push('Schedule a comprehensive security audit due to elevated risk score.');
  if (recs.length === 0) recs.push('Security posture is healthy. Continue monitoring and maintain current security controls.');
  return recs;
};

export const getLatestScore = async () => {
  let score = await SecurityScore.findOne().sort({ createdAt: -1 });
  if (!score || Date.now() - score.createdAt.getTime() > 300000) {
    score = await calculateSecurityScore();
  }
  return score;
};

export const updateUserRiskScore = async (userId, additionalScore) => {
  const user = await User.findById(userId);
  if (!user) return null;
  user.riskScore = Math.min(100, user.riskScore + additionalScore);
  if (user.riskScore >= 61) user.forceMfa = true;
  await user.save();
  return user;
};

export default { calculateSecurityScore, getLatestScore, updateUserRiskScore, getRiskLevel };
