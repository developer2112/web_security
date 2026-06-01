import { Router } from 'express';
import { getLatestScore, calculateSecurityScore } from '../services/riskScoreService.js';
import { getAttackStats } from '../services/loggingService.js';
import { getAlerts } from '../services/alertService.js';
import SecurityLog from '../models/SecurityLog.js';
import SecurityScore from '../models/SecurityScore.js';
import { authenticate } from '../middleware/auth.js';
import { authorize } from '../middleware/rbac.js';

const router = Router();

router.use(authenticate);

/**
 * @swagger
 * /api/dashboard/overview:
 *   get:
 *     summary: Get dashboard overview metrics
 *     tags: [Dashboard]
 */
router.get('/overview', authorize('user', 'auditor', 'security_analyst', 'security_admin', 'super_admin'), async (req, res, next) => {
  try {
    const score = await getLatestScore();
    const stats = await getAttackStats(24);
    const { alerts } = await getAlerts({ isResolved: false }, 1, 10);

    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const [
      activeThreats,
      failedLogins,
      blockedRequests,
    ] = await Promise.all([
      SecurityLog.countDocuments({ category: 'attack', status: { $in: ['detected', 'investigating'] }, timestamp: { $gte: since } }),
      SecurityLog.countDocuments({ attackType: 'brute_force', timestamp: { $gte: since } }),
      SecurityLog.countDocuments({ blocked: true, timestamp: { $gte: since } }),
    ]);

    res.json({
      success: true,
      data: {
        securityScore: score.overallScore,
        riskLevel: score.riskLevel,
        metrics: {
          ...score.metrics,
          activeThreats,
          failedLoginAttempts: failedLogins,
          blockedRequests,
        },
        breakdown: score.breakdown,
        recommendations: score.recommendations,
        attackStats: stats,
        recentAlerts: alerts,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/score-history', authorize('security_analyst', 'security_admin', 'super_admin'), async (req, res, next) => {
  try {
    const history = await SecurityScore.find()
      .sort({ createdAt: -1 })
      .limit(30)
      .select('overallScore riskLevel createdAt metrics');
    res.json({ success: true, data: history });
  } catch (err) {
    next(err);
  }
});

router.get('/timeline', authorize('security_analyst', 'security_admin', 'super_admin'), async (req, res, next) => {
  try {
    const hours = parseInt(req.query.hours, 10) || 24;
    const since = new Date(Date.now() - hours * 60 * 60 * 1000);

    const events = await SecurityLog.find({
      category: { $in: ['attack', 'security'] },
      timestamp: { $gte: since },
    })
      .sort({ timestamp: -1 })
      .limit(100)
      .select('timestamp attackType severity message blocked ipAddress status');

    res.json({ success: true, data: events });
  } catch (err) {
    next(err);
  }
});

router.get('/activity-feed', authorize('user', 'auditor', 'security_analyst', 'security_admin', 'super_admin'), async (req, res, next) => {
  try {
    const feed = await SecurityLog.find({ category: { $in: ['access', 'attack', 'audit'] } })
      .sort({ timestamp: -1 })
      .limit(50)
      .populate('user', 'email firstName lastName');

    res.json({ success: true, data: feed });
  } catch (err) {
    next(err);
  }
});

router.post('/recalculate-score', authorize('security_admin', 'super_admin'), async (req, res, next) => {
  try {
    const score = await calculateSecurityScore();
    res.json({ success: true, data: score });
  } catch (err) {
    next(err);
  }
});

export default router;
