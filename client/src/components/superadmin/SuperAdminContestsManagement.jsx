import React, { useState, useEffect, useCallback, useRef } from 'react';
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
  IconButton,
  TextField,
  InputAdornment,
  CircularProgress,
  LinearProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Tooltip,
} from '@mui/material';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import AddCircleIcon from '@mui/icons-material/AddCircle';
import QuizIcon from '@mui/icons-material/Quiz';
import CodeIcon from '@mui/icons-material/Code';
import WebIcon from '@mui/icons-material/Web';
import SearchIcon from '@mui/icons-material/Search';
import RefreshIcon from '@mui/icons-material/Refresh';
import DeleteIcon from '@mui/icons-material/Delete';
import PublishIcon from '@mui/icons-material/Publish';
import EditIcon from '@mui/icons-material/Edit';
import GroupsIcon from '@mui/icons-material/Groups';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import { CreateContestModal, ContestSubmissionsManagementModal } from '../contests';
import { contestAPI } from '../../services/api';
import { useSnackbar } from '../../context/SnackbarContext';

const SuperAdminContestsManagement = ({ onContestsUpdated }) => {
  const { showSuccess, showError } = useSnackbar();
  const navigate = useNavigate();

  const [contests, setContests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterFormat, setFilterFormat] = useState('ALL');
  const [createModalOpen, setCreateModalOpen] = useState(false);

  // Selected contest for delete confirmation
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Selected contest for Submissions & Registrations Management Modal
  const [submissionsModalContestId, setSubmissionsModalContestId] = useState(null);

  const onContestsUpdatedRef = useRef(onContestsUpdated);
  useEffect(() => {
    onContestsUpdatedRef.current = onContestsUpdated;
  }, [onContestsUpdated]);

  const loadContests = useCallback(async (format) => {
    const params = {};
    if (format !== 'ALL') {
      if (['QUIZ', 'CODING', 'TEMPLATE'].includes(format)) {
        params.taskType = format;
      } else {
        params.status = format;
      }
    }

    const res = await contestAPI.getContests(params);
    if (res.data && res.data.success) {
      const list = res.data.contests || [];
      setContests(list);
      if (onContestsUpdatedRef.current) {
        onContestsUpdatedRef.current(list);
      }
    }
  }, []);

  // Fetch all contests from MongoDB
  const fetchContests = useCallback(async () => {
    try {
      setLoading(true);
      await loadContests(filterFormat);
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to retrieve contests');
    } finally {
      setLoading(false);
    }
  }, [filterFormat, loadContests, showError]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await loadContests(filterFormat);
      } catch (err) {
        if (!cancelled) {
          showError(err.response?.data?.message || 'Failed to retrieve contests');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [filterFormat, loadContests, showError]);

  // Publish / Toggle status
  const handlePublish = async (contestId) => {
    try {
      const res = await contestAPI.publishContest(contestId);
      if (res.data && res.data.success) {
        showSuccess(res.data.message);
        fetchContests();
      }
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to release contest');
    }
  };

  // Delete contest
  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      const res = await contestAPI.deleteContest(deleteTarget.id);
      if (res.data && res.data.success) {
        showSuccess(res.data.message);
        setContests((prev) => prev.filter((c) => c.id !== deleteTarget.id));
        setDeleteTarget(null);
        if (onContestsUpdated) {
          onContestsUpdated(contests.filter((c) => c.id !== deleteTarget.id));
        }
      }
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to delete contest');
    } finally {
      setDeleting(false);
    }
  };

  // Client-side search filter
  const displayedContests = contests.filter((c) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      c.title?.toLowerCase().includes(q) ||
      c.description?.toLowerCase().includes(q) ||
      c.taskType?.toLowerCase().includes(q)
    );
  });

  // Aggregated stats
  const totalContests = contests.length;
  const publishedCount = contests.filter((c) => c.status === 'PUBLISHED').length;
  const totalPrizePool = contests.reduce((sum, c) => sum + (c.prizePool || 0), 0);
  const totalEntries = contests.reduce((sum, c) => sum + (c.currentEntries || 0), 0);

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

  const getTaskBadge = (type) => {
    switch (type) {
      case 'CODING':
        return { label: 'Coding Challenge', color: '#818cf8', bg: 'rgba(99, 102, 241, 0.15)', border: 'rgba(99, 102, 241, 0.3)' };
      case 'QUIZ':
        return { label: 'Timed Quiz / MCQ', color: '#34d399', bg: 'rgba(16, 185, 129, 0.15)', border: 'rgba(16, 185, 129, 0.3)' };
      default:
        return { label: 'Template Challenge', color: '#c084fc', bg: 'rgba(192, 132, 252, 0.15)', border: 'rgba(192, 132, 252, 0.3)' };
    }
  };

  return (
    <div className="space-y-5">
      {/* 1. TOP METRICS STRIP */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <Card className="bg-[#090d16] border border-slate-800 rounded-xl p-3.5 space-y-1">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
            <span>Total Contests</span>
            <EmojiEventsIcon sx={{ fontSize: 16, color: '#f59e0b' }} />
          </div>
          <p className="text-xl sm:text-2xl font-extrabold text-white font-mono">{totalContests}</p>
        </Card>

        <Card className="bg-[#090d16] border border-slate-800 rounded-xl p-3.5 space-y-1">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
            <span>Active / Released</span>
            <PublishIcon sx={{ fontSize: 16, color: '#10b981' }} />
          </div>
          <p className="text-xl sm:text-2xl font-extrabold text-emerald-400 font-mono">{publishedCount}</p>
        </Card>

        <Card className="bg-[#090d16] border border-slate-800 rounded-xl p-3.5 space-y-1">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
            <span>Committed Prizes</span>
            <AccountBalanceWalletIcon sx={{ fontSize: 16, color: '#38bdf8' }} />
          </div>
          <p className="text-xl sm:text-2xl font-extrabold text-sky-400 font-mono">
            ₹{totalPrizePool.toLocaleString('en-IN')}
          </p>
        </Card>

        <Card className="bg-[#090d16] border border-slate-800 rounded-xl p-3.5 space-y-1">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
            <span>Student Entries</span>
            <GroupsIcon sx={{ fontSize: 16, color: '#818cf8' }} />
          </div>
          <p className="text-xl sm:text-2xl font-extrabold text-indigo-400 font-mono">{totalEntries}</p>
        </Card>
      </div>

      {/* 2. MAIN CONTESTS GOVERNANCE CARD */}
      <Card className="bg-[#090d16] border border-slate-800 rounded-2xl shadow-xl">
        <CardContent className="p-5 sm:p-6 space-y-5">
          {/* Header + Search & Creation Trigger */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="text-base sm:text-lg font-extrabold text-white flex items-center gap-2">
                <EmojiEventsIcon className="text-amber-400" />
                Competitions & Task Governance
              </h3>
              <p className="text-xs text-slate-400">
                Click <strong>"Submissions & Registrations"</strong> to inspect student entries, or <strong>"Manage"</strong> to edit contest questions and settings.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="contained"
                color="primary"
                startIcon={<AddCircleIcon />}
                onClick={() => setCreateModalOpen(true)}
                sx={{
                  py: 0.9,
                  px: 2.5,
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  textTransform: 'none',
                  boxShadow: '0 4px 14px rgba(99, 102, 241, 0.4)',
                }}
              >
                + Create New Contest
              </Button>

              {/* Refresh */}
              <IconButton
                size="small"
                onClick={fetchContests}
                sx={{
                  color: '#94a3b8',
                  backgroundColor: '#0f172a',
                  border: '1px solid #1e293b',
                  p: 0.75,
                  '&:hover': { color: '#ffffff', backgroundColor: '#1e293b' },
                }}
              >
                <RefreshIcon sx={{ fontSize: 18 }} />
              </IconButton>
            </div>
          </div>

          {/* Search & Filter Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <TextField
              size="small"
              placeholder="Search contest title or format..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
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
                    width: { xs: '100%', sm: 260 },
                  },
                },
              }}
            />

            {/* Filter Pills */}
            <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs self-start sm:self-auto overflow-x-auto">
              {[
                { id: 'ALL', label: 'All Formats' },
                { id: 'QUIZ', label: 'Quizzes' },
                { id: 'CODING', label: 'Coding' },
                { id: 'TEMPLATE', label: 'Templates' },
                { id: 'PUBLISHED', label: 'Released' },
                { id: 'DRAFT', label: 'Drafts' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setFilterFormat(tab.id)}
                  className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition-colors cursor-pointer border-0 ${
                    filterFormat === tab.id
                      ? 'bg-indigo-600 text-white'
                      : 'bg-transparent text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* 3. TABLE / LOADING / EMPTY STATE */}
          {loading ? (
            <div className="p-12 flex flex-col items-center justify-center space-y-3">
              <CircularProgress size={30} sx={{ color: '#6366f1' }} />
              <p className="text-xs text-slate-400">Loading contests...</p>
            </div>
          ) : displayedContests.length > 0 ? (
            <TableContainer className="rounded-xl border border-slate-800/80 overflow-x-auto">
              <Table size="small">
                <TableHead sx={{ backgroundColor: '#020617' }}>
                  <TableRow>
                    <TableCell sx={{ color: '#94a3b8', fontSize: '0.75rem', fontWeight: 700, borderColor: '#1e293b' }}>
                      CONTEST / FORMAT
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
                      STATUS
                    </TableCell>
                    <TableCell align="right" sx={{ color: '#94a3b8', fontSize: '0.75rem', fontWeight: 700, borderColor: '#1e293b' }}>
                      ACTIONS
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {displayedContests.map((c) => {
                    const badge = getTaskBadge(c.taskType);
                    const isMinReached = (c.currentEntries || 0) >= (c.minEntries || 1);
                    const progressPct = Math.min(
                      100,
                      Math.round(((c.currentEntries || 0) / (c.minEntries || 1)) * 100)
                    );

                    return (
                      <TableRow
                        key={c.id}
                        hover
                        sx={{
                          borderColor: '#1e293b',
                        }}
                      >
                        {/* Contest Info */}
                        <TableCell sx={{ borderColor: '#1e293b', py: 2 }}>
                          <div className="space-y-1">
                            <div className="flex items-center space-x-2">
                              <span
                                className="flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold"
                                style={{
                                  backgroundColor: badge.bg,
                                  color: badge.color,
                                  border: `1px solid ${badge.border}`,
                                }}
                              >
                                {getTaskIcon(c.taskType)}
                                {badge.label}
                              </span>
                              <span className="text-[11px] text-slate-400">
                                {c.durationMinutes || 60}m
                              </span>
                            </div>
                            <p
                              onClick={() => navigate(`/super-admin/contests/${c.id || c._id}`)}
                              className="text-xs font-bold text-white leading-tight hover:text-indigo-400 transition-colors cursor-pointer"
                            >
                              {c.title}
                            </p>
                            <p className="text-[11px] text-slate-400 line-clamp-1">{c.description}</p>
                          </div>
                        </TableCell>

                        {/* Entry Fee */}
                        <TableCell sx={{ borderColor: '#1e293b' }}>
                          <span className="text-xs font-bold text-slate-200 font-mono">
                            {c.entryFee === 0 ? 'FREE' : `₹${c.entryFee}`}
                          </span>
                        </TableCell>

                        {/* Prize Pool */}
                        <TableCell sx={{ borderColor: '#1e293b' }}>
                          <span className="text-xs font-bold text-emerald-400 font-mono flex items-center gap-1">
                            <EmojiEventsIcon sx={{ fontSize: 14 }} />
                            ₹{c.prizePool}
                          </span>
                        </TableCell>

                        {/* Minimum Entries Progress */}
                        <TableCell sx={{ borderColor: '#1e293b', minWidth: 160 }}>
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

                        {/* Status */}
                        <TableCell sx={{ borderColor: '#1e293b' }}>
                          <Chip
                            label={c.status}
                            size="small"
                            color={
                              c.status === 'PUBLISHED'
                                ? 'success'
                                : c.status === 'DRAFT'
                                ? 'default'
                                : 'primary'
                            }
                            sx={{ height: 20, fontSize: '0.65rem', fontWeight: 700 }}
                          />
                        </TableCell>

                        {/* Actions */}
                        <TableCell align="right" sx={{ borderColor: '#1e293b' }}>
                          <div className="flex items-center justify-end space-x-1.5">
                            {/* SUBMISSIONS & REGISTRATIONS BUTTON */}
                            <Button
                              size="small"
                              variant="contained"
                              color="secondary"
                              startIcon={<GroupsIcon sx={{ fontSize: 14 }} />}
                              onClick={() => navigate(`/super-admin/contests/${c.id || c._id}/submissions`)}
                              sx={{
                                fontSize: '0.72rem',
                                fontWeight: 700,
                                textTransform: 'none',
                                py: 0.35,
                                px: 1.5,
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

                            {/* Manage / Edit Questions Button */}
                            <Button
                              size="small"
                              variant="outlined"
                              color="primary"
                              startIcon={<EditIcon sx={{ fontSize: 13 }} />}
                              onClick={() => navigate(`/super-admin/contests/${c.id || c._id}`)}
                              sx={{
                                fontSize: '0.7rem',
                                fontWeight: 700,
                                textTransform: 'none',
                                py: 0.3,
                                px: 1.25,
                                borderRadius: '8px',
                                borderColor: '#334155',
                                color: '#cbd5e1',
                                '&:hover': { borderColor: '#818cf8', color: '#ffffff' },
                              }}
                            >
                              Edit / Publish
                            </Button>

                            {/* Publish / Draft Toggle */}
                            <Tooltip title={c.status === 'PUBLISHED' ? 'Revert to Draft' : 'Publish Contest'}>
                              <IconButton
                                size="small"
                                onClick={() => handlePublish(c.id || c._id)}
                                sx={{
                                  color: c.status === 'PUBLISHED' ? '#10b981' : '#64748b',
                                  '&:hover': { bgcolor: 'rgba(16, 185, 129, 0.1)' },
                                }}
                              >
                                <PublishIcon sx={{ fontSize: 16 }} />
                              </IconButton>
                            </Tooltip>

                            {/* Delete */}
                            <Tooltip title="Delete Contest">
                              <IconButton
                                size="small"
                                onClick={() => setDeleteTarget(c)}
                                sx={{ color: '#ef4444', '&:hover': { bgcolor: 'rgba(239, 68, 68, 0.1)' } }}
                              >
                                <DeleteIcon sx={{ fontSize: 16 }} />
                              </IconButton>
                            </Tooltip>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          ) : (
            <div className="p-10 rounded-xl bg-slate-950/60 border border-slate-800 text-center space-y-3">
              <EmojiEventsIcon sx={{ fontSize: 38, color: '#64748b' }} />
              <p className="text-sm font-semibold text-slate-300">No competitions found</p>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Click <strong>"+ Create New Contest"</strong> above to launch a new Quiz, Coding, or Template task.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 4. SUBMISSIONS & REGISTRATIONS MANAGEMENT MODAL */}
      {submissionsModalContestId && (
        <ContestSubmissionsManagementModal
          open={Boolean(submissionsModalContestId)}
          onClose={() => setSubmissionsModalContestId(null)}
          contestId={submissionsModalContestId}
        />
      )}

      {/* 5. CREATE CONTEST MODAL */}
      <CreateContestModal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        onContestCreated={() => {
          fetchContests();
        }}
      />

      {/* 6. DELETE CONFIRMATION DIALOG */}
      <Dialog
        open={Boolean(deleteTarget)}
        onClose={deleting ? undefined : () => setDeleteTarget(null)}
        maxWidth="xs"
        fullWidth
        slotProps={{
          paper: {
            sx: {
              backgroundColor: '#0f172a',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              borderRadius: '20px',
              p: 1,
            },
          },
        }}
      >
        <DialogTitle sx={{ p: 2.5, pb: 1, color: '#f87171', fontWeight: 800 }}>
          Delete Competition
        </DialogTitle>
        <DialogContent sx={{ p: 2.5, pt: 1 }} className="text-xs text-slate-300 space-y-2">
          <p>
            Are you sure you want to permanently delete <strong>"{deleteTarget?.title}"</strong>?
          </p>
          <p className="text-[11px] text-slate-400">
            This action cannot be undone. Any registered student records will be removed.
          </p>
        </DialogContent>
        <DialogActions sx={{ p: 2.5, pt: 1, gap: 1 }}>
          <Button
            onClick={() => setDeleteTarget(null)}
            variant="outlined"
            disabled={deleting}
            sx={{ borderColor: '#334155', color: '#94a3b8', fontSize: '0.8rem', textTransform: 'none' }}
          >
            Cancel
          </Button>
          <Button
            onClick={handleDeleteConfirm}
            variant="contained"
            color="error"
            disabled={deleting}
            sx={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'none', px: 2.5 }}
          >
            {deleting ? <CircularProgress size={16} color="inherit" /> : 'Delete Contest'}
          </Button>
        </DialogActions>
      </Dialog>
    </div>
  );
};

export default SuperAdminContestsManagement;
