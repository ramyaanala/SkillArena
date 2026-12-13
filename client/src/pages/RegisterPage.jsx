import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Card, CardContent } from '@mui/material';
import SchoolIcon from '@mui/icons-material/School';
import {
  AuthHeader,
  StarterBonusBadge,
  GoogleLoginButton,
  ActiveSessionDialog,
  GooglePasswordDialog,
  RegisterStepEmail,
  RegisterStepOtp,
} from '../components/auth';
import { useAuth } from '../context/AuthContext';
import { useSnackbar } from '../context/SnackbarContext';

const RegisterPage = () => {
  const navigate = useNavigate();
  const { sendOtp, verifyOtpAndRegister, loginWithGoogle, isAuthenticated } = useAuth();
  const { showSuccess, showError } = useSnackbar();

  // Multi-step state: 1 = Enter details & Send OTP, 2 = Enter OTP & Set Password
  const [step, setStep] = useState(1);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    otp: '',
    password: '',
    confirmPassword: '',
  });

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [resendTimer, setResendTimer] = useState(0);

  // Active session conflict state
  const [sessionConflict, setSessionConflict] = useState(null);
  const [forceLogoutLoading, setForceLogoutLoading] = useState(false);

  // New Google user password setup modal state
  const [googlePasswordData, setGooglePasswordData] = useState(null);
  const [googlePasswordLoading, setGooglePasswordLoading] = useState(false);

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard');
    }
  }, [isAuthenticated, navigate]);

  // Resend OTP countdown timer
  useEffect(() => {
    let interval;
    if (resendTimer > 0) {
      interval = setInterval(() => {
        setResendTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [resendTimer]);

  // Step 1: Send OTP
  const handleSendOtp = async (e) => {
    e.preventDefault();
    const { name, email } = formData;

    if (!name.trim()) {
      setErrorMsg('Please enter your full name');
      showError('Please enter your full name');
      return;
    }
    if (!email.trim() || !/^\S+@\S+\.\S+$/.test(email.trim())) {
      setErrorMsg('Please enter a valid email address');
      showError('Please enter a valid email address');
      return;
    }

    try {
      setLoading(true);
      setErrorMsg('');
      const res = await sendOtp(email.trim(), name.trim());
      if (res.success) {
        setStep(2);
        setResendTimer(60); // 60s countdown
        showSuccess(`Verification code sent to ${email.trim()}! Please check your inbox.`);
      } else {
        const msg = res.message || 'Failed to send verification email';
        setErrorMsg(msg);
        showError(msg);
      }
    } catch {
      const msg = 'Network error. Please try again.';
      setErrorMsg(msg);
      showError(msg);
    } finally {
      setLoading(false);
    }
  };

  // Resend OTP handler in Step 2
  const handleResendOtp = async () => {
    if (resendTimer > 0) return;
    try {
      setLoading(true);
      setErrorMsg('');
      const res = await sendOtp(formData.email.trim(), formData.name.trim());
      if (res.success) {
        setResendTimer(60);
        showSuccess('New verification code sent! Please check your inbox.');
      } else {
        const msg = res.message || 'Failed to resend verification code';
        setErrorMsg(msg);
        showError(msg);
      }
    } catch {
      showError('Error resending verification code');
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Verify OTP & Complete Registration
  const handleVerifyAndRegister = async (e) => {
    e.preventDefault();
    const { name, email, otp, password, confirmPassword } = formData;

    if (!otp || otp.trim().length !== 6) {
      setErrorMsg('Please enter the 6-digit verification code');
      showError('Please enter the 6-digit verification code');
      return;
    }

    if (!password || password.length < 6) {
      setErrorMsg('Password must be at least 6 characters long');
      showError('Password must be at least 6 characters long');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match');
      showError('Passwords do not match');
      return;
    }

    try {
      setLoading(true);
      setErrorMsg('');
      const res = await verifyOtpAndRegister({
        name: name.trim(),
        email: email.trim(),
        otp: otp.trim(),
        password,
      });

      if (res.success) {
        showSuccess('Student account created! ₹100 starter bonus credited.');
        navigate('/dashboard');
      } else {
        const msg = res.message || 'Registration failed';
        setErrorMsg(msg);
        showError(msg);
      }
    } catch {
      const msg = 'Verification failed. Please check your OTP code.';
      setErrorMsg(msg);
      showError(msg);
    } finally {
      setLoading(false);
    }
  };

  // Force logout handler for Google sign up
  const handleConfirmLogoutOthers = async () => {
    if (!sessionConflict) return;
    try {
      setForceLogoutLoading(true);
      const res = await loginWithGoogle({ token: sessionConflict.token }, true);
      if (res && res.success) {
        showSuccess('Previous sessions terminated. Signed in successfully!');
        setSessionConflict(null);
        navigate('/dashboard');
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
        navigate('/dashboard');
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
      {/* Ambient background glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[350px] bg-emerald-600/10 blur-[130px] rounded-full pointer-events-none -z-10" />

      <div className="max-w-lg w-full space-y-6">
        {/* Header */}
        <AuthHeader
          title="Student Registration"
          subtitle={
            step === 1
              ? 'Join SkillArena to compete in skill tasks and win real prizes'
              : 'Enter the 6-digit OTP code sent to your email and set your password'
          }
          badgeLabel="Verified Account"
          badgeIcon={<SchoolIcon sx={{ fontSize: 16 }} />}
        />

        {/* Register Card */}
        <Card className="border border-slate-800 shadow-2xl bg-slate-900/90 backdrop-blur-xl">
          <CardContent className="p-6 sm:p-8 space-y-5">
            {/* Starter Bonus Callout */}
            <StarterBonusBadge amount="100" />

            {/* In Step 1: Offer 1-Click Google Sign Up */}
            {step === 1 && (
              <>
                <GoogleLoginButton
                  text="Sign up with Google (+₹100)"
                  onActiveSessionConflict={(conflictData) => setSessionConflict(conflictData)}
                  onRequirePassword={(googleData) => setGooglePasswordData(googleData)}
                />

                <div className="relative my-3">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-slate-800" />
                  </div>
                  <div className="relative flex justify-center text-[11px] uppercase">
                    <span className="bg-slate-900 px-3 text-slate-400 font-semibold tracking-wider">
                      Or register with email OTP
                    </span>
                  </div>
                </div>
              </>
            )}

            {/* Step 1 Component: Name, Email & Send OTP */}
            {step === 1 && (
              <RegisterStepEmail
                name={formData.name}
                setName={(val) => setFormData((prev) => ({ ...prev, name: val }))}
                email={formData.email}
                setEmail={(val) => setFormData((prev) => ({ ...prev, email: val }))}
                onSubmit={handleSendOtp}
                loading={loading}
                errorMsg={errorMsg}
                onErrorDismiss={() => setErrorMsg('')}
              />
            )}

            {/* Step 2 Component: Verify OTP & Set Password */}
            {step === 2 && (
              <RegisterStepOtp
                email={formData.email}
                otp={formData.otp}
                setOtp={(val) => setFormData((prev) => ({ ...prev, otp: val }))}
                password={formData.password}
                setPassword={(val) => setFormData((prev) => ({ ...prev, password: val }))}
                confirmPassword={formData.confirmPassword}
                setConfirmPassword={(val) => setFormData((prev) => ({ ...prev, confirmPassword: val }))}
                resendTimer={resendTimer}
                onResendOtp={handleResendOtp}
                onEditEmail={() => {
                  setStep(1);
                  setErrorMsg('');
                }}
                onSubmit={handleVerifyAndRegister}
                loading={loading}
                errorMsg={errorMsg}
                onErrorDismiss={() => setErrorMsg('')}
              />
            )}

            {/* Footer link to Login */}
            <div className="text-center pt-3 border-t border-slate-800 text-xs text-slate-400">
              Already registered?{' '}
              <Link
                to="/login"
                className="text-indigo-400 font-semibold hover:text-indigo-300 transition-colors no-underline"
              >
                Sign in to your account
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Active Session Dialog */}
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

export default RegisterPage;
