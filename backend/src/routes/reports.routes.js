import { Router } from 'express';
import { generateReport, exportReportCSV, exportReportPDF } from '../services/reportService.js';
import Report from '../models/Report.js';
import { authenticate } from '../middleware/auth.js';
import { authorize } from '../middleware/rbac.js';
import path from 'path';
import fs from 'fs';

const router = Router();

router.use(authenticate);

router.post('/generate/:type', authorize('security_admin', 'super_admin', 'auditor'), async (req, res, next) => {
  try {
    const { type } = req.params;
    if (!['daily', 'weekly', 'monthly'].includes(type)) {
      return res.status(400).json({ success: false, message: 'Invalid report type' });
    }
    const report = await generateReport(type, req.user._id);
    res.status(201).json({ success: true, data: report });
  } catch (err) {
    next(err);
  }
});

router.get('/', authorize('auditor', 'security_admin', 'super_admin'), async (req, res, next) => {
  try {
    const reports = await Report.find().sort({ createdAt: -1 }).limit(50);
    res.json({ success: true, data: reports });
  } catch (err) {
    next(err);
  }
});

router.get('/:id/export/csv', authorize('auditor', 'security_admin', 'super_admin'), async (req, res, next) => {
  try {
    const { filepath, filename } = await exportReportCSV(req.params.id);
    res.download(filepath, filename);
  } catch (err) {
    next(err);
  }
});

router.get('/:id/export/pdf', authorize('auditor', 'security_admin', 'super_admin'), async (req, res, next) => {
  try {
    const { filepath, filename } = await exportReportPDF(req.params.id);
    res.download(filepath, filename);
  } catch (err) {
    next(err);
  }
});

export default router;
