import mongoose from 'mongoose';

const alertSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    message: { type: String, required: true },
    attackType: String,
    severity: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical'],
      default: 'medium',
    },
    source: { type: String, default: 'system' },
    ipAddress: String,
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    isRead: { type: Boolean, default: false },
    isResolved: { type: Boolean, default: false },
    metadata: mongoose.Schema.Types.Mixed,
  },
  { timestamps: true }
);

alertSchema.index({ createdAt: -1 });
alertSchema.index({ isRead: 1, severity: 1 });

const Alert = mongoose.model('Alert', alertSchema);
export default Alert;
