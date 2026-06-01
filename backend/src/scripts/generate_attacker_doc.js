import fs from 'fs';
import path from 'path';
import PDFDocument from 'pdfkit';

const outDir = path.resolve(process.cwd(), 'docs');
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
const outPath = path.join(outDir, 'attacker-management.pdf');

const doc = new PDFDocument({ size: 'A4', margin: 48 });
const stream = fs.createWriteStream(outPath);
doc.pipe(stream);

doc.fontSize(18).text('SecureVision — Attacker Management (Admin Guide)', { align: 'center' });
doc.moveDown();

doc.fontSize(11);

const sections = [
  {
    title: 'Purpose',
    body: `This document describes the attacker-management features added to SecureVision. Administrators can block/unblock IP addresses, view blocked IPs, and optionally auto-block repeated offenders. Blocking is enforced at middleware level and generates alerts and logs.`,
  },
  {
    title: 'How it works',
    body: `- Admins may block IPs via the UI or API.\n- The middleware checks blocked IPs and returns HTTP 403 for matches.\n- Auto-blocking: repeated high-severity attacks are counted and auto-block entries are created when thresholds are exceeded.`,
  },
  {
    title: 'Admin UI & API',
    body: `UI: Dashboard -> Alerts (detail drawer) and Manage Attackers.\nAPI endpoints (admin-only): POST /api/security/blocks, DELETE /api/security/blocks/:id, GET /api/security/blocks`,
  },
  {
    title: 'Local DB Collections',
    body: `blockedips — blocked IP entries.\nattackcounters — per-IP counters for auto-blocking.\nalerts, securitylogs — generated when threats occur.`,
  },
  {
    title: 'Default Auto-Block Policy',
    body: `Window: 15 minutes. Threshold: 3 hits. Block duration: 24 hours. These values are configurable in backend/src/services/autoBlockService.js.`,
  },
  {
    title: 'Run (dev)',
    body: `1) Backend: cd backend && npm install && npm run seed && npm run dev\n2) Frontend: cd frontend && npm install && npm run dev\nLogin as admin@securevision.ai / Admin@123456.`,
  },
  {
    title: 'Quick Commands',
    body: `Block via API (example):\nTOKEN=<token>\ncurl -X POST http://localhost:5000/api/security/blocks -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" -d '{"ip":"1.2.3.4","reason":"manual block"}'\n\nEmergency DB insert (mongosh):\nuse securevision\ndb.blockedips.insertOne({ ip: '1.2.3.4', reason: 'manual', manual: true, expiresAt: new Date(Date.now()+24*60*60*1000) })`,
  },
  {
    title: 'Verification',
    body: `- Confirm entry in Manage Attackers UI or db.blockedips.find().pretty()\n- Replayed request from blocked IP should return 403 and create a log/alert.`,
  },
  {
    title: 'Next Steps',
    body: `Replace confirm dialogs with a modal, add audit trail for who blocked/unblocked, add server-side tests for autoBlockService, and tune auto-block thresholds as needed.`,
  },
];

sections.forEach((s) => {
  doc.fontSize(13).fillColor('#000').text(s.title, { underline: true });
  doc.moveDown(0.2);
  doc.fontSize(10).fillColor('#222').text(s.body, { paragraphGap: 6, lineGap: 2 });
  doc.moveDown();
});

doc.end();

stream.on('finish', () => {
  // eslint-disable-next-line no-console
  console.log('PDF written to', outPath);
});
