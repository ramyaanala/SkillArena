import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Card, CardContent } from '@mui/material';
import {
  AuthHeader,
  LoginForm,
  GoogleLoginButton,
  ActiveSessionDialog,
  GooglePasswordDialog,
} from '../components/auth';
import { useAuth } from '../context/AuthContext';
import { useSnackbar } from '../context/SnackbarContext';

const LoginPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, login, loginWithGoogle, isAuthenticated, sessionRevokedNotice, setSessionRevokedNotice } = useAuth();
  const { showSuccess, showError, showWarning } = useSnackbar();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(location.state?.message || '');

  // Session conflict state for single-session enforcement
  const [sessionConflict, setSessionConflict] = useState(null);
  const [forceLogoutLoading, setForceLogoutLoading] = useState(false);

  // New Google user password setup modal state
  const [googlePasswordData, setGooglePasswordData] = useState(null);
  const [googlePasswordLoading, setGooglePasswordLoading] = useState(false);

  // Notify if user was logged out because of another session
  useEffect(() => {
    if (sessionRevokedNotice) {
      showWarning(sessionRevokedNotice, 7000);
      setSessionRevokedNotice(null);
    }
  }, [sessionRevokedNotice, setSessionRevokedNotice, showWarning]);

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      navigate(user?.role === 'super_admin' ? '/super-admin' : '/dashboard');
    }
  }, [isAuthenticated, user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setErrorMsg('Please enter both email and password');
      showError('Please enter both email and password');
      return;
    }

    try {
      setLoading(true);
      setErrorMsg('');
      const res = await login(email, password, false);

      if (res.success) {
        showSuccess(`Welcome back, ${res.user?.name || 'User'}!`);
        // Super Admin directs straight to /super-admin console
        const targetPath = res.user?.role === 'super_admin' ? '/super-admin' : '/dashboard';
        navigate(targetPath);
      } else if (res.requireLogoutOthers) {
        // Active session on another device detected -> prompt user
        setSessionConflict({
          type: 'credentials',
          email,
          password,
          lastLoginDevice: res.lastLoginDevice,
          lastLoginAt: res.lastLoginAt,
        });
      } else {
        const msg = res.message || 'Invalid credentials';
        setErrorMsg(msg);
        showError(msg);
      }
    } catch {
      const msg = 'An unexpected error occurred. Please try again.';
      setErrorMsg(msg);
      showError(msg);
    } finally {
      setLoading(false);
    }
  };

  // Handler when user confirms force logout of other sessions
  const handleConfirmLogoutOthers = async () => {
    if (!sessionConflict) return;
    try {
      setForceLogoutLoading(true);
      let res;
      if (sessionConflict.type === 'credentials') {
        res = await login(sessionConflict.email, sessionConflict.password, true);
      } else if (sessionConflict.type === 'google') {
        res = await loginWithGoogle({ token: sessionConflict.token }, true);
      }

      if (res && res.success) {
        showSuccess('Previous sessions terminated. Signed in successfully!');
        setSessionConflict(null);
        const targetPath = res.user?.role === 'super_admin' ? '/super-admin' : '/dashboard';
        navigate(targetPath);
      } else {
        showError(res?.message || 'Failed to terminate other sessions');
      }
    } catch {
      showError('Error logging out other sessions');
    } finally {
      setForceLogoutLoading(false);
    }
  };

  // Handler when new Google user submits password to finish registration
  const handleGooglePasswordSubmit = async (newPassword) => {
    if (!googlePasswordData) return;
    try {
      setGooglePasswordLoading(true);
      const res = await loginWithGoogle({
        googleData: googlePasswordData,
        password: newPassword,
      });

      if (res.success) {
        showSuccess(res.message || 'Registration complete! ₹100 welcome bonus credited.');
        setGooglePasswordData(null);
        const targetPath = res.user?.role === 'super_admin' ? '/super-admin' : '/dashboard';
        navigate(targetPath);
      } else {
        showError(res.message || 'Failed to complete registration');
      }
    } catch {
      showError('Error creating account with password');
    } finally {
      setGooglePasswordLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-140px)] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 relative">
      {/* Ambient background blur */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[450px] h-[300px] bg-indigo-600/15 blur-[120px] rounded-full pointer-events-none -z-10" />

      <div className="max-w-md w-full space-y-6">
        {/* Header */}
        <AuthHeader
          title="Sign In to SkillArena"
          subtitle="Access your active tasks, competitions, and wallet balance"
        />

        {/* Login Card */}
        <Card className="border border-slate-800 shadow-2xl bg-slate-900/90 backdrop-blur-xl">
          <CardContent className="p-6 sm:p-8 space-y-5">
            {/* Google OAuth Login (auto-login if exists, ask password if new) */}
            <GoogleLoginButton
              text="Sign in with Google"
              onActiveSessionConflict={(conflictData) => setSessionConflict(conflictData)}
              onRequirePassword={(googleData) => setGooglePasswordData(googleData)}
            />

            {/* Clean Divider */}
            <div className="relative my-4">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-800" />
              </div>
              <div className="relative flex justify-center text-[11px] uppercase">
                <span className="bg-slate-900 px-3 text-slate-400 font-semibold tracking-wider">
                  Or sign in with email
                </span>
              </div>
            </div>

            {/* Modular Login Form */}
            <LoginForm
              email={email}
              setEmail={setEmail}
              password={password}
              setPassword={setPassword}
              onSubmit={handleSubmit}
              loading={loading}
              errorMsg={errorMsg}
              onErrorDismiss={() => setErrorMsg('')}
            />

            {/* Demo Student Account */}
            <div className="p-3.5 rounded-xl bg-indigo-500/10 border border-indigo-500/25 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="text-xs text-slate-300 space-y-0.5">
                <p className="font-semibold text-indigo-300 uppercase tracking-wider text-[10px]">
                  Demo Student Account
                </p>
                <p className="font-mono text-[11px] text-slate-200">
                  student@contest.com / password123
                </p>
              </div>
              <button
                type="button"
                disabled={loading}
                onClick={async () => {
                  const demoEmail = 'student@contest.com';
                  const demoPass = 'password123';
                  setEmail(demoEmail);
                  setPassword(demoPass);
                  setLoading(true);
                  setErrorMsg('');
                  try {
                    const res = await login(demoEmail, demoPass, false);
                    if (res.success) {
                      showSuccess(`Welcome back, ${res.user?.name || 'Alex Student'}!`);
                      navigate('/dashboard');
                    } else {
                      const msg = res.message || 'Demo login failed';
                      setErrorMsg(msg);
                      showError(msg);
                    }
                  } finally {
                    setLoading(false);
                  }
                }}
                className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
              >
                Use Demo Account
              </button>
            </div>

            {/* Footer switch */}
            <div className="text-center pt-4 border-t border-slate-800 text-xs text-slate-400">
              New to SkillArena?{' '}
              <Link
                to="/register"
                className="text-indigo-400 font-semibold hover:text-indigo-300 transition-colors no-underline"
              >
                Create a student account (+₹100)
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Active Concurrent Session Dialog */}
      <ActiveSessionDialog
        open={Boolean(sessionConflict)}
        onClose={() => setSessionConflict(null)}
        onConfirmLogoutOthers={handleConfirmLogoutOthers}
        lastLoginDevice={sessionConflict?.lastLoginDevice}
        lastLoginAt={sessionConflict?.lastLoginAt}
        loading={forceLogoutLoading}
      />

      {/* New Google User Password Setup Dialog */}
      <GooglePasswordDialog
        open={Boolean(googlePasswordData)}
        onClose={() => setGooglePasswordData(null)}
        googleData={googlePasswordData}
        onSubmitPassword={handleGooglePasswordSubmit}
        loading={googlePasswordLoading}
      />
    </div>
  );
};

export default LoginPage;
