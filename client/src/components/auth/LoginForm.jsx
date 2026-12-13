import React, { useState } from 'react';
import {
  TextField,
  Button,
  IconButton,
  InputAdornment,
  Alert,
  CircularProgress,
} from '@mui/material';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import LoginIcon from '@mui/icons-material/Login';

const LoginForm = ({
  email,
  setEmail,
  password,
  setPassword,
  onSubmit,
  loading,
  errorMsg,
  onErrorDismiss,
}) => {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <form onSubmit={onSubmit} className="space-y-4">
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

      <div>
        <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">
          Email Address
        </label>
        <TextField
          fullWidth
          type="email"
          placeholder="name@contest.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={loading}
          size="medium"
          required
        />
      </div>

      <div>
        <div className="flex justify-between items-center mb-1.5">
          <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider">
            Password
          </label>
        </div>
        <TextField
          fullWidth
          type={showPassword ? 'text' : 'password'}
          placeholder="••••••••"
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

      <Button
        fullWidth
        type="submit"
        variant="contained"
        color="primary"
        size="large"
        disabled={loading}
        startIcon={!loading && <LoginIcon />}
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
          'Sign In'
        )}
      </Button>
    </form>
  );
};

export default LoginForm;
