import config from '../config/index.js';

export const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }

    if (allowedRoles.length === 0) return next();

    const userLevel = config.roleHierarchy[req.user.role] || 0;
    const minRequired = Math.min(...allowedRoles.map((r) => config.roleHierarchy[r] || 0));

    if (userLevel < minRequired) {
      return res.status(403).json({
        success: false,
        message: 'Insufficient permissions',
        attackType: 'broken_access_control',
      });
    }

    next();
  };
};

export const requireRole = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'Role not authorized' });
    }
    next();
  };
};

export default { authorize, requireRole };
