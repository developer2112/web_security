import mongoose from 'mongoose';

const blockedIpSchema = new mongoose.Schema(
  {
    ip: { type: String, required: true, unique: true, index: true },
    reason: { type: String },
    blockedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    manual: { type: Boolean, default: true },
    expiresAt: { type: Date },
  },
  { timestamps: true }
);

const BlockedIp = mongoose.model('BlockedIp', blockedIpSchema);
export default BlockedIp;
