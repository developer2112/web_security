import mongoose from 'mongoose';

const reportSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    type: { type: String, enum: ['daily', 'weekly', 'monthly'], required: true },
    periodStart: { type: Date, required: true },
    periodEnd: { type: Date, required: true },
    securityScore: Number,
    riskLevel: String,
    threatSummary: {
      total: Number,
      byType: mongoose.Schema.Types.Mixed,
      bySeverity: mongoose.Schema.Types.Mixed,
    },
    topRisks: [String],
    recommendations: [String],
    generatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    filePath: String,
    format: { type: String, enum: ['pdf', 'csv', 'json'], default: 'json' },
  },
  { timestamps: true }
);

const Report = mongoose.model('Report', reportSchema);
export default Report;
