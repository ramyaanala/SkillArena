import React from 'react';
import {
  TextField,
  Button,
  CircularProgress,
  Alert,
} from '@mui/material';
import SendIcon from '@mui/icons-material/Send';

const RegisterStepEmail = ({
  name,
  setName,
  email,
  setEmail,
  onSubmit,
  loading,
  errorMsg,
  onErrorDismiss,
}) => {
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
          Full Name
        </label>
        <TextField
          fullWidth
          type="text"
          placeholder="e.g. Alex Johnson"
          value={name}
          onChange={(e) => setName(e.target.value)}
          disabled={loading}
          size="medium"
          required
        />
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">
          Student Email Address
        </label>
        <TextField
          fullWidth
          type="email"
          placeholder="student@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={loading}
          size="medium"
          required
        />
      </div>

      <Button
        fullWidth
        type="submit"
        variant="contained"
        color="primary"
        size="large"
        disabled={loading}
        startIcon={!loading && <SendIcon />}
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
          'Send Verification OTP'
        )}
      </Button>
    </form>
  );
};

export default RegisterStepEmail;
