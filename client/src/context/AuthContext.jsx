import React, { createContext, useContext, useState, useEffect } from 'react';
import { authAPI } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [sessionRevokedNotice, setSessionRevokedNotice] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await authAPI.getMe();
        if (cancelled) return;
        if (res.data && res.data.success && res.data.user) {
          setUser(res.data.user);
        } else {
          try {
            localStorage.removeItem('skillarena_demo_token');
          } catch {
            // ignore
          }
          setUser(null);
          if (res.data?.sessionRevoked) {
            setSessionRevokedNotice(res.data.message);
          }
        }
      } catch (err) {
        if (cancelled) return;
        try {
          localStorage.removeItem('skillarena_demo_token');
        } catch {
          // ignore
        }
        if (err.response?.data?.sessionRevoked) {
          setSessionRevokedNotice(err.response.data.message);
        }
        setUser(null);
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Send OTP handler
  const sendOtp = async (email, name) => {
    try {
      setError(null);
      const res = await authAPI.sendOtp({ email, name });
      return res.data;
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to send verification email';
      setError(msg);
      return { success: false, message: msg };
    }
  };

  // Verify OTP and complete registration
  const verifyOtpAndRegister = async ({ name, email, otp, password }) => {
    try {
      setError(null);
      const res = await authAPI.verifyOtpAndRegister({ name, email, otp, password });
      if (res.data && res.data.success) {
        setUser(res.data.user);
        return { success: true, user: res.data.user, message: res.data.message };
      }
      return { success: false, message: res.data?.message || 'Verification failed' };
    } catch (err) {
      const msg = err.response?.data?.message || 'Invalid or expired OTP. Please try again.';
      setError(msg);
      return { success: false, message: msg };
    }
  };

  // Google OAuth Login / Registration handler with forceLogoutOthers option
  const loginWithGoogle = async (tokenData, forceLogoutOthers = false) => {
    try {
      setError(null);
      const payload = { ...tokenData, forceLogoutOthers };
      const res = await authAPI.googleAuth(payload);

      // If user does not exist yet -> require setting a password
      if (res.data && res.data.requirePasswordSetup) {
        return {
          success: true,
          requirePasswordSetup: true,
          isNewUser: true,
          googleData: res.data.googleData,
          message: res.data.message,
        };
      }

      if (res.data && res.data.success && res.data.user) {
        setUser(res.data.user);
        return { success: true, user: res.data.user, message: res.data.message };
      }
      return { success: false, message: res.data?.message || 'Google authentication failed' };
    } catch (err) {
      if (err.response?.status === 409 || err.response?.data?.requireLogoutOthers) {
        return {
          success: false,
          requireLogoutOthers: true,
          message: err.response.data.message,
          lastLoginDevice: err.response.data.lastLoginDevice,
          lastLoginAt: err.response.data.lastLoginAt,
        };
      }
      const msg = err.response?.data?.message || 'Google authentication failed. Please try again.';
      setError(msg);
      return { success: false, message: msg };
    }
  };

  // Standard Login handler with forceLogoutOthers option
  const login = async (email, password, forceLogoutOthers = false) => {
    try {
      setError(null);
      const res = await authAPI.login({ email, password, forceLogoutOthers });
      if (res.data && res.data.success) {
        if (res.data.demoToken) {
          try {
            localStorage.setItem('skillarena_demo_token', res.data.demoToken);
          } catch {
            // ignore
          }
        }
        setUser(res.data.user);
        return { success: true, user: res.data.user };
      }
      return { success: false, message: res.data?.message || 'Login failed' };
    } catch (err) {
      if (err.response?.status === 409 || err.response?.data?.requireLogoutOthers) {
        return {
          success: false,
          requireLogoutOthers: true,
          message: err.response.data.message,
          lastLoginDevice: err.response.data.lastLoginDevice,
          lastLoginAt: err.response.data.lastLoginAt,
        };
      }
      const msg = err.response?.data?.message || 'Invalid email or password';
      setError(msg);
      return { success: false, message: msg };
    }
  };

  // Logout handler
  const logout = async () => {
    try {
      await authAPI.logout();
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      try {
        localStorage.removeItem('skillarena_demo_token');
      } catch {
        // ignore
      }
      setUser(null);
    }
  };

  // Refresh user data (for wallet updates)
  const refreshUser = async () => {
    try {
      const res = await authAPI.getMe();
      if (res.data && res.data.user) {
        setUser(res.data.user);
      }
    } catch (err) {
      if (err.response?.data?.sessionRevoked) {
        setUser(null);
        setSessionRevokedNotice(err.response.data.message);
      }
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        error,
        setError,
        sessionRevokedNotice,
        setSessionRevokedNotice,
        sendOtp,
        verifyOtpAndRegister,
        loginWithGoogle,
        login,
        logout,
        refreshUser,
        isAuthenticated: !!user,
        role: user?.role,
        isSuperAdmin: user?.role === 'super_admin',
        isAdmin: user?.role === 'admin' || user?.role === 'super_admin',
        isStrictAdmin: user?.role === 'admin',
        isStudent: user?.role === 'customer',
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
