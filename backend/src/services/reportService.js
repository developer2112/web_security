import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import PDFDocument from 'pdfkit';
import Report from '../models/Report.js';
import SecurityLog from '../models/SecurityLog.js';
import { getLatestScore } from './riskScoreService.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const reportsDir = path.join(__dirname, '../../../reports');

if (!fs.existsSync(reportsDir)) {
  fs.mkdirSync(reportsDir, { recursive: true });
}

const getPeriodDates = (type) => {
  const end = new Date();
  const start = new Date();
  if (type === 'daily') start.setDate(start.getDate() - 1);
  else if (type === 'weekly') start.setDate(start.getDate() - 7);
  else if (type === 'monthly') start.setMonth(start.getMonth() - 1);
  return { start, end };
};

export const generateReport = async (type, userId) => {
  const { start, end } = getPeriodDates(type);
  const score = await getLatestScore();

  const threatSummary = await SecurityLog.aggregate([
    { $match: { category: 'attack', timestamp: { $gte: start, $lte: end } } },
    {
      $group: {
        _id: '$attackType',
        count: { $sum: 1 },
      },
    },
  ]);

  const severitySummary = await SecurityLog.aggregate([
    { $match: { category: 'attack', timestamp: { $gte: start, $lte: end } } },
    { $group: { _id: '$severity', count: { $sum: 1 } } },
  ]);

  const totalThreats = threatSummary.reduce((sum, t) => sum + t.count, 0);
  const byType = Object.fromEntries(threatSummary.map((t) => [t._id, t.count]));
  const bySeverity = Object.fromEntries(severitySummary.map((s) => [s._id, s.count]));

  const reportData = {
    title: `${type.charAt(0).toUpperCase() + type.slice(1)} Security Report`,
    type,
    periodStart: start,
    periodEnd: end,
    securityScore: score?.overallScore || 0,
    riskLevel: score?.riskLevel || 'low',
    threatSummary: { total: totalThreats, byType, bySeverity },
    topRisks: Object.entries(byType)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([type, count]) => `${type}: ${count} incidents`),
    recommendations: score?.recommendations || [],
    generatedBy: userId,
  };

  const report = await Report.create(reportData);
  return report;
};

export const exportReportCSV = async (reportId) => {
  const report = await Report.findById(reportId);
  if (!report) throw new Error('Report not found');

  const filename = `report-${report.type}-${Date.now()}.csv`;
  const filepath = path.join(reportsDir, filename);

  const lines = [
    'SecureVision AI Security Report',
    `Type,${report.type}`,
    `Period,${report.periodStart.toISOString()} to ${report.periodEnd.toISOString()}`,
    `Security Score,${report.securityScore}`,
    `Risk Level,${report.riskLevel}`,
    '',
    'Threat Summary',
    `Total Threats,${report.threatSummary.total}`,
    ...Object.entries(report.threatSummary.byType || {}).map(([k, v]) => `${k},${v}`),
    '',
    'Recommendations',
    ...(report.recommendations || []).map((r) => `"${r}"`),
  ];

  fs.writeFileSync(filepath, lines.join('\n'));
  report.filePath = filepath;
  report.format = 'csv';
  await report.save();

  return { filepath, filename };
};

export const exportReportPDF = async (reportId) => {
  const report = await Report.findById(reportId);
  if (!report) throw new Error('Report not found');

  const filename = `report-${report.type}-${Date.now()}.pdf`;
  const filepath = path.join(reportsDir, filename);

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument();
    const stream = fs.createWriteStream(filepath);
    doc.pipe(stream);

    doc.fontSize(24).text('SecureVision AI', { align: 'center' });
    doc.fontSize(16).text(report.title, { align: 'center' });
    doc.moveDown();
    doc.fontSize(12);
    doc.text(`Period: ${report.periodStart.toDateString()} - ${report.periodEnd.toDateString()}`);
    doc.text(`Security Score: ${report.securityScore}/100`);
    doc.text(`Risk Level: ${report.riskLevel.toUpperCase()}`);
    doc.moveDown();
    doc.text(`Total Threats: ${report.threatSummary.total}`);
    doc.moveDown();
    doc.text('Top Risks:');
    (report.topRisks || []).forEach((r) => doc.text(`  - ${r}`));
    doc.moveDown();
    doc.text('Recommendations:');
    (report.recommendations || []).forEach((r) => doc.text(`  - ${r}`));

    doc.end();
    stream.on('finish', async () => {
      report.filePath = filepath;
      report.format = 'pdf';
      await report.save();
      resolve({ filepath, filename });
    });
    stream.on('error', reject);
  });
};

export default { generateReport, exportReportCSV, exportReportPDF };
