import mongoose from 'mongoose';

const securityScoreSchema = new mongoose.Schema(
  {
    overallScore: { type: Number, required: true, min: 0, max: 100 },
    riskLevel: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical'],
      required: true,
    },
    breakdown: {
      attackFrequency: { type: Number, default: 0 },
      failedLogins: { type: Number, default: 0 },
      threatSeverity: { type: Number, default: 0 },
      aiAnomalyScore: { type: Number, default: 0 },
    },
    metrics: {
      xssAttempts: { type: Number, default: 0 },
      sqlInjectionAttempts: { type: Number, default: 0 },
      csrfAttempts: { type: Number, default: 0 },
      mitmAlerts: { type: Number, default: 0 },
      failedLoginAttempts: { type: Number, default: 0 },
      blockedRequests: { type: Number, default: 0 },
      activeThreats: { type: Number, default: 0 },
    },
    recommendations: [String],
    period: { type: String, enum: ['daily', 'weekly', 'monthly', 'realtime'], default: 'realtime' },
  },
  { timestamps: true }
);

securityScoreSchema.index({ createdAt: -1 });

const SecurityScore = mongoose.model('SecurityScore', securityScoreSchema);
export default SecurityScore;
