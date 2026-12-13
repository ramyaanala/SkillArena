const { OAuth2Client } = require('google-auth-library');
const axios = require('axios');
const User = require('../models/User');
const Otp = require('../models/Otp');
const { sendOtpEmail } = require('../utils/emailService');
const {
  isSessionActive,
  invalidateUserSessions,
  getDeviceFromUserAgent,
} = require('../utils/sessionHelper');
const {
  DEMO_USER_ID,
  isDbConnected,
  createDemoToken,
  revokeDemoToken,
  extractBearerToken,
  isDemoRequestAuthorized,
  verifyDemoCredentials,
  getDemoUserResponse,
} = require('../utils/demoStore');

// @desc    Send OTP to email for Student Registration
// @route   POST /api/auth/send-otp
// @access  Public
const sendOtp = async (req, res, next) => {
  try {
    const { email, name } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address',
      });
    }

    const cleanEmail = email.toLowerCase().trim();

    // Check if user is already registered
    const existingUser = await User.findOne({ email: cleanEmail });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email is already registered. Please sign in.',
      });
    }

    // Generate 6-digit numeric OTP
    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();

    // Delete any prior OTP for this email and save new one
    await Otp.deleteMany({ email: cleanEmail });
    await Otp.create({
      email: cleanEmail,
      otp: otpCode,
    });

    // Send email via Brevo
    const emailResult = await sendOtpEmail(cleanEmail, otpCode, name || 'Student');

    if (!emailResult.success) {
      await Otp.deleteMany({ email: cleanEmail });
      return res.status(500).json({
        success: false,
        message: emailResult.error || 'Failed to send verification email. Please check your email address or server configuration.',
      });
    }

    return res.status(200).json({
      success: true,
      message: `Verification code has been sent to ${cleanEmail}. Please check your inbox.`,
      email: cleanEmail,
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Verify OTP and Complete Student Registration
// @route   POST /api/auth/verify-otp-register
// @access  Public
const verifyOtpAndRegister = async (req, res, next) => {
  try {
    const { name, email, otp, password } = req.body;

    if (!name || !email || !otp || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide name, email, OTP, and password',
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long',
      });
    }

    const cleanEmail = email.toLowerCase().trim();
    const cleanOtp = otp.toString().trim();

    // Verify OTP record
    const otpRecord = await Otp.findOne({
      email: cleanEmail,
      otp: cleanOtp,
    });

    if (!otpRecord) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired verification code. Please request a new OTP.',
      });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email: cleanEmail });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email is already registered',
      });
    }

    // Create student user with ₹100 welcome bonus and set active session
    const user = await User.create({
      name: name.trim(),
      email: cleanEmail,
      password,
      role: 'customer',
      activeSessionId: req.sessionID,
      lastLoginAt: new Date(),
      lastLoginIp: req.ip || req.connection?.remoteAddress || '',
      lastLoginDevice: getDeviceFromUserAgent(req.headers['user-agent']),
      wallet: {
        balance: 100, // ₹100 starting bonus
        winningBalance: 0,
      },
    });

    // Delete verified OTP
    await Otp.deleteMany({ email: cleanEmail });

    // Establish authenticated session
    req.session.user = {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      avatar: user.avatar,
    };

    return res.status(201).json({
      success: true,
      message: 'Email verified & student account created successfully! ₹100 credited.',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        wallet: user.wallet,
        stats: user.stats,
      },
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Google OAuth Sign-In (Auto-login if exists) / Ask Password if new user
// @route   POST /api/auth/google
// @access  Public
const googleAuth = async (req, res, next) => {
  try {
    const { credential, token, password, forceLogoutOthers, googleData: preverifiedGoogleData } = req.body;

    let googleUser = null;

    // 1. Check if pre-verified googleData is passed with password
    if (preverifiedGoogleData && preverifiedGoogleData.email && preverifiedGoogleData.googleId) {
      googleUser = preverifiedGoogleData;
    } else if (credential) {
      // Method 1: ID Token Verification
      const clientId = process.env.GOOGLE_CLIENT_ID;
      const client = new OAuth2Client(clientId);

      try {
        const ticket = await client.verifyIdToken({
          idToken: credential,
          audience: clientId ? clientId : undefined,
        });
        const payload = ticket.getPayload();
        googleUser = {
          googleId: payload.sub,
          email: payload.email?.toLowerCase().trim(),
          name: payload.name || 'Student',
          avatar: payload.picture || '',
        };
      } catch (verifyErr) {
        console.warn('verifyIdToken failed, attempting UserInfo fallback:', verifyErr.message);
        const userInfoRes = await axios.get('https://www.googleapis.com/oauth2/v3/userinfo', {
          headers: { Authorization: `Bearer ${credential}` },
        });
        googleUser = {
          googleId: userInfoRes.data.sub,
          email: userInfoRes.data.email?.toLowerCase().trim(),
          name: userInfoRes.data.name || 'Student',
          avatar: userInfoRes.data.picture || '',
        };
      }
    } else if (token) {
      // Method 2: Access Token via UserInfo API
      const userInfoRes = await axios.get('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${token}` },
      });
      googleUser = {
        googleId: userInfoRes.data.sub,
        email: userInfoRes.data.email?.toLowerCase().trim(),
        name: userInfoRes.data.name || 'Student',
        avatar: userInfoRes.data.picture || '',
      };
    }

    if (!googleUser || !googleUser.email) {
      return res.status(400).json({
        success: false,
        message: 'Failed to verify Google account credentials',
      });
    }

    // Check if user exists by googleId or email
    let user = await User.findOne({
      $or: [{ googleId: googleUser.googleId }, { email: googleUser.email }],
    });

    // ─────────────────────────────────────────────────────────────
    // CASE A: USER ALREADY EXISTS -> LOG THEM IN
    // ─────────────────────────────────────────────────────────────
    if (user) {
      // Single session check: if active session exists on another device
      const hasOtherActiveSession =
        user.activeSessionId &&
        user.activeSessionId !== req.sessionID &&
        (await isSessionActive(user.activeSessionId));

      if (hasOtherActiveSession && !forceLogoutOthers) {
        return res.status(409).json({
          success: false,
          requireLogoutOthers: true,
          hasActiveSession: true,
          message: 'You are currently logged in on another device or browser session. Would you like to log out of all other sessions and continue here?',
          lastLoginDevice: user.lastLoginDevice || 'Another Device',
          lastLoginAt: user.lastLoginAt,
        });
      }

      // Invalidate prior sessions if forceLogoutOthers is true
      if (hasOtherActiveSession && forceLogoutOthers) {
        await invalidateUserSessions(user._id, req.sessionID);
      }

      // Link Google ID and avatar if not linked yet
      if (!user.googleId) user.googleId = googleUser.googleId;
      if (!user.avatar && googleUser.avatar) user.avatar = googleUser.avatar;

      user.activeSessionId = req.sessionID;
      user.lastLoginAt = new Date();
      user.lastLoginIp = req.ip || req.connection?.remoteAddress || '';
      user.lastLoginDevice = getDeviceFromUserAgent(req.headers['user-agent']);
      await user.save();

      // Establish session
      req.session.user = {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
      };

      return res.status(200).json({
        success: true,
        isNewUser: false,
        message: `Welcome back, ${user.name}!`,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          avatar: user.avatar,
          wallet: user.wallet,
          stats: user.stats,
        },
      });
    }

    // ─────────────────────────────────────────────────────────────
    // CASE B: USER DOES NOT EXIST -> REQUIRE PASSWORD SETUP
    // ─────────────────────────────────────────────────────────────
    if (!password) {
      // Prompt user on the frontend to set a password
      return res.status(200).json({
        success: true,
        isNewUser: true,
        requirePasswordSetup: true,
        googleData: {
          name: googleUser.name,
          email: googleUser.email,
          googleId: googleUser.googleId,
          avatar: googleUser.avatar,
        },
        message: 'Google account verified! Please set a password to complete your student registration.',
      });
    }

    // If password is provided, validate and create student account
    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long',
      });
    }

    user = await User.create({
      name: googleUser.name,
      email: googleUser.email,
      password: password,
      googleId: googleUser.googleId,
      avatar: googleUser.avatar,
      role: 'customer',
      activeSessionId: req.sessionID,
      lastLoginAt: new Date(),
      lastLoginIp: req.ip || req.connection?.remoteAddress || '',
      lastLoginDevice: getDeviceFromUserAgent(req.headers['user-agent']),
      wallet: {
        balance: 100, // ₹100 starting welcome bonus
        winningBalance: 0,
      },
    });

    // Establish session
    req.session.user = {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      avatar: user.avatar,
    };

    return res.status(201).json({
      success: true,
      isNewUser: true,
      message: 'Student account created successfully with Google! ₹100 welcome credits added.',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        wallet: user.wallet,
        stats: user.stats,
      },
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Direct Registration (fallback)
// @route   POST /api/auth/register
// @access  Public
const register = async (req, res, next) => {
  return verifyOtpAndRegister(req, res, next);
};

// @desc    Login user with Single Session Enforcement
// @route   POST /api/auth/login
// @access  Public
const login = async (req, res, next) => {
  try {
    const { email, password, forceLogoutOthers } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password',
      });
    }

    // Demo account fallback when MongoDB is offline
    if (!isDbConnected()) {
      if (verifyDemoCredentials(email, password)) {
        const demoUserData = getDemoUserResponse();
        const demoToken = createDemoToken();
        req.session.user = {
          id: demoUserData.id,
          name: demoUserData.name,
          email: demoUserData.email,
          role: demoUserData.role,
          avatar: demoUserData.avatar,
        };
        return res.status(200).json({
          success: true,
          message: 'Signed in with demo student account',
          demoToken,
          user: demoUserData,
        });
      }
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password. Use demo account: student@contest.com / password123',
      });
    }

    // Find user by email and include password for comparison
    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    // If user registered with Google and has no password set
    if (!user.password && user.googleId) {
      return res.status(400).json({
        success: false,
        message: 'This account is linked with Google. Please use Sign in with Google.',
      });
    }

    // Check if password matches
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    // Single active session check
    const hasOtherActiveSession =
      user.activeSessionId &&
      user.activeSessionId !== req.sessionID &&
      (await isSessionActive(user.activeSessionId));

    // If active session exists on another device/browser and user hasn't confirmed force logout
    if (hasOtherActiveSession && !forceLogoutOthers) {
      return res.status(409).json({
        success: false,
        requireLogoutOthers: true,
        hasActiveSession: true,
        message: 'You are currently logged in on another device or browser session. Would you like to log out of all other sessions and continue here?',
        lastLoginDevice: user.lastLoginDevice || 'Another Device',
        lastLoginAt: user.lastLoginAt,
      });
    }

    // If forceLogoutOthers is confirmed or no active session, invalidate prior sessions
    if (hasOtherActiveSession && forceLogoutOthers) {
      await invalidateUserSessions(user._id, req.sessionID);
    }

    // Update active session ID and login metadata
    user.activeSessionId = req.sessionID;
    user.lastLoginAt = new Date();
    user.lastLoginIp = req.ip || req.connection?.remoteAddress || '';
    user.lastLoginDevice = getDeviceFromUserAgent(req.headers['user-agent']);
    await user.save();

    // Establish session
    req.session.user = {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      avatar: user.avatar,
    };

    return res.status(200).json({
      success: true,
      message: 'Login successful',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        wallet: user.wallet,
        stats: user.stats,
        adminPermissions: user.adminPermissions || {},
      },
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Get current logged in user from session
// @route   GET /api/auth/me
// @access  Protected
const getMe = async (req, res, next) => {
  try {
    if (!isDbConnected() && isDemoRequestAuthorized(req)) {
      return res.status(200).json({
        success: true,
        user: getDemoUserResponse(),
      });
    }

    if (!req.session || !req.session.user) {
      return res.status(401).json({
        success: false,
        user: null,
        message: 'No active session',
      });
    }

    const user = await User.findById(req.session.user.id);
    if (!user) {
      req.session.destroy();
      return res.status(404).json({
        success: false,
        user: null,
        message: 'User account not found',
      });
    }

    // Enforce single session
    if (user.activeSessionId && user.activeSessionId !== req.sessionID) {
      req.session.destroy();
      res.clearCookie('connect.sid', { path: '/' });
      return res.status(401).json({
        success: false,
        sessionRevoked: true,
        user: null,
        message: 'You have been logged out because your account was logged in from another device or session.',
      });
    }

    return res.status(200).json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        wallet: user.wallet,
        stats: user.stats,
        adminPermissions: user.adminPermissions || {},
      },
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Logout user & destroy session
// @route   POST /api/auth/logout
// @access  Protected / Public
const logout = async (req, res, next) => {
  try {
    const bearer = extractBearerToken(req);
    if (bearer) {
      revokeDemoToken(bearer);
    }

    if (req.session && req.session.user) {
      if (isDbConnected() || req.session.user.id !== DEMO_USER_ID) {
        await User.findByIdAndUpdate(req.session.user.id, { activeSessionId: null });
      }
      req.session.destroy((err) => {
        if (err) {
          return res.status(500).json({
            success: false,
            message: 'Could not log out, please try again',
          });
        }
        res.clearCookie('connect.sid', { path: '/' });
        return res.status(200).json({
          success: true,
          message: 'Logged out successfully',
        });
      });
    } else {
      res.clearCookie('connect.sid', { path: '/' });
      return res.status(200).json({
        success: true,
        message: 'Logged out successfully',
      });
    }
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  sendOtp,
  verifyOtpAndRegister,
  googleAuth,
  register,
  login,
  getMe,
  logout,
};
