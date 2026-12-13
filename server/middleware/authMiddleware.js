const User = require('../models/User');
const {
  isDbConnected,
  isDemoRequestAuthorized,
  getDemoUserResponse,
} = require('../utils/demoStore');

// Middleware to check if user is authenticated via session and has the active session
const protect = async (req, res, next) => {
  if (!isDbConnected() && isDemoRequestAuthorized(req)) {
    const demoUser = getDemoUserResponse();
    req.user = {
      id: demoUser.id,
      name: demoUser.name,
      email: demoUser.email,
      role: demoUser.role,
      avatar: demoUser.avatar,
    };
    if (req.session) {
      req.session.user = req.user;
    }
    return next();
  }
  if (req.session && req.session.user) {
    try {
      const user = await User.findById(req.session.user.id).select('activeSessionId role name email');
      if (!user) {
        req.session.destroy();
        res.clearCookie('connect.sid', { path: '/' });
        return res.status(401).json({
          success: false,
          sessionRevoked: true,
          message: 'Account no longer exists. Please sign up again.',
        });
      }

      // Enforce single active session: check if session was superseded by another login
      if (user.activeSessionId && user.activeSessionId !== req.sessionID) {
        req.session.destroy();
        res.clearCookie('connect.sid', { path: '/' });
        return res.status(401).json({
          success: false,
          sessionRevoked: true,
          message: 'You have been logged out because your account was logged in from another device or browser session.',
        });
      }

      req.user = req.session.user;
      return next();
    } catch (err) {
      console.error('Session guard error:', err);
      return res.status(500).json({ success: false, message: 'Server session verification error' });
    }
  }

  return res.status(401).json({
    success: false,
    message: 'Unauthorized. Please login to access this resource.',
  });
};

// Middleware to restrict access to Admins and Super Admins
const adminOnly = (req, res, next) => {
  if (
    req.session &&
    req.session.user &&
    (req.session.user.role === 'admin' || req.session.user.role === 'super_admin')
  ) {
    return next();
  }
  return res.status(403).json({
    success: false,
    message: 'Forbidden. Admin or Super Admin privileges required.',
  });
};

// Middleware to restrict access strictly to Super Admin
const superAdminOnly = (req, res, next) => {
  if (req.session && req.session.user && req.session.user.role === 'super_admin') {
    return next();
  }
  return res.status(403).json({
    success: false,
    message: 'Forbidden. Super Admin privileges required.',
  });
};

module.exports = {
  protect,
  adminOnly,
  superAdminOnly,
};
