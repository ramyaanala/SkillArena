import React, { useState } from 'react';
import { Button, CircularProgress } from '@mui/material';
import { useGoogleLogin } from '@react-oauth/google';
import { useAuth } from '../../context/AuthContext';
import { useSnackbar } from '../../context/SnackbarContext';

// Standard official Google Multi-color G logo SVG
const GoogleIcon = () => (
  <svg width="20" height="20" viewBox="0 0 48 48" className="mr-2.5">
    <path
      fill="#EA4335"
      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
    />
    <path
      fill="#4285F4"
      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
    />
    <path
      fill="#FBBC05"
      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
    />
    <path
      fill="#34A853"
      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
    />
    <path fill="none" d="M0 0h48v48H0z" />
  </svg>
);

const GoogleLoginButton = ({
  text = 'Continue with Google',
  onSuccessRedirect = '/dashboard',
  onActiveSessionConflict,
  onRequirePassword,
}) => {
  const { loginWithGoogle } = useAuth();
  const { showSuccess, showError, showWarning } = useSnackbar();
  const [loading, setLoading] = useState(false);

  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

  // Google OAuth Login flow with access_token
  const googleLoginTrigger = useGoogleLogin({
    onSuccess: async (tokenResponse) => {
      try {
        setLoading(true);
        const res = await loginWithGoogle({ token: tokenResponse.access_token });

        if (res.requirePasswordSetup) {
          // New Google user -> ask for password setup
          if (onRequirePassword) {
            onRequirePassword(res.googleData);
          } else {
            showSuccess('Google verified. Please set a password to continue.');
          }
        } else if (res.success) {
          // Existing user -> auto-login succeeded
          showSuccess(res.message || 'Authenticated successfully with Google!');
          const targetUrl = res.user?.role === 'super_admin' ? '/super-admin' : onSuccessRedirect;
          window.location.href = targetUrl;
        } else if (res.requireLogoutOthers) {
          // If active session on another device detected
          if (onActiveSessionConflict) {
            onActiveSessionConflict({
              type: 'google',
              token: tokenResponse.access_token,
              lastLoginDevice: res.lastLoginDevice,
              lastLoginAt: res.lastLoginAt,
            });
          } else {
            showError(res.message);
          }
        } else {
          showError(res.message || 'Google login failed');
        }
      } catch {
        showError('Google authentication failed. Please try again.');
      } finally {
        setLoading(false);
      }
    },
    onError: (errorResponse) => {
      console.error('Google OAuth Error:', errorResponse);
      showError('Google sign in was cancelled or failed.');
    },
  });

  const handleClick = () => {
    if (!googleClientId || googleClientId.trim() === '' || googleClientId.includes('your-google-client-id')) {
      showWarning(
        'Please add your VITE_GOOGLE_CLIENT_ID in client/.env from Google Cloud Console to activate Google OAuth.',
        6000
      );
      return;
    }
    googleLoginTrigger();
  };

  return (
    <Button
      fullWidth
      variant="outlined"
      size="large"
      onClick={handleClick}
      disabled={loading}
      sx={{
        py: 1.25,
        backgroundColor: '#0f172a',
        borderColor: '#334155',
        color: '#f8fafc',
        fontWeight: 600,
        fontSize: '0.9rem',
        textTransform: 'none',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: '0 2px 6px rgba(0, 0, 0, 0.2)',
        '&:hover': {
          backgroundColor: '#1e293b',
          borderColor: '#475569',
        },
      }}
    >
      {loading ? (
        <CircularProgress size={22} color="inherit" />
      ) : (
        <>
          <GoogleIcon />
          <span>{text}</span>
        </>
      )}
    </Button>
  );
};

export default GoogleLoginButton;
