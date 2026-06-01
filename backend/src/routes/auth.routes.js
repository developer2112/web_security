import { Router } from 'express';
import { body, validationResult } from 'express-validator';
import {
  registerUser,
  loginUser,
  verifyMfa,
  setupMfa,
  enableMfa,
  generateTokens,
  refreshAccessToken,
  logoutUser,
  generatePasswordResetToken,
  resetPassword,
  storeRefreshToken,
} from '../services/authService.js';
import { analyzeLoginAnomaly, handleAnomalyDetection } from '../services/aiService.js';
import { authenticate } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimiter.js';
import config from '../config/index.js';

const router = Router();

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }
  next();
};

const setAuthCookies = (res, accessToken, refreshToken) => {
  const cookieOptions = {
    httpOnly: true,
    secure: config.cookies.secure,
    sameSite: config.cookies.sameSite,
    path: '/',
  };
  res.cookie('accessToken', accessToken, { ...cookieOptions, maxAge: 15 * 60 * 1000 });
  res.cookie('refreshToken', refreshToken, { ...cookieOptions, maxAge: 7 * 24 * 60 * 60 * 1000 });
};

const clearAuthCookies = (res) => {
  res.clearCookie('accessToken');
  res.clearCookie('refreshToken');
};

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: Register a new user
 *     tags: [Auth]
 */
router.post(
  '/register',
  authLimiter,
  [
    body('email').isEmail().normalizeEmail(),
    body('password').isLength({ min: 8 }).matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/),
    body('firstName').trim().notEmpty(),
    body('lastName').trim().notEmpty(),
  ],
  validate,
  async (req, res, next) => {
    try {
      const user = await registerUser(req.body);
      res.status(201).json({
        success: true,
        message: 'Registration successful',
        user: { id: user._id, email: user.email, firstName: user.firstName, lastName: user.lastName, role: user.role },
      });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: User login
 *     tags: [Auth]
 */
router.post(
  '/login',
  authLimiter,
  [body('email').isEmail().normalizeEmail(), body('password').notEmpty()],
  validate,
  async (req, res, next) => {
    try {
      const ipAddress = req.ip;
      const userAgent = req.headers['user-agent'];
      const location = req.body.location || 'Unknown';

      const result = await loginUser({
        email: req.body.email,
        password: req.body.password,
        ipAddress,
        userAgent,
        location,
      });

      if (result.requiresMfa) {
        return res.json({
          success: true,
          requiresMfa: true,
          userId: result.user._id,
          message: 'MFA verification required',
        });
      }

      const analysis = await analyzeLoginAnomaly(result.user._id, result.user.loginHistory);
      if (analysis.anomaly_detected) {
        await handleAnomalyDetection(result.user._id, analysis);
      }

      setAuthCookies(res, result.accessToken, result.refreshToken);

      res.json({
        success: true,
        user: {
          id: result.user._id,
          email: result.user.email,
          firstName: result.user.firstName,
          lastName: result.user.lastName,
          role: result.user.role,
          mfaEnabled: result.user.mfaEnabled,
        },
        accessToken: result.accessToken,
      });
    } catch (err) {
      res.status(401).json({ success: false, message: err.message });
    }
  }
);

router.post(
  '/mfa/verify',
  authLimiter,
  [body('userId').notEmpty(), body('token').isLength({ min: 6, max: 6 })],
  validate,
  async (req, res) => {
    try {
      const user = await verifyMfa(req.body.userId, req.body.token);
      const tokens = generateTokens(user);
      await storeRefreshToken(user, tokens.refreshToken, req.headers['user-agent'], req.ip);
      setAuthCookies(res, tokens.accessToken, tokens.refreshToken);
      res.json({
        success: true,
        user: { id: user._id, email: user.email, role: user.role },
        accessToken: tokens.accessToken,
      });
    } catch (err) {
      res.status(401).json({ success: false, message: err.message });
    }
  }
);

router.post('/mfa/setup', authenticate, async (req, res, next) => {
  try {
    const result = await setupMfa(req.user._id);
    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
});

router.post('/mfa/enable', authenticate, [body('token').isLength({ min: 6, max: 6 })], validate, async (req, res, next) => {
  try {
    const result = await enableMfa(req.user._id, req.body.token);
    res.json({ success: true, message: 'MFA enabled', backupCodes: result.backupCodes });
  } catch (err) {
    next(err);
  }
});

router.post('/refresh', async (req, res) => {
  try {
    const refreshToken = req.cookies?.refreshToken || req.body.refreshToken;
    if (!refreshToken) return res.status(401).json({ success: false, message: 'Refresh token required' });

    const tokens = await refreshAccessToken(refreshToken);
    setAuthCookies(res, tokens.accessToken, tokens.refreshToken);
    res.json({ success: true, accessToken: tokens.accessToken });
  } catch (err) {
    clearAuthCookies(res);
    res.status(401).json({ success: false, message: err.message });
  }
});

router.post('/logout', authenticate, async (req, res) => {
  const refreshToken = req.cookies?.refreshToken;
  await logoutUser(req.user._id, refreshToken);
  clearAuthCookies(res);
  res.json({ success: true, message: 'Logged out' });
});

router.post('/forgot-password', authLimiter, [body('email').isEmail()], validate, async (req, res) => {
  const result = await generatePasswordResetToken(req.body.email);
  if (process.env.NODE_ENV === 'development' && result) {
    return res.json({ success: true, message: 'Reset token generated', resetToken: result.resetToken });
  }
  res.json({ success: true, message: 'If email exists, reset link has been sent' });
});

router.post(
  '/reset-password',
  authLimiter,
  [body('token').notEmpty(), body('password').isLength({ min: 8 })],
  validate,
  async (req, res, next) => {
    try {
      await resetPassword(req.body.token, req.body.password);
      res.json({ success: true, message: 'Password reset successful' });
    } catch (err) {
      res.status(400).json({ success: false, message: err.message });
    }
  }
);

router.get('/me', authenticate, (req, res) => {
  res.json({
    success: true,
    user: {
      id: req.user._id,
      email: req.user.email,
      firstName: req.user.firstName,
      lastName: req.user.lastName,
      role: req.user.role,
      mfaEnabled: req.user.mfaEnabled,
      riskScore: req.user.riskScore,
      lastLogin: req.user.lastLogin,
    },
  });
});

export default router;
