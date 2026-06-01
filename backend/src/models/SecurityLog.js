import mongoose from 'mongoose';

const securityLogSchema = new mongoose.Schema(
  {
    timestamp: { type: Date, default: Date.now, index: true },
    category: {
      type: String,
      enum: ['access', 'security', 'attack', 'ai_analysis', 'audit'],
      required: true,
      index: true,
    },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    userEmail: String,
    ipAddress: { type: String, index: true },
    endpoint: String,
    method: String,
    request: {
      headers: mongoose.Schema.Types.Mixed,
      body: mongoose.Schema.Types.Mixed,
      query: mongoose.Schema.Types.Mixed,
      params: mongoose.Schema.Types.Mixed,
    },
    attackType: {
      type: String,
      enum: [
        'xss',
        'sql_injection',
        'csrf',
        'clickjacking',
        'command_injection',
        'session_hijacking',
        'brute_force',
        'credential_stuffing',
        'directory_traversal',
        'file_upload_abuse',
        'broken_authentication',
        'broken_access_control',
        'mitm',
        'anomaly',
        'other',
        null,
      ],
      index: true,
    },
    severity: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical'],
      default: 'low',
      index: true,
    },
    status: {
      type: String,
      enum: ['detected', 'blocked', 'allowed', 'investigating', 'resolved'],
      default: 'detected',
    },
    message: String,
    payload: String,
    blocked: { type: Boolean, default: false },
    metadata: mongoose.Schema.Types.Mixed,
  },
  { timestamps: true }
);

securityLogSchema.index({ timestamp: -1, attackType: 1 });
securityLogSchema.index({ category: 1, timestamp: -1 });

const SecurityLog = mongoose.model('SecurityLog', securityLogSchema);
export default SecurityLog;
