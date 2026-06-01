import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import speakeasy from 'speakeasy';
import qrcode from 'qrcode';
import User from '../models/User.js';
import config from '../config/index.js';
import { createLog } from './loggingService.js';
import { logCategories } from '../utils/logger.js';

export const hashPassword = async (password) => {
  return bcrypt.hash(password, config.bcryptRounds);
};

export const comparePassword = async (password, hash) => {
  return bcrypt.compare(password, hash);
};

export const generateTokens = (user) => {
  const payload = { id: user._id, email: user.email, role: user.role };
  const accessToken = jwt.sign(payload, config.jwt.secret, { expiresIn: config.jwt.expiresIn });
  const refreshToken = jwt.sign(payload, config.jwt.refreshSecret, { expiresIn: config.jwt.refreshExpiresIn });
  return { accessToken, refreshToken };
};

export const verifyAccessToken = (token) => {
  return jwt.verify(token, config.jwt.secret);
};

export const verifyRefreshToken = (token) => {
  return jwt.verify(token, config.jwt.refreshSecret);
};

export const registerUser = async ({ email, password, firstName, lastName, role = 'user' }) => {
  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) throw new Error('Email already registered');

  const hashedPassword = await hashPassword(password);
  const user = await User.create({
    email: email.toLowerCase(),
    password: hashedPassword,
    firstName,
    lastName,
    role: config.roles.includes(role) ? role : 'user',
  });

  await createLog({
    category: logCategories.AUDIT,
    user: user._id,
    userEmail: user.email,
    message: 'User registered',
    status: 'allowed',
  });

  return user;
};

export const loginUser = async ({ email, password, ipAddress, userAgent, location }) => {
  const user = await User.findOne({ email: email.toLowerCase() }).select('+password +mfaSecret');

  if (!user) {
    await createLog({
      category: logCategories.SECURITY,
      userEmail: email,
      ipAddress,
      attackType: 'broken_authentication',
      severity: 'medium',
      message: 'Login attempt with non-existent email',
      status: 'detected',
    });
    throw new Error('Invalid credentials');
  }

  if (user.isLocked()) {
    await createLog({
      category: logCategories.SECURITY,
      user: user._id,
      userEmail: user.email,
      ipAddress,
      attackType: 'brute_force',
      severity: 'high',
      message: 'Login attempt on locked account',
      blocked: true,
    });
    throw new Error('Account is locked. Try again later.');
  }

  const isValid = await comparePassword(password, user.password);

  if (!isValid) {
    user.loginAttempts += 1;
    if (user.loginAttempts >= config.auth.maxLoginAttempts) {
      user.lockUntil = new Date(Date.now() + config.auth.lockoutDurationMs);
      await createLog({
        category: logCategories.ATTACK,
        user: user._id,
        userEmail: user.email,
        ipAddress,
        attackType: 'brute_force',
        severity: 'high',
        message: 'Account locked due to failed login attempts',
        blocked: true,
      });
    }
    user.loginHistory.push({ ip: ipAddress, location, userAgent, success: false });
    await user.save();
    throw new Error('Invalid credentials');
  }

  user.loginAttempts = 0;
  user.lockUntil = undefined;
  user.lastLogin = new Date();
  user.lastLoginIp = ipAddress;
  user.lastLoginLocation = location;
  user.loginHistory.push({ ip: ipAddress, location, userAgent, success: true });
  if (user.loginHistory.length > 50) user.loginHistory = user.loginHistory.slice(-50);
  await user.save();

  const needsMfa = user.mfaEnabled || user.forceMfa;

  if (needsMfa) {
    return { user, requiresMfa: true };
  }

  const tokens = generateTokens(user);
  await storeRefreshToken(user, tokens.refreshToken, userAgent, ipAddress);

  return { user, ...tokens, requiresMfa: false };
};

export const verifyMfa = async (userId, token) => {
  const user = await User.findById(userId).select('+mfaSecret');
  if (!user || !user.mfaSecret) throw new Error('MFA not configured');

  const verified = speakeasy.totp.verify({
    secret: user.mfaSecret,
    encoding: 'base32',
    token,
    window: 2,
  });

  if (!verified) throw new Error('Invalid MFA token');
  return user;
};

export const setupMfa = async (userId) => {
  const user = await User.findById(userId);
  if (!user) throw new Error('User not found');

  const secret = speakeasy.generateSecret({
    name: `SecureVision AI (${user.email})`,
    length: 32,
  });

  user.mfaSecret = secret.base32;
  await user.save();

  const qrCodeUrl = await qrcode.toDataURL(secret.otpauth_url);
  return { secret: secret.base32, qrCodeUrl };
};

export const enableMfa = async (userId, token) => {
  const user = await User.findById(userId).select('+mfaSecret');
  if (!user) throw new Error('User not found');

  const verified = speakeasy.totp.verify({
    secret: user.mfaSecret,
    encoding: 'base32',
    token,
    window: 2,
  });

  if (!verified) throw new Error('Invalid MFA token');

  user.mfaEnabled = true;
  user.forceMfa = false;
  const backupCodes = Array.from({ length: 8 }, () =>
    crypto.randomBytes(4).toString('hex').toUpperCase()
  );
  user.mfaBackupCodes = backupCodes.map((c) => bcrypt.hashSync(c, 10));
  await user.save();

  return { backupCodes };
};

export const storeRefreshToken = async (user, token, userAgent, ipAddress) => {
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  user.refreshTokens = user.refreshTokens.filter((rt) => rt.expiresAt > new Date());
  user.refreshTokens.push({ token, expiresAt, userAgent, ipAddress });
  if (user.refreshTokens.length > 5) user.refreshTokens = user.refreshTokens.slice(-5);
  await user.save();
};

export const refreshAccessToken = async (refreshToken) => {
  const decoded = verifyRefreshToken(refreshToken);
  const user = await User.findById(decoded.id);
  if (!user) throw new Error('User not found');

  const stored = user.refreshTokens.find((rt) => rt.token === refreshToken);
  if (!stored || stored.expiresAt < new Date()) throw new Error('Invalid refresh token');

  return generateTokens(user);
};

export const logoutUser = async (userId, refreshToken) => {
  const user = await User.findById(userId);
  if (user) {
    user.refreshTokens = user.refreshTokens.filter((rt) => rt.token !== refreshToken);
    await user.save();
  }
};

export const generatePasswordResetToken = async (email) => {
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) return null;

  const resetToken = crypto.randomBytes(32).toString('hex');
  user.passwordResetToken = crypto.createHash('sha256').update(resetToken).digest('hex');
  user.passwordResetExpires = new Date(Date.now() + 3600000);
  await user.save();

  return { user, resetToken };
};

export const resetPassword = async (token, newPassword) => {
  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
  const user = await User.findOne({
    passwordResetToken: hashedToken,
    passwordResetExpires: { $gt: Date.now() },
  }).select('+passwordResetToken +passwordResetExpires');

  if (!user) throw new Error('Invalid or expired reset token');

  user.password = await hashPassword(newPassword);
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  user.loginAttempts = 0;
  user.lockUntil = undefined;
  await user.save();

  await createLog({
    category: logCategories.AUDIT,
    user: user._id,
    userEmail: user.email,
    message: 'Password reset completed',
    status: 'allowed',
  });

  return user;
};

export default {
  hashPassword,
  comparePassword,
  generateTokens,
  verifyAccessToken,
  registerUser,
  loginUser,
  verifyMfa,
  setupMfa,
  enableMfa,
  refreshAccessToken,
  logoutUser,
  generatePasswordResetToken,
  resetPassword,
};
