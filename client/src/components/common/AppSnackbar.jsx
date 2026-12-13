import React, { useState, useEffect } from 'react';
import {
  Snackbar,
  IconButton,
  Slide,
  LinearProgress,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ErrorIcon from '@mui/icons-material/Error';
import InfoIcon from '@mui/icons-material/Info';
import WarningIcon from '@mui/icons-material/Warning';
import { useSnackbar } from '../../context/SnackbarContext';

function SlideTransition(props) {
  return <Slide {...props} direction="left" />;
}

const AppSnackbar = () => {
  const { snackbar, hideSnackbar } = useSnackbar();
  const { open, message, severity, duration } = snackbar;

  const [progress, setProgress] = useState(100);

  // Animate the countdown progress bar matching the duration
  useEffect(() => {
    if (!open) {
      return;
    }

    const startTime = Date.now();
    const intervalTime = 50;

    const timer = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const next = Math.max(0, 100 - (elapsed / duration) * 100);
      setProgress(next);
      if (next <= 0) {
        clearInterval(timer);
      }
    }, intervalTime);

    return () => clearInterval(timer);
  }, [open, duration]);

  const getSeverityStyles = () => {
    switch (severity) {
      case 'success':
        return {
          bg: '#064e3b',
          border: '1px solid rgba(52, 211, 153, 0.4)',
          textColor: '#ecfdf5',
          iconColor: '#34d399',
          progressColor: '#10b981',
          icon: <CheckCircleIcon sx={{ color: '#34d399', fontSize: 20 }} />,
        };
      case 'error':
        return {
          bg: '#450a0a',
          border: '1px solid rgba(248, 113, 113, 0.4)',
          textColor: '#fef2f2',
          iconColor: '#f87171',
          progressColor: '#ef4444',
          icon: <ErrorIcon sx={{ color: '#f87171', fontSize: 20 }} />,
        };
      case 'warning':
        return {
          bg: '#451a03',
          border: '1px solid rgba(251, 191, 36, 0.4)',
          textColor: '#fffbeb',
          iconColor: '#fbbf24',
          progressColor: '#f59e0b',
          icon: <WarningIcon sx={{ color: '#fbbf24', fontSize: 20 }} />,
        };
      default: // info
        return {
          bg: '#1e1b4b',
          border: '1px solid rgba(129, 140, 248, 0.4)',
          textColor: '#eef2ff',
          iconColor: '#818cf8',
          progressColor: '#6366f1',
          icon: <InfoIcon sx={{ color: '#818cf8', fontSize: 20 }} />,
        };
    }
  };

  const styleConfig = getSeverityStyles();

  return (
    <Snackbar
      open={open}
      autoHideDuration={duration}
      onClose={hideSnackbar}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      TransitionComponent={SlideTransition}
      sx={{
        bottom: { xs: 16, sm: 24 },
        right: { xs: 16, sm: 24 },
        zIndex: 9999,
      }}
    >
      <div
        className="rounded-xl shadow-2xl overflow-hidden backdrop-blur-xl transition-all duration-200"
        style={{
          backgroundColor: styleConfig.bg,
          border: styleConfig.border,
          minWidth: '300px',
          maxWidth: '440px',
        }}
      >
        <div className="flex items-center justify-between p-3.5 space-x-3">
          {/* Icon */}
          <div className="flex-shrink-0 flex items-center">
            {styleConfig.icon}
          </div>

          {/* Message text */}
          <div className="flex-grow text-xs sm:text-sm font-medium leading-snug" style={{ color: styleConfig.textColor }}>
            {message}
          </div>

          {/* Close button */}
          <div className="flex-shrink-0 pl-1">
            <IconButton
              size="small"
              aria-label="close"
              onClick={hideSnackbar}
              sx={{
                color: 'rgba(255, 255, 255, 0.7)',
                '&:hover': {
                  color: '#ffffff',
                  backgroundColor: 'rgba(255, 255, 255, 0.12)',
                },
                p: 0.5,
              }}
            >
              <CloseIcon sx={{ fontSize: 18 }} />
            </IconButton>
          </div>
        </div>

        {/* Auto-close Progress Bar Timer */}
        <LinearProgress
          variant="determinate"
          value={progress}
          sx={{
            height: 3,
            backgroundColor: 'rgba(0, 0, 0, 0.3)',
            '& .MuiLinearProgress-bar': {
              backgroundColor: styleConfig.progressColor,
              transition: 'transform 0.05s linear',
            },
          }}
        />
      </div>
    </Snackbar>
  );
};

export default AppSnackbar;
