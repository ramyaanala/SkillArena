import React, { useState } from 'react';
import {
  Card,
  CardContent,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Avatar,
  Chip,
  Button,
  Switch,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Checkbox,
  FormControlLabel,
  Tooltip,
  Divider,
  Typography,
} from '@mui/material';
import SupervisorAccountIcon from '@mui/icons-material/SupervisorAccount';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import ShieldIcon from '@mui/icons-material/Shield';
import LockIcon from '@mui/icons-material/Lock';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import { superAdminAPI, contestAPI } from '../../services/api';
import { useSnackbar } from '../../context/SnackbarContext';

const SuperAdminAdminsTable = ({
  admins = [],
  loading = false,
  onToggleStatus,
  onOpenCreateModal,
  onAdminUpdated,
}) => {
  const { showSuccess, showError } = useSnackbar();

  const [selectedAdminForEdit, setSelectedAdminForEdit] = useState(null);
  const [editPermissionsModalOpen, setEditPermissionsModalOpen] = useState(false);
  const [allContests, setAllContests] = useState([]);
  const [loadingContests, setLoadingContests] = useState(false);
  const [savingPermissions, setSavingPermissions] = useState(false);

  // Edit Modal State
  const [permissionsState, setPermissionsState] = useState({
    canManageContests: false,
    canCreateContests: false,
    canViewStudents: false,
    canManageWallets: false,
    canViewTransactions: false,
    canDeclareWinners: false,
  });
  const [selectedContestIds, setSelectedContestIds] = useState([]);

  // Fetch all system contests so Super Admin can assign/unassign easily
  const fetchAllContests = async () => {
    try {
      setLoadingContests(true);
      const res = await contestAPI.getContests();
      if (res.data && res.data.success) {
        setAllContests(res.data.contests || []);
      }
    } catch (err) {
      console.warn('Could not load contests for assignment:', err.message);
    } finally {
      setLoadingContests(false);
    }
  };

  const handleOpenEditDialog = (admin) => {
    setSelectedAdminForEdit(admin);
    setPermissionsState({
      canManageContests: Boolean(admin.adminPermissions?.canManageContests),
      canCreateContests: Boolean(admin.adminPermissions?.canCreateContests),
      canViewStudents: Boolean(admin.adminPermissions?.canViewStudents),
      canManageWallets: Boolean(admin.adminPermissions?.canManageWallets),
      canViewTransactions: Boolean(admin.adminPermissions?.canViewTransactions),
      canDeclareWinners: Boolean(admin.adminPermissions?.canDeclareWinners),
    });

    const currentAssignedIds = Array.isArray(admin.assignedContests)
      ? admin.assignedContests.map((c) => c.id || c._id || c)
      : [];
    setSelectedContestIds(currentAssignedIds);

    fetchAllContests();
    setEditPermissionsModalOpen(true);
  };

  const handleTogglePermission = (key) => {
    setPermissionsState((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleToggleContestSelection = (contestId) => {
    setSelectedContestIds((prev) =>
      prev.includes(contestId)
        ? prev.filter((id) => id !== contestId)
        : [...prev, contestId]
    );
  };

  const handleSavePermissions = async () => {
    if (!selectedAdminForEdit) return;

    try {
      setSavingPermissions(true);
      const res = await superAdminAPI.updateAdminPermissions(selectedAdminForEdit.id, {
        adminPermissions: permissionsState,
        assignedContests: selectedContestIds,
      });

      if (res.data && res.data.success) {
        showSuccess(res.data.message || 'Permissions & contest access updated successfully!');
        setEditPermissionsModalOpen(false);
        if (onAdminUpdated) onAdminUpdated();
        else window.location.reload();
      }
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to update administrator permissions');
    } finally {
      setSavingPermissions(false);
    }
  };

  return (
    <>
      <Card className="bg-[#090d16] border border-slate-800 rounded-2xl shadow-xl">
        <CardContent className="p-5 sm:p-6 space-y-5">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-base sm:text-lg font-extrabold text-white flex items-center gap-2">
                  <SupervisorAccountIcon className="text-amber-400" />
                  Host Administrator Governance & Access Delegation
                </h3>
                <Chip
                  icon={<LockIcon sx={{ fontSize: 13 }} />}
                  label="ZERO DEFAULT ACCESS"
                  size="small"
                  sx={{
                    height: 20,
                    fontSize: '0.62rem',
                    fontWeight: 800,
                    backgroundColor: 'rgba(239, 68, 68, 0.15)',
                    color: '#f87171',
                    border: '1px solid rgba(239, 68, 68, 0.3)',
                  }}
                />
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Every data domain & competition must be explicitly delegated by the Chief Super Administrator.
              </p>
            </div>

            <Button
              variant="contained"
              color="error"
              startIcon={<PersonAddIcon />}
              onClick={onOpenCreateModal}
              sx={{
                fontSize: '0.8rem',
                fontWeight: 700,
                textTransform: 'none',
                px: 2.5,
                py: 1,
                boxShadow: '0 4px 14px rgba(239, 68, 68, 0.4)',
              }}
            >
              + Register New Admin
            </Button>
          </div>

          {/* Admins Table / Loading / Empty State */}
          {loading ? (
            <div className="p-12 flex flex-col items-center justify-center space-y-3">
              <CircularProgress size={28} sx={{ color: '#ef4444' }} />
              <p className="text-xs text-slate-400">Loading administrator directory...</p>
            </div>
          ) : admins.length > 0 ? (
            <TableContainer className="rounded-xl border border-slate-800/80 overflow-x-auto">
              <Table size="small">
                <TableHead sx={{ backgroundColor: '#020617' }}>
                  <TableRow>
                    <TableCell sx={{ color: '#94a3b8', fontSize: '0.75rem', fontWeight: 700, borderColor: '#1e293b' }}>
                      ADMINISTRATOR
                    </TableCell>
                    <TableCell sx={{ color: '#94a3b8', fontSize: '0.75rem', fontWeight: 700, borderColor: '#1e293b' }}>
                      GRANTED PERMISSIONS
                    </TableCell>
                    <TableCell sx={{ color: '#94a3b8', fontSize: '0.75rem', fontWeight: 700, borderColor: '#1e293b' }}>
                      DELEGATED CONTESTS
                    </TableCell>
                    <TableCell sx={{ color: '#94a3b8', fontSize: '0.75rem', fontWeight: 700, borderColor: '#1e293b' }}>
                      STATUS
                    </TableCell>
                    <TableCell align="right" sx={{ color: '#94a3b8', fontSize: '0.75rem', fontWeight: 700, borderColor: '#1e293b' }}>
                      ACCESS ACTIONS
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {admins.map((adm) => {
                    const isActive = adm.isActive !== false;
                    const p = adm.adminPermissions || {};
                    const assignedCount = adm.assignedContestsCount || (adm.assignedContests?.length || 0);

                    return (
                      <TableRow key={adm.id} sx={{ '&:hover': { backgroundColor: 'rgba(30, 41, 59, 0.4)' }, borderColor: '#1e293b' }}>
                        {/* Admin Name & Email */}
                        <TableCell sx={{ borderColor: '#1e293b', py: 2 }}>
                          <div className="flex items-center space-x-3">
                            <Avatar sx={{ width: 34, height: 34, bgcolor: '#d97706', fontSize: '0.8rem', fontWeight: 'bold' }}>
                              {adm.name?.charAt(0) || 'A'}
                            </Avatar>
                            <div>
                              <p className="text-xs font-bold text-white leading-tight">{adm.name}</p>
                              <p className="text-[11px] text-slate-400 font-mono">{adm.email}</p>
                            </div>
                          </div>
                        </TableCell>

                        {/* Granular Permissions Badges */}
                        <TableCell sx={{ borderColor: '#1e293b', py: 2 }}>
                          <div className="flex flex-wrap gap-1 max-w-xs">
                            <Chip
                              label="🏆 Contests"
                              size="small"
                              sx={{
                                height: 18,
                                fontSize: '0.62rem',
                                fontWeight: 700,
                                backgroundColor: p.canManageContests ? 'rgba(16, 185, 129, 0.15)' : 'rgba(51, 65, 85, 0.4)',
                                color: p.canManageContests ? '#34d399' : '#64748b',
                                border: `1px solid ${p.canManageContests ? 'rgba(16, 185, 129, 0.3)' : 'rgba(51, 65, 85, 0.5)'}`,
                              }}
                            />
                            <Chip
                              label="➕ Create"
                              size="small"
                              sx={{
                                height: 18,
                                fontSize: '0.62rem',
                                fontWeight: 700,
                                backgroundColor: p.canCreateContests ? 'rgba(16, 185, 129, 0.15)' : 'rgba(51, 65, 85, 0.4)',
                                color: p.canCreateContests ? '#34d399' : '#64748b',
                                border: `1px solid ${p.canCreateContests ? 'rgba(16, 185, 129, 0.3)' : 'rgba(51, 65, 85, 0.5)'}`,
                              }}
                            />
                            <Chip
                              label="👥 Students"
                              size="small"
                              sx={{
                                height: 18,
                                fontSize: '0.62rem',
                                fontWeight: 700,
                                backgroundColor: p.canViewStudents ? 'rgba(16, 185, 129, 0.15)' : 'rgba(51, 65, 85, 0.4)',
                                color: p.canViewStudents ? '#34d399' : '#64748b',
                                border: `1px solid ${p.canViewStudents ? 'rgba(16, 185, 129, 0.3)' : 'rgba(51, 65, 85, 0.5)'}`,
                              }}
                            />
                            <Chip
                              label="💳 Wallets"
                              size="small"
                              sx={{
                                height: 18,
                                fontSize: '0.62rem',
                                fontWeight: 700,
                                backgroundColor: p.canManageWallets ? 'rgba(16, 185, 129, 0.15)' : 'rgba(51, 65, 85, 0.4)',
                                color: p.canManageWallets ? '#34d399' : '#64748b',
                                border: `1px solid ${p.canManageWallets ? 'rgba(16, 185, 129, 0.3)' : 'rgba(51, 65, 85, 0.5)'}`,
                              }}
                            />
                            <Chip
                              label="📊 Financials"
                              size="small"
                              sx={{
                                height: 18,
                                fontSize: '0.62rem',
                                fontWeight: 700,
                                backgroundColor: p.canViewTransactions ? 'rgba(16, 185, 129, 0.15)' : 'rgba(51, 65, 85, 0.4)',
                                color: p.canViewTransactions ? '#34d399' : '#64748b',
                                border: `1px solid ${p.canViewTransactions ? 'rgba(16, 185, 129, 0.3)' : 'rgba(51, 65, 85, 0.5)'}`,
                              }}
                            />
                            <Chip
                              label="👑 Crown Winner"
                              size="small"
                              sx={{
                                height: 18,
                                fontSize: '0.62rem',
                                fontWeight: 700,
                                backgroundColor: p.canDeclareWinners ? 'rgba(245, 158, 11, 0.2)' : 'rgba(51, 65, 85, 0.4)',
                                color: p.canDeclareWinners ? '#fbbf24' : '#64748b',
                                border: `1px solid ${p.canDeclareWinners ? 'rgba(245, 158, 11, 0.4)' : 'rgba(51, 65, 85, 0.5)'}`,
                              }}
                            />
                          </div>
                        </TableCell>

                        {/* Delegated Contests Count */}
                        <TableCell sx={{ borderColor: '#1e293b' }}>
                          <Tooltip
                            title={
                              adm.assignedContests && adm.assignedContests.length > 0
                                ? adm.assignedContests.map((c) => c.title).join(', ')
                                : 'No contests delegated yet'
                            }
                          >
                            <Chip
                              icon={<EmojiEventsIcon sx={{ fontSize: 13 }} />}
                              label={`${assignedCount} Assigned`}
                              size="small"
                              sx={{
                                height: 22,
                                fontSize: '0.68rem',
                                fontWeight: 700,
                                backgroundColor: assignedCount > 0 ? 'rgba(245, 158, 11, 0.15)' : 'rgba(51, 65, 85, 0.3)',
                                color: assignedCount > 0 ? '#fbbf24' : '#64748b',
                                border: `1px solid ${assignedCount > 0 ? 'rgba(245, 158, 11, 0.35)' : 'rgba(51, 65, 85, 0.4)'}`,
                              }}
                            />
                          </Tooltip>
                        </TableCell>

                        {/* Status */}
                        <TableCell sx={{ borderColor: '#1e293b' }}>
                          <Chip
                            label={isActive ? 'ACTIVE' : 'SUSPENDED'}
                            size="small"
                            color={isActive ? 'success' : 'error'}
                            sx={{ height: 20, fontSize: '0.65rem', fontWeight: 700 }}
                          />
                        </TableCell>

                        {/* Action: Edit Permissions & Access Button */}
                        <TableCell align="right" sx={{ borderColor: '#1e293b' }}>
                          <div className="flex items-center justify-end space-x-2">
                            <Button
                              variant="outlined"
                              size="small"
                              startIcon={<ShieldIcon sx={{ fontSize: 14 }} />}
                              onClick={() => handleOpenEditDialog(adm)}
                              sx={{
                                borderColor: '#d97706',
                                color: '#fbbf24',
                                fontSize: '0.72rem',
                                fontWeight: 700,
                                textTransform: 'none',
                                py: 0.5,
                                px: 1.5,
                                '&:hover': {
                                  backgroundColor: 'rgba(245, 158, 11, 0.1)',
                                  borderColor: '#f59e0b',
                                },
                              }}
                            >
                              Edit Access 🛡️
                            </Button>

                            <Switch
                              size="small"
                              checked={isActive}
                              onChange={() => onToggleStatus && onToggleStatus(adm.id)}
                              color="error"
                            />
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          ) : (
            <div className="p-8 rounded-xl bg-slate-950/60 border border-slate-800 text-center space-y-3">
              <SupervisorAccountIcon sx={{ fontSize: 36, color: '#64748b' }} />
              <p className="text-sm font-semibold text-slate-300">No Host Administrators registered yet</p>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Click <strong>"+ Register New Admin"</strong> above to provision an administrator account.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Super Admin Permissions & Contest Delegation Dialog */}
      <Dialog
        open={editPermissionsModalOpen}
        onClose={savingPermissions ? undefined : () => setEditPermissionsModalOpen(false)}
        maxWidth="md"
        fullWidth
        slotProps={{
          paper: {
            sx: {
              backgroundColor: '#0f172a',
              border: '1px solid rgba(245, 158, 11, 0.4)',
              borderRadius: '20px',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.7)',
              p: 1,
            },
          },
        }}
      >
        <DialogTitle sx={{ p: 2.5, pb: 1.5 }}>
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center flex-shrink-0">
              <ShieldIcon sx={{ color: '#fbbf24', fontSize: 22 }} />
            </div>
            <div>
              <Typography variant="h6" className="font-extrabold text-white text-base sm:text-lg">
                Manage Privileges & Contest Access: {selectedAdminForEdit?.name}
              </Typography>
              <Typography variant="caption" className="text-amber-400 font-medium font-mono">
                {selectedAdminForEdit?.email} • Zero Default Trust Policy Active
              </Typography>
            </div>
          </div>
        </DialogTitle>

        <DialogContent sx={{ p: 2.5, pt: 1 }} className="space-y-5">
          {/* Section 1: Module Capabilities */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-indigo-300 uppercase tracking-wider flex items-center gap-1.5">
              <ShieldIcon sx={{ fontSize: 16, color: '#818cf8' }} />
              1. Granted Module Privileges
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 bg-slate-950 p-3.5 rounded-xl border border-slate-800">
              <FormControlLabel
                control={
                  <Checkbox
                    checked={permissionsState.canManageContests}
                    onChange={() => handleTogglePermission('canManageContests')}
                    size="small"
                    sx={{ color: '#64748b', '&.Mui-checked': { color: '#10b981' } }}
                  />
                }
                label={
                  <div>
                    <p className="text-xs font-bold text-white">🏆 Manage Assigned Contests</p>
                    <p className="text-[10px] text-slate-400">View, edit, and grade submissions for delegated tournaments</p>
                  </div>
                }
              />

              <FormControlLabel
                control={
                  <Checkbox
                    checked={permissionsState.canCreateContests}
                    onChange={() => handleTogglePermission('canCreateContests')}
                    size="small"
                    sx={{ color: '#64748b', '&.Mui-checked': { color: '#10b981' } }}
                  />
                }
                label={
                  <div>
                    <p className="text-xs font-bold text-white">➕ Create New Contests</p>
                    <p className="text-[10px] text-slate-400">Draft, configure, and publish new competitions</p>
                  </div>
                }
              />

              <FormControlLabel
                control={
                  <Checkbox
                    checked={permissionsState.canViewStudents}
                    onChange={() => handleTogglePermission('canViewStudents')}
                    size="small"
                    sx={{ color: '#64748b', '&.Mui-checked': { color: '#10b981' } }}
                  />
                }
                label={
                  <div>
                    <p className="text-xs font-bold text-white">👥 Access Student Directory</p>
                    <p className="text-[10px] text-slate-400">View student accounts and profile information</p>
                  </div>
                }
              />

              <FormControlLabel
                control={
                  <Checkbox
                    checked={permissionsState.canManageWallets}
                    onChange={() => handleTogglePermission('canManageWallets')}
                    size="small"
                    sx={{ color: '#64748b', '&.Mui-checked': { color: '#10b981' } }}
                  />
                }
                label={
                  <div>
                    <p className="text-xs font-bold text-white">💳 Adjust Student Balances</p>
                    <p className="text-[10px] text-slate-400">Credit or debit student wallet balances</p>
                  </div>
                }
              />

              <FormControlLabel
                control={
                  <Checkbox
                    checked={permissionsState.canViewTransactions}
                    onChange={() => handleTogglePermission('canViewTransactions')}
                    size="small"
                    sx={{ color: '#64748b', '&.Mui-checked': { color: '#10b981' } }}
                  />
                }
                label={
                  <div>
                    <p className="text-xs font-bold text-white">📊 View Financial Logs</p>
                    <p className="text-[10px] text-slate-400">Inspect revenue and transactions for assigned contests</p>
                  </div>
                }
              />

              <FormControlLabel
                control={
                  <Checkbox
                    checked={permissionsState.canDeclareWinners}
                    onChange={() => handleTogglePermission('canDeclareWinners')}
                    size="small"
                    sx={{ color: '#64748b', '&.Mui-checked': { color: '#10b981' } }}
                  />
                }
                label={
                  <div>
                    <p className="text-xs font-bold text-white">👑 Declare Tournament Winners</p>
                    <p className="text-[10px] text-slate-400">Crown 1st place champions and trigger ₹ prize payouts</p>
                  </div>
                }
              />
            </div>
          </div>

          <Divider sx={{ borderColor: '#1e293b' }} />

          {/* Section 2: Delegated Contests Multi-Select */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
                <EmojiEventsIcon sx={{ fontSize: 16, color: '#f59e0b' }} />
                2. Delegated Competitions & Arenas ({selectedContestIds.length} Selected)
              </label>

              <span className="text-[11px] text-slate-400">
                Check tournaments this admin is authorized to govern
              </span>
            </div>

            {loadingContests ? (
              <div className="p-6 text-center">
                <CircularProgress size={20} color="warning" />
              </div>
            ) : allContests.length > 0 ? (
              <div className="max-h-60 overflow-y-auto space-y-1.5 bg-slate-950 p-3 rounded-xl border border-slate-800">
                {allContests.map((c) => {
                  const isChecked = selectedContestIds.includes(c.id || c._id);
                  return (
                    <div
                      key={c.id || c._id}
                      onClick={() => handleToggleContestSelection(c.id || c._id)}
                      className={`flex items-center justify-between p-2.5 rounded-lg border transition-colors cursor-pointer ${
                        isChecked
                          ? 'bg-amber-950/20 border-amber-500/40 text-white'
                          : 'bg-slate-900/40 border-slate-800 text-slate-300 hover:bg-slate-900'
                      }`}
                    >
                      <div className="flex items-center space-x-2.5">
                        <Checkbox
                          checked={isChecked}
                          size="small"
                          sx={{ color: '#64748b', '&.Mui-checked': { color: '#f59e0b' }, p: 0 }}
                        />
                        <div>
                          <p className="text-xs font-bold">{c.title}</p>
                          <p className="text-[10px] text-slate-400">
                            Format: {c.taskType} • Entry: ₹{c.entryFee} • Prize: ₹{c.prizePool}
                          </p>
                        </div>
                      </div>

                      <Chip
                        label={c.status}
                        size="small"
                        color={c.status === 'PUBLISHED' ? 'success' : 'default'}
                        sx={{ height: 18, fontSize: '0.62rem', fontWeight: 700 }}
                      />
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-center text-xs text-slate-400">
                No competitions created in the platform yet.
              </div>
            )}
          </div>
        </DialogContent>

        <DialogActions sx={{ p: 2.5, pt: 1, gap: 1 }}>
          <Button
            onClick={() => setEditPermissionsModalOpen(false)}
            variant="outlined"
            disabled={savingPermissions}
            sx={{ borderColor: '#334155', color: '#94a3b8', fontSize: '0.8rem', textTransform: 'none' }}
          >
            Cancel
          </Button>

          <Button
            onClick={handleSavePermissions}
            variant="contained"
            color="warning"
            disabled={savingPermissions}
            sx={{
              fontSize: '0.8rem',
              fontWeight: 700,
              textTransform: 'none',
              px: 3,
              backgroundColor: '#d97706',
              '&:hover': { backgroundColor: '#b45309' },
            }}
          >
            {savingPermissions ? <CircularProgress size={18} color="inherit" /> : 'Save Access & Permissions'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default SuperAdminAdminsTable;
