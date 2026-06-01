import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
      select: false,
    },
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    role: {
      type: String,
      enum: ['super_admin', 'security_admin', 'security_analyst', 'auditor', 'user'],
      default: 'user',
    },
    isActive: { type: Boolean, default: true },
    isEmailVerified: { type: Boolean, default: false },
    mfaEnabled: { type: Boolean, default: false },
    mfaSecret: { type: String, select: false },
    mfaBackupCodes: [{ type: String, select: false }],
    loginAttempts: { type: Number, default: 0 },
    lockUntil: { type: Date },
    lastLogin: { type: Date },
    lastLoginIp: { type: String },
    lastLoginLocation: { type: String },
    passwordResetToken: { type: String, select: false },
    passwordResetExpires: { type: Date, select: false },
    refreshTokens: [
      {
        token: String,
        expiresAt: Date,
        createdAt: { type: Date, default: Date.now },
        userAgent: String,
        ipAddress: String,
      },
    ],
    riskScore: { type: Number, default: 0, min: 0, max: 100 },
    forceMfa: { type: Boolean, default: false },
    loginHistory: [
      {
        ip: String,
        location: String,
        userAgent: String,
        timestamp: { type: Date, default: Date.now },
        success: Boolean,
      },
    ],
  },
  { timestamps: true }
);

userSchema.virtual('fullName').get(function () {
  return `${this.firstName} ${this.lastName}`;
});

userSchema.methods.isLocked = function () {
  return !!(this.lockUntil && this.lockUntil > Date.now());
};

userSchema.index({ email: 1 });
userSchema.index({ role: 1 });
userSchema.index({ riskScore: -1 });

const User = mongoose.model('User', userSchema);
export default User;
