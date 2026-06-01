import { Router } from 'express';
import { getLogs, getAttackStats } from '../services/loggingService.js';
import { getAlerts, markAlertRead, resolveAlert } from '../services/alertService.js';
import { authenticate } from '../middleware/auth.js';
import { authorize } from '../middleware/rbac.js';

const router = Router();

router.use(authenticate);

router.get('/logs', authorize('security_analyst', 'security_admin', 'super_admin', 'auditor'), async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 50;
    const result = await getLogs(req.query, page, limit);
    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
});

router.get('/stats', authorize('security_analyst', 'security_admin', 'super_admin'), async (req, res, next) => {
  try {
    const hours = parseInt(req.query.hours, 10) || 24;
    const stats = await getAttackStats(hours);
    res.json({ success: true, data: stats });
  } catch (err) {
    next(err);
  }
});

router.get('/alerts', authorize('user', 'security_analyst', 'security_admin', 'super_admin'), async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const result = await getAlerts(req.query, page, 20);
    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
});

// Debug: create a test security log (protected)
router.post('/logs/test', authorize('super_admin'), async (req, res, next) => {
  try {
    const payload = req.body || {};
    const { createLog } = await import('../services/loggingService.js');
    const saved = await createLog({
      category: payload.category || 'security',
      user: req.user?._id,
      userEmail: req.user?.email,
      ipAddress: req.ip || req.headers['x-forwarded-for']?.split(',')[0],
      endpoint: payload.endpoint || '/api/logs/test',
      method: payload.method || 'POST',
      message: payload.message || 'Test log entry',
      payload: payload.payload || { test: true },
      metadata: payload.metadata || {},
    });
    res.json({ success: true, data: saved });
  } catch (err) {
    next(err);
  }
});

router.patch('/alerts/:id/read', authorize('security_analyst', 'security_admin', 'super_admin'), async (req, res, next) => {
  try {
    const alert = await markAlertRead(req.params.id);
    res.json({ success: true, data: alert });
  } catch (err) {
    next(err);
  }
});

router.patch('/alerts/:id/resolve', authorize('security_admin', 'super_admin'), async (req, res, next) => {
  try {
    const alert = await resolveAlert(req.params.id);
    res.json({ success: true, data: alert });
  } catch (err) {
    next(err);
  }
});

export default router;
