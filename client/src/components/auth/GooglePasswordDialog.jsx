import React, { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  IconButton,
  InputAdornment,
  CircularProgress,
  Avatar,
  Typography,
  Alert,
} from '@mui/material';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';

const GooglePasswordDialog = ({
  open,
  onClose,
  googleData,
  onSubmitPassword,
  loading,
}) => {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!password || password.length < 6) {
      setErrorMsg('Password must be at least 6 characters long');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match');
      return;
    }
    setErrorMsg('');
    onSubmitPassword(password);
  };

  return (
    <Dialog
      open={open}
      onClose={loading ? undefined : onClose}
      maxWidth="xs"
      fullWidth
      slotProps={{
        paper: {
          sx: {
            backgroundColor: '#0f172a',
            border: '1px solid rgba(99, 102, 241, 0.3)',
            borderRadius: '20px',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.7)',
            p: 1,
          },
        },
      }}
    >
      <form onSubmit={handleSubmit}>
        <DialogTitle sx={{ p: 2.5, pb: 1.5 }}>
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-full bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center flex-shrink-0">
              <LockOutlinedIcon sx={{ color: '#818cf8', fontSize: 22 }} />
            </div>
            <div>
              <Typography variant="h6" className="font-extrabold text-white text-base sm:text-lg">
                Set Account Password
              </Typography>
              <Typography variant="caption" className="text-indigo-400 font-medium">
                Finish Google Registration
              </Typography>
            </div>
          </div>
        </DialogTitle>

        <DialogContent sx={{ p: 2.5, pt: 1 }} className="space-y-4">
          {/* Google Profile Card */}
          <div className="p-3.5 rounded-xl bg-slate-950/90 border border-slate-800 flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Avatar
                src={googleData?.avatar}
                alt={googleData?.name}
                sx={{ width: 38, height: 38, bgcolor: '#6366f1' }}
              >
                {googleData?.name ? googleData.name.charAt(0).toUpperCase() : 'G'}
              </Avatar>
              <div className="overflow-hidden">
                <p className="text-xs font-bold text-white truncate">{googleData?.name}</p>
                <p className="text-[11px] text-slate-400 truncate">{googleData?.email}</p>
              </div>
            </div>
            <span className="flex items-center text-[10px] font-bold text-emerald-400 bg-emerald-950/60 border border-emerald-500/30 px-2 py-0.5 rounded-full flex-shrink-0">
              <CheckCircleIcon sx={{ fontSize: 12, mr: 0.5 }} /> Verified
            </span>
          </div>

          {/* ₹100 Welcome Bonus Pill */}
          <div className="p-2.5 rounded-lg bg-emerald-950/40 border border-emerald-500/30 flex items-center space-x-2 text-xs text-emerald-300">
            <AccountBalanceWalletIcon sx={{ fontSize: 16, color: '#34d399' }} />
            <span><strong>₹100 Welcome Bonus</strong> will be credited on completion.</span>
          </div>

          {errorMsg && (
            <Alert
              severity="error"
              sx={{
                backgroundColor: 'rgba(239, 68, 68, 0.1)',
                color: '#fca5a5',
                border: '1px solid rgba(239, 68, 68, 0.2)',
                fontSize: '0.8rem',
                py: 0.5,
              }}
            >
              {errorMsg}
            </Alert>
          )}

          {/* Password Input */}
          <div className="space-y-3 pt-1">
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1 uppercase tracking-wider">
                Create Password
              </label>
              <TextField
                fullWidth
                type={showPassword ? 'text' : 'password'}
                placeholder="Minimum 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
                size="small"
                required
                slotProps={{
                  input: {
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          onClick={() => setShowPassword(!showPassword)}
                          edge="end"
                          size="small"
                          sx={{ color: '#94a3b8' }}
                        >
                          {showPassword ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                        </IconButton>
                      </InputAdornment>
                    ),
                  },
                }}
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1 uppercase tracking-wider">
                Confirm Password
              </label>
              <TextField
                fullWidth
                type={showPassword ? 'text' : 'password'}
                placeholder="Repeat password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={loading}
                size="small"
                required
              />
            </div>
          </div>
        </DialogContent>

        <DialogActions sx={{ p: 2.5, pt: 1, gap: 1 }}>
          <Button
            onClick={onClose}
            variant="outlined"
            disabled={loading}
            sx={{
              borderColor: '#334155',
              color: '#94a3b8',
              fontSize: '0.8rem',
              textTransform: 'none',
              '&:hover': {
                borderColor: '#475569',
                color: '#ffffff',
              },
            }}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            color="primary"
            disabled={loading}
            sx={{
              fontSize: '0.8rem',
              fontWeight: 700,
              textTransform: 'none',
              px: 2.5,
              py: 1,
            }}
          >
            {loading ? <CircularProgress size={18} color="inherit" /> : 'Complete Registration (+₹100)'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};

export default GooglePasswordDialog;
