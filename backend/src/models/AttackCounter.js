import mongoose from 'mongoose';

const attackCounterSchema = new mongoose.Schema(
  {
    ip: { type: String, required: true, index: true },
    count: { type: Number, default: 0 },
    firstSeen: { type: Date, default: Date.now },
    lastSeen: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

attackCounterSchema.index({ ip: 1 });

const AttackCounter = mongoose.model('AttackCounter', attackCounterSchema);
export default AttackCounter;
