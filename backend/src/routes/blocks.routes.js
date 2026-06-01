import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { authorize } from '../middleware/rbac.js';
import BlockedIp from '../models/BlockedIp.js';

const router = Router();

router.use(authenticate);

// List blocked IPs
router.get('/', authorize('security_admin', 'super_admin'), async (req, res, next) => {
  try {
    const list = await BlockedIp.find().sort({ createdAt: -1 }).limit(200);
    res.json({ success: true, data: list });
  } catch (err) {
    next(err);
  }
});

// Block an IP
router.post('/', authorize('security_admin', 'super_admin'), async (req, res, next) => {
  try {
    const { ip, reason, expiresAt } = req.body;
    if (!ip) return res.status(400).json({ success: false, message: 'IP required' });

    const existing = await BlockedIp.findOne({ ip });
    if (existing) return res.status(200).json({ success: true, data: existing });

    const blocked = await BlockedIp.create({ ip, reason, expiresAt, blockedBy: req.user._id, manual: true });
    res.status(201).json({ success: true, data: blocked });
  } catch (err) {
    next(err);
  }
});

// Unblock (delete) an IP by id
router.delete('/:id', authorize('security_admin', 'super_admin'), async (req, res, next) => {
  try {
    const removed = await BlockedIp.findByIdAndDelete(req.params.id);
    if (!removed) return res.status(404).json({ success: false, message: 'Not found' });
    res.json({ success: true, data: removed });
  } catch (err) {
    next(err);
  }
});

export default router;
