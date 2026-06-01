import AttackCounter from '../models/AttackCounter.js';
import BlockedIp from '../models/BlockedIp.js';

const DEFAULT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const DEFAULT_THRESHOLD = 3; // hits within window to trigger block
const DEFAULT_BLOCK_MS = 24 * 60 * 60 * 1000; // 24 hours

async function recordThreat(ip, severity, opts = {}) {
  if (!ip) return { blocked: false };
  const windowMs = opts.windowMs ?? DEFAULT_WINDOW_MS;
  const threshold = opts.threshold ?? DEFAULT_THRESHOLD;
  const blockMs = opts.blockMs ?? DEFAULT_BLOCK_MS;

  const now = new Date();
  let rec = await AttackCounter.findOne({ ip });
  if (!rec) {
    rec = await AttackCounter.create({ ip, count: 1, firstSeen: now, lastSeen: now });
  } else {
    const elapsed = now - rec.firstSeen;
    if (elapsed > windowMs) {
      rec.count = 1;
      rec.firstSeen = now;
      rec.lastSeen = now;
    } else {
      rec.count += 1;
      rec.lastSeen = now;
    }
    await rec.save();
  }

  if (rec.count >= threshold) {
    // create block entry if not exists
    const existing = await BlockedIp.findOne({ ip });
    if (!existing) {
      const blocked = await BlockedIp.create({
        ip,
        reason: `auto-block: ${rec.count} attacks within window`,
        manual: false,
        expiresAt: new Date(Date.now() + blockMs),
      });
      return { blocked: true, blockedEntry: blocked };
    }
    return { blocked: true, blockedEntry: existing };
  }

  return { blocked: false, counter: rec };
}

export default { recordThreat };
