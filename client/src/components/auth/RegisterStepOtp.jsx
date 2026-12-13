import React, { useState } from 'react';
import {
  TextField,
  Button,
  IconButton,
  InputAdornment,
  CircularProgress,
  Alert,
} from '@mui/material';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import MarkEmailReadIcon from '@mui/icons-material/MarkEmailRead';
import EditIcon from '@mui/icons-material/Edit';
import KeyIcon from '@mui/icons-material/Key';

const RegisterStepOtp = ({
  email,
  otp,
  setOtp,
  password,
  setPassword,
  confirmPassword,
  setConfirmPassword,
  resendTimer,
  onResendOtp,
  onEditEmail,
  onSubmit,
  loading,
  errorMsg,
  onErrorDismiss,
}) => {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {/* Email Confirmation & Edit Button */}
      <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <MarkEmailReadIcon className="text-indigo-400 text-lg" />
          <div>
            <p className="text-[11px] text-slate-400">OTP Sent to:</p>
            <p className="text-xs font-bold text-white truncate max-w-[200px]">{email}</p>
          </div>
        </div>
        <Button
          size="small"
          variant="text"
          onClick={onEditEmail}
          startIcon={<EditIcon sx={{ fontSize: 14 }} />}
          sx={{ color: '#818cf8', fontSize: '0.75rem' }}
        >
          Change
        </Button>
      </div>

      {errorMsg && (
        <Alert
          severity="error"
          onClose={onErrorDismiss}
          sx={{
            backgroundColor: 'rgba(239, 68, 68, 0.1)',
            color: '#fca5a5',
            border: '1px solid rgba(239, 68, 68, 0.2)',
            fontSize: '0.85rem',
          }}
        >
          {errorMsg}
        </Alert>
      )}

      {/* 6-Digit OTP input */}
      <div>
        <div className="flex justify-between items-center mb-1.5">
          <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider">
            6-Digit Verification Code
          </label>
          {resendTimer > 0 ? (
            <span className="text-[11px] text-slate-400">
              Resend in <strong className="text-slate-200">{resendTimer}s</strong>
            </span>
          ) : (
            <button
              type="button"
              onClick={onResendOtp}
              className="text-[11px] text-indigo-400 hover:text-indigo-300 font-semibold underline cursor-pointer bg-transparent border-0 p-0"
            >
              Resend OTP
            </button>
          )}
        </div>
        <TextField
          fullWidth
          type="text"
          placeholder="123456"
          value={otp}
          onChange={(e) => setOtp(e.target.value)}
          disabled={loading}
          size="medium"
          required
          slotProps={{
            input: {
              sx: {
                letterSpacing: '6px',
                fontSize: '1.25rem',
                fontWeight: 'bold',
                textAlign: 'center',
                fontFamily: 'monospace',
              },
            },
          }}
        />
      </div>

      {/* Password & Confirm Password */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">
            Create Password
          </label>
          <TextField
            fullWidth
            type={showPassword ? 'text' : 'password'}
            placeholder="Min 6 chars"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={loading}
            size="medium"
            required
            slotProps={{
              input: {
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      onClick={() => setShowPassword(!showPassword)}
                      edge="end"
                      sx={{ color: '#94a3b8' }}
                    >
                      {showPassword ? <VisibilityOff /> : <Visibility />}
                    </IconButton>
                  </InputAdornment>
                ),
              },
            }}
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">
            Confirm Password
          </label>
          <TextField
            fullWidth
            type={showPassword ? 'text' : 'password'}
            placeholder="Repeat password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            disabled={loading}
            size="medium"
            required
          />
        </div>
      </div>

      <Button
        fullWidth
        type="submit"
        variant="contained"
        color="primary"
        size="large"
        disabled={loading}
        startIcon={!loading && <KeyIcon />}
        sx={{
          py: 1.5,
          fontSize: '0.95rem',
          fontWeight: 700,
          mt: 2,
        }}
      >
        {loading ? (
          <CircularProgress size={24} color="inherit" />
        ) : (
          'Verify Code & Set Password (+₹100)'
        )}
      </Button>
    </form>
  );
};

export default RegisterStepOtp;
