import React from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  CircularProgress,
  Typography,
} from '@mui/material';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import DevicesIcon from '@mui/icons-material/Devices';
import LogoutIcon from '@mui/icons-material/Logout';

const ActiveSessionDialog = ({
  open,
  onClose,
  onConfirmLogoutOthers,
  lastLoginDevice,
  lastLoginAt,
  loading,
}) => {
  const formattedTime = lastLoginAt
    ? new Date(lastLoginAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', month: 'short', day: 'numeric' })
    : null;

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
            border: '1px solid rgba(251, 191, 36, 0.3)',
            borderRadius: '20px',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.7)',
            p: 1.5,
          },
        },
      }}
    >
      <DialogTitle sx={{ p: 2, pb: 1 }}>
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center flex-shrink-0">
            <WarningAmberIcon sx={{ color: '#fbbf24', fontSize: 24 }} />
          </div>
          <div>
            <Typography variant="h6" className="font-extrabold text-white text-base sm:text-lg">
              Active Session Detected
            </Typography>
            <Typography variant="caption" className="text-amber-400 font-medium">
              Single Device Policy Active
            </Typography>
          </div>
        </div>
      </DialogTitle>

      <DialogContent sx={{ p: 2, pt: 1 }}>
        <div className="space-y-4">
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            Your account is already logged in on another device or browser session.
            To protect your account and ensure fair competition, only <strong>one active session</strong> is permitted at a time.
          </p>

          {/* Active Device Pill */}
          <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center space-x-3">
            <DevicesIcon sx={{ color: '#94a3b8', fontSize: 20 }} />
            <div className="text-xs">
              <p className="text-slate-400 font-medium">Active Session:</p>
              <p className="text-white font-semibold">
                {lastLoginDevice || 'Another Browser/Device'}
                {formattedTime && <span className="text-slate-400 font-normal"> (since {formattedTime})</span>}
              </p>
            </div>
          </div>

          <p className="text-[11px] text-slate-400">
            Clicking <strong>Log Out Others & Continue</strong> will automatically terminate the other active session and sign you in on this device.
          </p>
        </div>
      </DialogContent>

      <DialogActions sx={{ p: 2, pt: 0, gap: 1 }}>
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
          onClick={onConfirmLogoutOthers}
          variant="contained"
          color="warning"
          disabled={loading}
          startIcon={!loading && <LogoutIcon sx={{ fontSize: 16 }} />}
          sx={{
            fontSize: '0.8rem',
            fontWeight: 700,
            textTransform: 'none',
            px: 2.5,
            py: 1,
            backgroundColor: '#d97706',
            '&:hover': {
              backgroundColor: '#b45309',
            },
          }}
        >
          {loading ? <CircularProgress size={18} color="inherit" /> : 'Log Out Others & Continue'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ActiveSessionDialog;
