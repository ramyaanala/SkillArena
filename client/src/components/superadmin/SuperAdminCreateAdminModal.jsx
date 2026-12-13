import React, { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  CircularProgress,
  Typography,
  Alert,
  Checkbox,
  FormControlLabel,
  Divider,
} from '@mui/material';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import ShieldIcon from '@mui/icons-material/Shield';
import LockIcon from '@mui/icons-material/Lock';
import { superAdminAPI } from '../../services/api';
import { useSnackbar } from '../../context/SnackbarContext';

const SuperAdminCreateAdminModal = ({ open, onClose, onAdminCreated }) => {
  const { showSuccess, showError } = useSnackbar();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
  });

  // Zero Default Access (All unchecked by default)
  const [adminPermissions, setAdminPermissions] = useState({
    canManageContests: false,
    canCreateContests: false,
    canViewStudents: false,
    canManageWallets: false,
    canViewTransactions: false,
    canDeclareWinners: false,
  });

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleTogglePermission = (key) => {
    setAdminPermissions((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.password) {
      setErrorMsg('Please fill in all required fields');
      return;
    }

    if (formData.password.length < 6) {
      setErrorMsg('Password must be at least 6 characters long');
      return;
    }

    try {
      setLoading(true);
      setErrorMsg('');
      const res = await superAdminAPI.createAdmin({
        name: formData.name.trim(),
        email: formData.email.trim(),
        password: formData.password,
        adminPermissions,
      });

      if (res.data && res.data.success) {
        showSuccess(res.data.message || `Host Admin ${formData.name} provisioned successfully!`);
        setFormData({
          name: '',
          email: '',
          password: '',
        });
        setAdminPermissions({
          canManageContests: false,
          canCreateContests: false,
          canViewStudents: false,
          canManageWallets: false,
          canViewTransactions: false,
          canDeclareWinners: false,
        });
        if (onAdminCreated) {
          onAdminCreated(res.data.admin);
        }
        onClose();
      } else {
        const msg = res.data?.message || 'Failed to provision admin account';
        setErrorMsg(msg);
        showError(msg);
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Server error creating administrator account.';
      setErrorMsg(msg);
      showError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={loading ? undefined : onClose}
      maxWidth="md"
      fullWidth
      slotProps={{
        paper: {
          sx: {
            backgroundColor: '#0f172a',
            border: '1px solid rgba(239, 68, 68, 0.3)',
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
            <div className="w-10 h-10 rounded-full bg-red-500/10 border border-red-500/30 flex items-center justify-center flex-shrink-0">
              <PersonAddIcon sx={{ color: '#f87171', fontSize: 22 }} />
            </div>
            <div>
              <Typography variant="h6" className="font-extrabold text-white text-base sm:text-lg">
                Provision Host Administrator
              </Typography>
              <Typography variant="caption" className="text-red-400 font-medium">
                Internal Role Provisioning (Super Admin Authority Only)
              </Typography>
            </div>
          </div>
        </DialogTitle>

        <DialogContent sx={{ p: 2.5, pt: 1 }} className="space-y-4">
          <div className="p-3 rounded-xl bg-amber-950/20 border border-amber-500/30 flex items-center space-x-2 text-xs text-amber-300">
            <LockIcon sx={{ fontSize: 16, color: '#f59e0b' }} />
            <span>
              <strong>Zero-Default-Trust Policy:</strong> New admins have NO default permissions or tournament access. Explicitly check the capabilities you wish to grant below.
            </span>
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1 uppercase tracking-wider">
                Full Name *
              </label>
              <TextField
                fullWidth
                placeholder="e.g. Sarah Connor"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
                size="small"
                disabled={loading}
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1 uppercase tracking-wider">
                Administrator Email Address *
              </label>
              <TextField
                fullWidth
                type="email"
                placeholder="e.g. sarah.admin@contest.com"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                required
                size="small"
                disabled={loading}
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1 uppercase tracking-wider">
              Initial Account Password *
            </label>
            <TextField
              fullWidth
              type="password"
              placeholder="Minimum 6 characters"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              required
              size="small"
              disabled={loading}
            />
          </div>

          <Divider sx={{ borderColor: '#1e293b' }} />

          {/* Granular Permission Toggles */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-indigo-300 uppercase tracking-wider flex items-center gap-1.5">
              <ShieldIcon sx={{ fontSize: 16, color: '#818cf8' }} />
              Grant Initial Privileges & Module Access:
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-slate-950/70 p-3 rounded-xl border border-slate-800">
              <FormControlLabel
                control={
                  <Checkbox
                    checked={adminPermissions.canManageContests}
                    onChange={() => handleTogglePermission('canManageContests')}
                    size="small"
                    sx={{ color: '#64748b', '&.Mui-checked': { color: '#10b981' } }}
                  />
                }
                label={
                  <div>
                    <p className="text-xs font-bold text-white">🏆 Manage Assigned Contests</p>
                    <p className="text-[10px] text-slate-400">View and manage delegated tournaments</p>
                  </div>
                }
              />

              <FormControlLabel
                control={
                  <Checkbox
                    checked={adminPermissions.canCreateContests}
                    onChange={() => handleTogglePermission('canCreateContests')}
                    size="small"
                    sx={{ color: '#64748b', '&.Mui-checked': { color: '#10b981' } }}
                  />
                }
                label={
                  <div>
                    <p className="text-xs font-bold text-white">➕ Create New Contests</p>
                    <p className="text-[10px] text-slate-400">Authorize drafting and building competitions</p>
                  </div>
                }
              />

              <FormControlLabel
                control={
                  <Checkbox
                    checked={adminPermissions.canViewStudents}
                    onChange={() => handleTogglePermission('canViewStudents')}
                    size="small"
                    sx={{ color: '#64748b', '&.Mui-checked': { color: '#10b981' } }}
                  />
                }
                label={
                  <div>
                    <p className="text-xs font-bold text-white">👥 View Student Directory</p>
                    <p className="text-[10px] text-slate-400">Access registered student profiles</p>
                  </div>
                }
              />

              <FormControlLabel
                control={
                  <Checkbox
                    checked={adminPermissions.canManageWallets}
                    onChange={() => handleTogglePermission('canManageWallets')}
                    size="small"
                    sx={{ color: '#64748b', '&.Mui-checked': { color: '#10b981' } }}
                  />
                }
                label={
                  <div>
                    <p className="text-xs font-bold text-white">💳 Adjust Student Balances</p>
                    <p className="text-[10px] text-slate-400">Credit / debit student wallet balances</p>
                  </div>
                }
              />

              <FormControlLabel
                control={
                  <Checkbox
                    checked={adminPermissions.canViewTransactions}
                    onChange={() => handleTogglePermission('canViewTransactions')}
                    size="small"
                    sx={{ color: '#64748b', '&.Mui-checked': { color: '#10b981' } }}
                  />
                }
                label={
                  <div>
                    <p className="text-xs font-bold text-white">📊 View Transaction Logs</p>
                    <p className="text-[10px] text-slate-400">Access financial audit trail for assigned contests</p>
                  </div>
                }
              />

              <FormControlLabel
                control={
                  <Checkbox
                    checked={adminPermissions.canDeclareWinners}
                    onChange={() => handleTogglePermission('canDeclareWinners')}
                    size="small"
                    sx={{ color: '#64748b', '&.Mui-checked': { color: '#10b981' } }}
                  />
                }
                label={
                  <div>
                    <p className="text-xs font-bold text-white">👑 Declare Tournament Winners</p>
                    <p className="text-[10px] text-slate-400">Crown 1st place and settle ₹ prize pools</p>
                  </div>
                }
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
            }}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            color="error"
            disabled={loading}
            sx={{
              fontSize: '0.8rem',
              fontWeight: 700,
              textTransform: 'none',
              px: 2.5,
              py: 1,
            }}
          >
            {loading ? <CircularProgress size={18} color="inherit" /> : 'Register & Provision Admin'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};

export default SuperAdminCreateAdminModal;
