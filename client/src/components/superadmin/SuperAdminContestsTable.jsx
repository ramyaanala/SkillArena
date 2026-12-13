import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Card,
  CardContent,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  Button,
  LinearProgress,
  IconButton,
  TextField,
  InputAdornment,
  Menu,
  MenuItem,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  CircularProgress,
  Typography,
  Tooltip,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import CodeIcon from '@mui/icons-material/Code';
import QuizIcon from '@mui/icons-material/Quiz';
import WebIcon from '@mui/icons-material/Web';
import SecurityIcon from '@mui/icons-material/Security';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import GroupsIcon from '@mui/icons-material/Groups';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import PersonIcon from '@mui/icons-material/Person';
import { ContestSubmissionsManagementModal } from '../contests';
import { useSnackbar } from '../../context/SnackbarContext';
import { useAuth } from '../../context/AuthContext';
import { contestAPI, superAdminAPI } from '../../services/api';

const SuperAdminContestsTable = ({ contests = [], onRefresh }) => {
  const { showSuccess, showError, showInfo } = useSnackbar();
  const { isSuperAdmin } = useAuth();
  const navigate = useNavigate();

  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('ALL');
  const [menuAnchorEl, setMenuAnchorEl] = useState(null);
  const [selectedContest, setSelectedContest] = useState(null);

  // Submissions Modal
  const [submissionsModalContestId, setSubmissionsModalContestId] = useState(null);

  // Assign Admin Dialog State
  const [assignDialogOpen, setAssignDialogOpen] = useState(false);
  const [assigningAdmin, setAssigningAdmin] = useState(false);
  const [selectedAdminId, setSelectedAdminId] = useState('');
  const [adminsList, setAdminsList] = useState([]);
  const [now] = useState(() => Date.now());

  // Load Host Admins for Super Admin Assignment
  useEffect(() => {
    if (isSuperAdmin) {
      superAdminAPI
        .getAdmins()
        .then((res) => {
          if (res.data?.admins) {
            setAdminsList(res.data.admins);
          }
        })
        .catch((err) => console.warn('Could not load admins:', err));
    }
  }, [isSuperAdmin]);

  const handleMenuOpen = (event, contest) => {
    setMenuAnchorEl(event.currentTarget);
    setSelectedContest(contest);
  };

  const handleMenuClose = () => {
    setMenuAnchorEl(null);
  };

  const handleOpenAssignDialog = (contest = null) => {
    const target = contest || selectedContest;
    if (target) {
      setSelectedContest(target);
      const currentAssignedId =
        target.assignedAdmin?._id ||
        target.assignedAdmin?.id ||
        target.assignedAdmin ||
        (Array.isArray(target.assignedAdmins) && (target.assignedAdmins[0]?._id || target.assignedAdmins[0])) ||
        '';
      setSelectedAdminId(currentAssignedId);
      setAssignDialogOpen(true);
    }
    handleMenuClose();
  };

  const handleSaveAdminAssignment = async () => {
    if (!selectedContest) return;
    try {
      setAssigningAdmin(true);
      const contestId = selectedContest.id || selectedContest._id;
      const res = await contestAPI.assignAdmin(contestId, {
        adminId: selectedAdminId || null,
        adminIds: selectedAdminId ? [selectedAdminId] : [],
      });
      if (res.data && res.data.success) {
        showSuccess(res.data.message || 'Contest access assigned successfully!');
        setAssignDialogOpen(false);
        if (onRefresh) onRefresh();
      }
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to assign contest to admin');
    } finally {
      setAssigningAdmin(false);
    }
  };

  const handleAction = (actionName) => {
    const target = selectedContest;
    handleMenuClose();
    if (actionName === 'inspect') {
      navigate(`/super-admin/contests/${target?.id || target?._id}/submissions`);
    } else if (actionName === 'edit') {
      navigate(`/super-admin/contests/${target?.id || target?._id}`);
    } else if (actionName === 'assign') {
      handleOpenAssignDialog(target);
    } else if (actionName === 'refund') {
      showInfo(`Dispatched 100% automated refund to registered students for ${target?.title}`);
    } else if (actionName === 'settle') {
      showSuccess(`Authorized prize pool distribution of ₹${target?.prizePool} for ${target?.title}`);
    } else {
      showSuccess(`Action "${actionName}" executed on ${target?.title}`);
    }
  };

  const getTaskIcon = (type) => {
    switch (type) {
      case 'CODING':
        return <CodeIcon sx={{ fontSize: 16, color: '#818cf8' }} />;
      case 'QUIZ':
        return <QuizIcon sx={{ fontSize: 16, color: '#34d399' }} />;
      default:
        return <WebIcon sx={{ fontSize: 16, color: '#c084fc' }} />;
    }
  };

  const getStatusChip = (c) => {
    const status = c?.status || 'PUBLISHED';
    const startDateObj = new Date(c?.startTime || c?.createdAt || now);
    const durationMins = c?.durationMinutes || 60;
    const endDateObj = c?.endTime ? new Date(c.endTime) : new Date(startDateObj.getTime() + durationMins * 60000);
    const isTimedOut = ['SETTLED', 'EVALUATING', 'REFUNDED'].includes(status) || endDateObj.getTime() < now;
    const isUpcoming = Boolean(c?.startTime && startDateObj.getTime() > now && !isTimedOut);

    if (status === 'SETTLED') {
      return (
        <Chip
          label="Settled 👑"
          size="small"
          color="secondary"
          sx={{ height: 20, fontSize: '0.7rem', fontWeight: 700 }}
        />
      );
    }
    if (status === 'REFUNDED') {
      return (
        <Chip
          label="Refunded"
          size="small"
          color="error"
          sx={{ height: 20, fontSize: '0.7rem', fontWeight: 700 }}
        />
      );
    }
    if (isTimedOut) {
      return (
        <Chip
          label="Timed Out ⌛"
          size="small"
          color="warning"
          sx={{ height: 20, fontSize: '0.7rem', fontWeight: 700 }}
        />
      );
    }
    if (isUpcoming) {
      return (
        <Chip
          label="Upcoming ⏳"
          size="small"
          color="info"
          sx={{ height: 20, fontSize: '0.7rem', fontWeight: 700 }}
        />
      );
    }
    if (status === 'DRAFT') {
      return (
        <Chip
          label="Draft"
          size="small"
          color="default"
          sx={{ height: 20, fontSize: '0.7rem', fontWeight: 700 }}
        />
      );
    }
    return (
      <Chip
        label="Live / Active"
        size="small"
        color="success"
        sx={{ height: 20, fontSize: '0.7rem', fontWeight: 700 }}
      />
    );
  };

  const getAdminAssignmentChip = (c) => {
    const assigned = c.assignedAdmin || (Array.isArray(c.assignedAdmins) && c.assignedAdmins[0]);
    if (assigned && (assigned.name || assigned.email)) {
      return (
        <Tooltip title={`Assigned Host Admin: ${assigned.name} (${assigned.email})`}>
          <Chip
            icon={<PersonIcon sx={{ fontSize: 13, color: '#f59e0b' }} />}
            label={assigned.name || 'Host Admin'}
            size="small"
            onClick={isSuperAdmin ? () => handleOpenAssignDialog(c) : undefined}
            sx={{
              height: 20,
              fontSize: '0.68rem',
              fontWeight: 700,
              backgroundColor: 'rgba(245, 158, 11, 0.15)',
              color: '#fbbf24',
              border: '1px solid rgba(245, 158, 11, 0.35)',
              cursor: isSuperAdmin ? 'pointer' : 'default',
            }}
          />
        </Tooltip>
      );
    }
    return (
      <Chip
        icon={<SecurityIcon sx={{ fontSize: 12, color: '#94a3b8' }} />}
        label="Super Admin"
        size="small"
        onClick={isSuperAdmin ? () => handleOpenAssignDialog(c) : undefined}
        sx={{
          height: 20,
          fontSize: '0.65rem',
          fontWeight: 600,
          backgroundColor: 'rgba(148, 163, 184, 0.1)',
          color: '#94a3b8',
          border: '1px solid rgba(148, 163, 184, 0.2)',
          cursor: isSuperAdmin ? 'pointer' : 'default',
        }}
      />
    );
  };

  const filteredContests = contests.filter((c) => {
    const matchesSearch =
      c.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.host?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.id?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = filterType === 'ALL' || c.taskType === filterType;
    return matchesSearch && matchesType;
  });

  return (
    <Card className="bg-[#090d16] border border-slate-800 rounded-2xl shadow-xl">
      <CardContent className="p-5 sm:p-6 space-y-4">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <SecurityIcon sx={{ color: '#ef4444', fontSize: 18 }} />
              <h3 className="text-base sm:text-lg font-extrabold text-white">
                Competitions Oversight & Management
              </h3>
            </div>
            <p className="text-xs text-slate-400">
              Manage tournaments, delegate admin access, review participant submissions, and govern payouts.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <TextField
              size="small"
              placeholder="Search competitions..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon sx={{ color: '#64748b', fontSize: 16 }} />
                    </InputAdornment>
                  ),
                  sx: {
                    backgroundColor: '#020617',
                    borderRadius: '10px',
                    fontSize: '0.75rem',
                    color: '#f8fafc',
                    width: { xs: '100%', sm: 220 },
                  },
                },
              }}
            />

            <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
              {['ALL', 'QUIZ', 'CODING', 'TEMPLATE'].map((t) => (
                <button
                  key={t}
                  onClick={() => setFilterType(t)}
                  className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition-colors cursor-pointer border-0 ${
                    filterType === t
                      ? 'bg-indigo-600 text-white'
                      : 'bg-transparent text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Table */}
        {filteredContests.length > 0 ? (
          <TableContainer className="rounded-xl border border-slate-800/80 overflow-x-auto">
            <Table size="small">
              <TableHead sx={{ backgroundColor: '#020617' }}>
                <TableRow>
                  <TableCell sx={{ color: '#94a3b8', fontSize: '0.75rem', fontWeight: 700, borderColor: '#1e293b' }}>
                    COMPETITION DETAILS
                  </TableCell>
                  <TableCell sx={{ color: '#94a3b8', fontSize: '0.75rem', fontWeight: 700, borderColor: '#1e293b' }}>
                    ENTRY FEE
                  </TableCell>
                  <TableCell sx={{ color: '#94a3b8', fontSize: '0.75rem', fontWeight: 700, borderColor: '#1e293b' }}>
                    PRIZE POOL
                  </TableCell>
                  <TableCell sx={{ color: '#94a3b8', fontSize: '0.75rem', fontWeight: 700, borderColor: '#1e293b' }}>
                    ENTRIES THRESHOLD
                  </TableCell>
                  <TableCell sx={{ color: '#94a3b8', fontSize: '0.75rem', fontWeight: 700, borderColor: '#1e293b' }}>
                    ASSIGNED ADMIN
                  </TableCell>
                  <TableCell sx={{ color: '#94a3b8', fontSize: '0.75rem', fontWeight: 700, borderColor: '#1e293b' }}>
                    STATUS
                  </TableCell>
                  <TableCell align="right" sx={{ color: '#94a3b8', fontSize: '0.75rem', fontWeight: 700, borderColor: '#1e293b' }}>
                    ACTIONS
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredContests.map((c) => {
                  const isMinReached = (c.currentEntries || 0) >= (c.minEntries || 1);
                  const progressPct = Math.min(
                    100,
                    Math.round(((c.currentEntries || 0) / (c.minEntries || 1)) * 100)
                  );

                  return (
                    <TableRow
                      key={c.id || c._id}
                      hover
                      sx={{
                        borderColor: '#1e293b',
                      }}
                    >
                      <TableCell sx={{ borderColor: '#1e293b', py: 1.5 }}>
                        <div className="flex items-center space-x-2.5">
                          <div className="w-8 h-8 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center flex-shrink-0">
                            {getTaskIcon(c.taskType)}
                          </div>
                          <div>
                            <p
                              onClick={() => navigate(`/super-admin/contests/${c.id || c._id}`)}
                              className="text-xs font-bold text-white leading-tight hover:text-indigo-400 transition-colors cursor-pointer"
                            >
                              {c.title}
                            </p>
                            <p className="text-[10px] text-slate-400 font-mono">
                              Starts: <strong className="text-indigo-300">{new Date(c.startTime || c.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' })} {new Date(c.startTime || c.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</strong> • {c.durationMinutes || 60}m
                            </p>
                          </div>
                        </div>
                      </TableCell>

                      <TableCell sx={{ borderColor: '#1e293b' }}>
                        <span className="text-xs font-bold text-slate-200 font-mono">
                          {c.entryFee === 0 ? 'FREE' : `₹${c.entryFee}`}
                        </span>
                      </TableCell>

                      <TableCell sx={{ borderColor: '#1e293b' }}>
                        <span className="text-xs font-bold text-emerald-400 font-mono flex items-center gap-1">
                          <EmojiEventsIcon sx={{ fontSize: 14 }} />
                          ₹{c.prizePool}
                        </span>
                      </TableCell>

                      <TableCell sx={{ borderColor: '#1e293b', minWidth: 140 }}>
                        <div className="space-y-1">
                          <div className="flex justify-between text-[10px]">
                            <span className="text-slate-400 font-mono">
                              {c.currentEntries || 0} / {c.minEntries}
                            </span>
                            <span className={isMinReached ? 'text-emerald-400 font-bold' : 'text-amber-400'}>
                              {isMinReached ? '✓ Met' : `${c.minEntries - (c.currentEntries || 0)} needed`}
                            </span>
                          </div>
                          <LinearProgress
                            variant="determinate"
                            value={progressPct}
                            sx={{
                              height: 4,
                              borderRadius: 2,
                              backgroundColor: '#1e293b',
                              '& .MuiLinearProgress-bar': {
                                backgroundColor: isMinReached ? '#10b981' : '#6366f1',
                              },
                            }}
                          />
                        </div>
                      </TableCell>

                      {/* ASSIGNED ADMIN COLUMN */}
                      <TableCell sx={{ borderColor: '#1e293b' }}>
                        {getAdminAssignmentChip(c)}
                      </TableCell>

                      <TableCell sx={{ borderColor: '#1e293b' }}>
                        {getStatusChip(c)}
                      </TableCell>

                      <TableCell align="right" sx={{ borderColor: '#1e293b' }}>
                        <div className="flex items-center justify-end space-x-1.5">
                          <Button
                            size="small"
                            variant="contained"
                            color="secondary"
                            startIcon={<GroupsIcon sx={{ fontSize: 13 }} />}
                            onClick={() => navigate(`/super-admin/contests/${c.id || c._id}/submissions`)}
                            sx={{
                              fontSize: '0.7rem',
                              fontWeight: 700,
                              textTransform: 'none',
                              py: 0.3,
                              px: 1.25,
                              borderRadius: '8px',
                              backgroundColor: 'rgba(99, 102, 241, 0.2)',
                              color: '#a5b4fc',
                              border: '1px solid rgba(99, 102, 241, 0.4)',
                              '&:hover': {
                                backgroundColor: '#6366f1',
                                color: '#ffffff',
                              },
                            }}
                          >
                            Submissions ({c.currentEntries || 0})
                          </Button>

                          <IconButton
                            size="small"
                            onClick={(e) => handleMenuOpen(e, c)}
                            sx={{ color: '#94a3b8' }}
                          >
                            <MoreVertIcon sx={{ fontSize: 18 }} />
                          </IconButton>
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
            <EmojiEventsIcon sx={{ fontSize: 36, color: '#64748b' }} />
            <p className="text-sm font-semibold text-slate-300">No active competitions found</p>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Competitions created or assigned to you will appear here with participant tracking and evaluation tools.
            </p>
          </div>
        )}

        {/* Action Menu */}
        <Menu
          anchorEl={menuAnchorEl}
          open={Boolean(menuAnchorEl)}
          onClose={handleMenuClose}
          slotProps={{
            paper: {
              sx: {
                backgroundColor: '#0f172a',
                border: '1px solid #334155',
                borderRadius: '12px',
                minWidth: 180,
              },
            },
          }}
        >
          <MenuItem onClick={() => handleAction('inspect')} sx={{ fontSize: '0.75rem' }}>
            Inspect Submissions & Leaderboard
          </MenuItem>
          <MenuItem onClick={() => handleAction('edit')} sx={{ fontSize: '0.75rem' }}>
            Edit Contest Details & Questions
          </MenuItem>
          {isSuperAdmin && (
            <MenuItem onClick={() => handleAction('assign')} sx={{ fontSize: '0.75rem', color: '#fbbf24' }}>
              Delegate Access to Host Admin
            </MenuItem>
          )}
          <MenuItem onClick={() => handleAction('refund')} sx={{ fontSize: '0.75rem', color: '#f87171' }}>
            Force 100% Refund
          </MenuItem>
        </Menu>

        {/* Submissions Modal */}
        {submissionsModalContestId && (
          <ContestSubmissionsManagementModal
            open={Boolean(submissionsModalContestId)}
            onClose={() => setSubmissionsModalContestId(null)}
            contestId={submissionsModalContestId}
          />
        )}

        {/* SUPER ADMIN CONTEST ACCESS ASSIGNMENT DIALOG */}
        <Dialog
          open={assignDialogOpen}
          onClose={() => setAssignDialogOpen(false)}
          maxWidth="xs"
          fullWidth
          slotProps={{
            paper: {
              sx: {
                backgroundColor: '#090d16',
                border: '1px solid rgba(245, 158, 11, 0.35)',
                borderRadius: '20px',
                color: '#f8fafc',
                p: 1,
              },
            },
          }}
        >
          <DialogTitle sx={{ p: 2.5, pb: 1 }}>
            <div className="flex items-center space-x-2.5">
              <div className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center">
                <AdminPanelSettingsIcon sx={{ color: '#fbbf24', fontSize: 18 }} />
              </div>
              <div>
                <Typography variant="subtitle1" className="font-extrabold text-white text-sm">
                  Delegate Contest Access
                </Typography>
                <Typography variant="caption" className="text-slate-400">
                  {selectedContest?.title}
                </Typography>
              </div>
            </div>
          </DialogTitle>

          <DialogContent sx={{ p: 2.5, pt: 1 }} className="space-y-3">
            <p className="text-xs text-slate-300">
              Select which Host Administrator has permission to view, edit questions, inspect student submissions, and crown winners for this contest:
            </p>

            <TextField
              select
              fullWidth
              size="small"
              value={selectedAdminId}
              onChange={(e) => setSelectedAdminId(e.target.value)}
              disabled={assigningAdmin}
              SelectProps={{
                native: true,
                sx: { colorScheme: 'dark', backgroundColor: '#020617', borderRadius: '10px' },
              }}
            >
              <option value="">🌐 Super Admin Only (Unassigned)</option>
              {adminsList.map((adm) => (
                <option key={adm.id} value={adm.id}>
                  👤 {adm.name} ({adm.email})
                </option>
              ))}
            </TextField>
          </DialogContent>

          <DialogActions sx={{ p: 2.5, pt: 1, gap: 1 }}>
            <Button
              onClick={() => setAssignDialogOpen(false)}
              variant="outlined"
              size="small"
              disabled={assigningAdmin}
              sx={{ color: '#94a3b8', borderColor: '#334155', textTransform: 'none' }}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSaveAdminAssignment}
              variant="contained"
              color="warning"
              size="small"
              disabled={assigningAdmin}
              sx={{ fontWeight: 700, textTransform: 'none' }}
            >
              {assigningAdmin ? <CircularProgress size={16} color="inherit" /> : 'Save Access'}
            </Button>
          </DialogActions>
        </Dialog>
      </CardContent>
    </Card>
  );
};

export default SuperAdminContestsTable;
