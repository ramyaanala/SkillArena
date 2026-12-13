import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Card,
  CardContent,
  Button,
  IconButton,
  Typography,
  Chip,
  CircularProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Avatar,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Radio,
  RadioGroup,
  FormControlLabel,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import GroupsIcon from '@mui/icons-material/Groups';
import AssignmentTurnedInIcon from '@mui/icons-material/AssignmentTurnedIn';
import HourglassEmptyIcon from '@mui/icons-material/HourglassEmpty';
import MonetizationOnIcon from '@mui/icons-material/MonetizationOn';
import VisibilityIcon from '@mui/icons-material/Visibility';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import LaunchIcon from '@mui/icons-material/Launch';
import RefreshIcon from '@mui/icons-material/Refresh';
import TimerIcon from '@mui/icons-material/Timer';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import CloseIcon from '@mui/icons-material/Close';
import QuizIcon from '@mui/icons-material/Quiz';
import CodeIcon from '@mui/icons-material/Code';
import WebIcon from '@mui/icons-material/Web';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import CurrencyRupeeIcon from '@mui/icons-material/CurrencyRupee';
import ReplayIcon from '@mui/icons-material/Replay';
import { SuperAdminLayout } from '../components/superadmin';
import { AdminLayout } from '../components/admin';
import { ContestTopRankersPodium } from '../components/student';
import { contestAPI, paymentAPI } from '../services/api';
import { useSnackbar } from '../context/SnackbarContext';
import { useAuth } from '../context/AuthContext';

// Helper to format seconds into "Xm Ys" (e.g. 4m 32s)
const formatDuration = (totalSeconds) => {
  if (totalSeconds === undefined || totalSeconds === null || isNaN(totalSeconds)) return '--';
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  if (mins === 0) return `${secs}s`;
  return `${mins}m ${secs.toString().padStart(2, '0')}s`;
};

const SuperAdminContestSubmissionsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showSuccess, showError, showInfo } = useSnackbar();
  const { isSuperAdmin } = useAuth();

  const handleBack = () => {
    if (isSuperAdmin) {
      navigate('/super-admin/contests');
    } else {
      navigate('/dashboard');
    }
  };

  const [contest, setContest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedParticipantForInspect, setSelectedParticipantForInspect] = useState(null);

  // Winner declaration dialog state
  const [winnerDialogOpen, setWinnerDialogOpen] = useState(false);
  const [selectedWinnerCandidate, setSelectedWinnerCandidate] = useState(null);
  const [declaringWinner, setDeclaringWinner] = useState(false);
  const [winnerPayoutMode, setWinnerPayoutMode] = useState('ORIGINAL_SOURCE'); // 'ORIGINAL_SOURCE' | 'CUSTOM_UPI' | 'CUSTOM_BANK'
  const [customWinnerUpi, setCustomWinnerUpi] = useState('');
  const [customWinnerAccount, setCustomWinnerAccount] = useState('');
  const [customWinnerIfsc, setCustomWinnerIfsc] = useState('');

  // Direct Refund dialog states
  const [refundDialogOpen, setRefundDialogOpen] = useState(false);
  const [selectedParticipantForRefund, setSelectedParticipantForRefund] = useState(null);
  const [refunding, setRefunding] = useState(false);

  const [refundAllDialogOpen, setRefundAllDialogOpen] = useState(false);
  const [refundingAll, setRefundingAll] = useState(false);

  const fetchDetails = useCallback(async () => {
    try {
      setLoading(true);
      const res = await contestAPI.getContestById(id);
      if (res.data && res.data.success) {
        setContest(res.data.contest);
      }
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to load submissions and registrations');
    } finally {
      setLoading(false);
    }
  }, [id, showError]);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await contestAPI.getContestById(id);
        if (!cancelled && res.data && res.data.success) {
          setContest(res.data.contest);
        }
      } catch (err) {
        if (!cancelled) {
          showError(err.response?.data?.message || 'Failed to load submissions and registrations');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, showError]);

  const participants = contest?.participants || [];
  const totalRegistered = participants.length;
  const totalSubmitted = participants.filter((p) => p.status === 'SUBMITTED' || p.status === 'GRADED').length;
  const pendingAttempts = totalRegistered - totalSubmitted;
  const totalFeesCollected = totalRegistered * (contest?.entryFee || 0);

  // Top candidate for winner recommendation (Rank 1 on leaderboard)
  const topCandidate = participants.find((p) => p.status === 'SUBMITTED' || p.status === 'GRADED');
  const isSettled = contest?.status === 'SETTLED' && contest?.winner;

  // Declare Winner Handler
  const handleConfirmDeclareWinner = async () => {
    const target = selectedWinnerCandidate || topCandidate;
    if (!target) return;

    if (winnerPayoutMode === 'CUSTOM_UPI' && !customWinnerUpi.trim()) {
      showError('Please enter the custom UPI ID for prize transfer.');
      return;
    }

    if (winnerPayoutMode === 'CUSTOM_BANK' && (!customWinnerAccount.trim() || !customWinnerIfsc.trim())) {
      showError('Please enter the Bank Account number and IFSC code.');
      return;
    }

    try {
      setDeclaringWinner(true);
      const winnerId = target.user?._id || target.user?.id || target.user;
      const res = await contestAPI.declareWinner(id, {
        winnerId,
        upiId: winnerPayoutMode === 'CUSTOM_UPI' ? customWinnerUpi.trim() : undefined,
        bankAccountNumber: winnerPayoutMode === 'CUSTOM_BANK' ? customWinnerAccount.trim() : undefined,
        ifscCode: winnerPayoutMode === 'CUSTOM_BANK' ? customWinnerIfsc.trim() : undefined,
      });

      if (res.data && res.data.success) {
        showSuccess(res.data.message);
        setWinnerDialogOpen(false);
        setSelectedWinnerCandidate(null);
        setCustomWinnerUpi('');
        setCustomWinnerAccount('');
        setCustomWinnerIfsc('');
        fetchDetails();
      }
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to declare contest winner');
    } finally {
      setDeclaringWinner(false);
    }
  };

  // Direct Individual Refund Handler (Razorpay / Wallet)
  const handleConfirmRefundParticipant = async () => {
    if (!selectedParticipantForRefund) return;
    try {
      setRefunding(true);
      const userId =
        selectedParticipantForRefund.user?._id ||
        selectedParticipantForRefund.user?.id ||
        selectedParticipantForRefund.user;
      const res = await paymentAPI.refundEnrollment({ contestId: id, userId });
      if (res.data && res.data.success) {
        showSuccess(res.data.message);
        setRefundDialogOpen(false);
        setSelectedParticipantForRefund(null);
        fetchDetails();
      }
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to execute direct refund');
    } finally {
      setRefunding(false);
    }
  };

  // Direct Batch Refund Handler (Razorpay / Wallet)
  const handleConfirmRefundAll = async () => {
    try {
      setRefundingAll(true);
      const res = await paymentAPI.refundContest(id);
      if (res.data && res.data.success) {
        showSuccess(res.data.message);
        setRefundAllDialogOpen(false);
        fetchDetails();
      }
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to execute batch contest refunds');
    } finally {
      setRefundingAll(false);
    }
  };

  const getRankBadge = (rank) => {
    switch (rank) {
      case 1:
        return (
          <span className="px-2 py-0.5 rounded-full text-[11px] font-extrabold bg-amber-500/20 text-amber-300 border border-amber-500/40 flex items-center gap-1 w-max">
            🥇 #1 (Leader)
          </span>
        );
      case 2:
        return (
          <span className="px-2 py-0.5 rounded-full text-[11px] font-extrabold bg-slate-400/20 text-slate-200 border border-slate-400/40 flex items-center gap-1 w-max">
            🥈 #2
          </span>
        );
      case 3:
        return (
          <span className="px-2 py-0.5 rounded-full text-[11px] font-extrabold bg-amber-700/20 text-amber-500 border border-amber-700/40 flex items-center gap-1 w-max">
            🥉 #3
          </span>
        );
      default:
        return rank ? (
          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold text-slate-400 font-mono">
            #{rank}
          </span>
        ) : (
          <span className="text-[10px] text-slate-500 italic">--</span>
        );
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

  const pageContent = (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Top Header Card */}
      <div className="p-5 sm:p-6 rounded-2xl bg-[#090d16] border border-slate-800 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <IconButton
              onClick={handleBack}
              sx={{
                color: '#94a3b8',
                backgroundColor: '#020617',
                border: '1px solid #1e293b',
                p: 1,
                '&:hover': { color: '#ffffff', backgroundColor: '#1e293b' },
              }}
            >
              <ArrowBackIcon sx={{ fontSize: 18 }} />
            </IconButton>

            <div>
              <div className="flex items-center space-x-2">
                <span
                  className="text-[11px] font-bold text-indigo-400 uppercase tracking-wider cursor-pointer hover:underline"
                  onClick={handleBack}
                >
                  Contests
                </span>
                <span className="text-slate-600">/</span>
                <span className="text-[11px] text-slate-400 font-mono">
                  Registrations & Submissions Management
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-white">
                {contest?.title || 'Contest Submissions'}
              </h2>
            </div>
          </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-2">
              {/* CROWN WINNER / SETTLED STATUS BUTTON */}
              {isSettled ? (
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 text-xs font-extrabold font-mono shadow-lg">
                  <EmojiEventsIcon sx={{ fontSize: 16, color: '#34d399' }} />
                  <span>Winner Declared: {contest.winner?.name || 'Champion'} (₹{contest.prizePool} Settled)</span>
                </div>
              ) : totalSubmitted > 0 ? (
                <Button
                  variant="contained"
                  color="warning"
                  startIcon={<EmojiEventsIcon sx={{ fontSize: 16 }} />}
                  onClick={() => {
                    setSelectedWinnerCandidate(topCandidate);
                    setWinnerDialogOpen(true);
                  }}
                  sx={{
                    fontSize: '0.8rem',
                    fontWeight: 800,
                    textTransform: 'none',
                    px: 2.5,
                    py: 0.8,
                    borderRadius: '10px',
                    backgroundColor: '#d97706',
                    '&:hover': { backgroundColor: '#b45309' },
                    boxShadow: '0 4px 14px rgba(217, 119, 6, 0.4)',
                  }}
                >
                  👑 Crown Winner & Settle Prize (₹{contest?.prizePool || 0})
                </Button>
              ) : null}

              {/* BATCH DIRECT REFUND ACTION BUTTON */}
              {totalRegistered > 0 && contest?.status !== 'REFUNDED' && (
                <Button
                  variant="outlined"
                  color="error"
                  startIcon={<ReplayIcon sx={{ fontSize: 15 }} />}
                  onClick={() => setRefundAllDialogOpen(true)}
                  sx={{
                    borderColor: '#ef4444',
                    color: '#f87171',
                    fontSize: '0.8rem',
                    textTransform: 'none',
                    fontWeight: 700,
                    '&:hover': { borderColor: '#dc2626', backgroundColor: 'rgba(239, 68, 68, 0.1)' },
                  }}
                >
                  💸 Refund All (Direct Razorpay / Wallet)
                </Button>
              )}

              <Button
                variant="outlined"
                startIcon={<RefreshIcon />}
                onClick={fetchDetails}
                sx={{
                  borderColor: '#334155',
                  color: '#cbd5e1',
                  fontSize: '0.8rem',
                  textTransform: 'none',
                }}
              >
                Refresh Data
              </Button>

              <Button
                variant="contained"
                color="primary"
                onClick={() => navigate(`/super-admin/contests/${id}`)}
                sx={{
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  textTransform: 'none',
                }}
              >
                Edit Contest ⚙️
              </Button>
            </div>
          </div>

          {/* Quick Info Bar */}
          {contest && (
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-3 pt-2 border-t border-slate-800 text-xs">
              <div>
                <span className="text-slate-500 block">Task Format</span>
                <span className="font-bold text-indigo-400 flex items-center gap-1 mt-0.5">
                  {getTaskIcon(contest.taskType)}
                  {contest.taskType}
                </span>
              </div>

              <div>
                <span className="text-slate-500 block">Status</span>
                <Chip
                  label={contest.status}
                  size="small"
                  color={
                    contest.status === 'SETTLED'
                      ? 'success'
                      : contest.status === 'REFUNDED'
                      ? 'error'
                      : contest.status === 'PUBLISHED'
                      ? 'primary'
                      : 'default'
                  }
                  sx={{ height: 20, fontSize: '0.65rem', fontWeight: 700, mt: 0.5 }}
                />
              </div>

              <div>
                <span className="text-slate-500 block">Entry Fee</span>
                <span className="font-bold text-white font-mono mt-0.5 block">
                  {contest.entryFee === 0 ? 'FREE' : `₹${contest.entryFee}`}
                </span>
              </div>

              <div>
                <span className="text-slate-500 block">Prize Pool</span>
                <span className="font-bold text-emerald-400 font-mono mt-0.5 block flex items-center gap-1">
                  <EmojiEventsIcon sx={{ fontSize: 13 }} />
                  ₹{contest.prizePool}
                </span>
              </div>

              <div>
                <span className="text-slate-500 block">Duration Allowed</span>
                <span className="font-bold text-amber-400 font-mono mt-0.5 block flex items-center gap-1">
                  <TimerIcon sx={{ fontSize: 13 }} />
                  {contest.durationMinutes || 60} Mins
                </span>
              </div>

              <div>
                <span className="text-slate-500 block">Crowned Winner</span>
                <span className="font-bold text-white font-mono mt-0.5 block truncate">
                  {contest.winner ? `🏆 ${contest.winner.name}` : '--'}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* 4-Metric Summary Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
          <Card className="bg-[#090d16] border border-slate-800 rounded-2xl p-4 space-y-1 shadow-lg">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
              <span>Total Registered</span>
              <GroupsIcon sx={{ fontSize: 18, color: '#818cf8' }} />
            </div>
            <p className="text-2xl font-extrabold text-white font-mono">{totalRegistered}</p>
            <span className="text-[10px] text-indigo-400 block">Enrolled student competitors</span>
          </Card>

          <Card className="bg-[#090d16] border border-slate-800 rounded-2xl p-4 space-y-1 shadow-lg">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
              <span>Submissions Received</span>
              <AssignmentTurnedInIcon sx={{ fontSize: 18, color: '#34d399' }} />
            </div>
            <p className="text-2xl font-extrabold text-emerald-400 font-mono">{totalSubmitted}</p>
            <span className="text-[10px] text-emerald-400/80 block">Completed and ranked</span>
          </Card>

          <Card className="bg-[#090d16] border border-slate-800 rounded-2xl p-4 space-y-1 shadow-lg">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
              <span>Pending Attempts</span>
              <HourglassEmptyIcon sx={{ fontSize: 18, color: '#f59e0b' }} />
            </div>
            <p className="text-2xl font-extrabold text-amber-400 font-mono">{pendingAttempts}</p>
            <span className="text-[10px] text-slate-500 block">Enrolled, not yet submitted</span>
          </Card>

          <Card className="bg-[#090d16] border border-slate-800 rounded-2xl p-4 space-y-1 shadow-lg">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
              <span>Total Fees Collected</span>
              <MonetizationOnIcon sx={{ fontSize: 18, color: '#38bdf8' }} />
            </div>
            <p className="text-2xl font-extrabold text-sky-400 font-mono">₹{totalFeesCollected}</p>
            <span className="text-[10px] text-sky-400/80 block">Direct revenue generated</span>
          </Card>
        </div>

        {/* 🏆 TOP 3 LEADERBOARD PODIUM */}
        {totalSubmitted > 0 && (
          <ContestTopRankersPodium
            top3={participants.filter((p) => p.status === 'SUBMITTED' || p.status === 'GRADED').slice(0, 3)}
            myRank={null}
            prizePool={contest?.prizePool || 0}
            title="🏆 Top 3 Performers (Ranked by Score & Fastest Time)"
          />
        )}

        {/* FULL LEADERBOARD TABLE (TOP PERFORMER TO LAST) */}
        <Card className="bg-[#090d16] border border-slate-800 rounded-2xl shadow-xl">
          <CardContent className="p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <EmojiEventsIcon className="text-amber-400" />
                  Full Competition Leaderboard & Submission Logs
                </h3>
                <p className="text-xs text-slate-400">
                  Ordered from <strong>Top Performer (#1) down to the last student</strong> based on Points Earned and Shortest Time Taken.
                </p>
              </div>
            </div>

            {loading ? (
              <div className="p-16 flex flex-col items-center justify-center space-y-3">
                <CircularProgress size={36} sx={{ color: '#6366f1' }} />
                <p className="text-sm text-slate-400">Loading student submission details...</p>
              </div>
            ) : participants.length > 0 ? (
              <TableContainer className="rounded-2xl border border-slate-800/80 overflow-x-auto bg-slate-950/60">
                <Table size="small">
                  <TableHead sx={{ backgroundColor: '#020617' }}>
                    <TableRow>
                      <TableCell sx={{ color: '#94a3b8', fontSize: '0.75rem', fontWeight: 700, borderColor: '#1e293b', width: 90 }}>
                        RANK
                      </TableCell>
                      <TableCell sx={{ color: '#94a3b8', fontSize: '0.75rem', fontWeight: 700, borderColor: '#1e293b' }}>
                        STUDENT NAME & EMAIL
                      </TableCell>
                      <TableCell sx={{ color: '#94a3b8', fontSize: '0.75rem', fontWeight: 700, borderColor: '#1e293b' }}>
                        SCORE
                      </TableCell>
                      <TableCell sx={{ color: '#94a3b8', fontSize: '0.75rem', fontWeight: 700, borderColor: '#1e293b' }}>
                        TIME TAKEN
                      </TableCell>
                      <TableCell sx={{ color: '#94a3b8', fontSize: '0.75rem', fontWeight: 700, borderColor: '#1e293b' }}>
                        STARTED AT
                      </TableCell>
                      <TableCell sx={{ color: '#94a3b8', fontSize: '0.75rem', fontWeight: 700, borderColor: '#1e293b' }}>
                        SUBMITTED AT
                      </TableCell>
                      <TableCell sx={{ color: '#94a3b8', fontSize: '0.75rem', fontWeight: 700, borderColor: '#1e293b' }}>
                        ENROLLED ON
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
                    {participants.map((p, pIndex) => {
                      const isWinner =
                        p.isWinner ||
                        (contest.winner &&
                          (p.user?._id || p.user?.id || p.user).toString() ===
                            (contest.winner._id || contest.winner.id || contest.winner).toString());
                      const isRefunded = p.status === 'REFUNDED';

                      return (
                        <TableRow
                          key={pIndex}
                          sx={{
                            borderColor: '#1e293b',
                            backgroundColor: isWinner ? 'rgba(245, 158, 11, 0.08)' : isRefunded ? 'rgba(239, 68, 68, 0.05)' : 'transparent',
                            '&:hover': {
                              backgroundColor: isWinner
                                ? 'rgba(245, 158, 11, 0.15)'
                                : isRefunded
                                ? 'rgba(239, 68, 68, 0.1)'
                                : 'rgba(30, 41, 59, 0.4)',
                            },
                          }}
                        >
                          {/* RANK */}
                          <TableCell sx={{ borderColor: '#1e293b' }}>
                            {getRankBadge(p.rank)}
                          </TableCell>

                          {/* STUDENT NAME & EMAIL */}
                          <TableCell sx={{ borderColor: '#1e293b', py: 1.5 }}>
                            <div className="flex items-center space-x-2.5">
                              <Avatar
                                src={p.user?.avatar}
                                sx={{
                                  width: 32,
                                  height: 32,
                                  bgcolor: p.rank === 1 ? '#b45309' : p.rank === 2 ? '#475569' : p.rank === 3 ? '#78350f' : '#6366f1',
                                  fontSize: '0.75rem',
                                  fontWeight: 'bold',
                                }}
                              >
                                {p.user?.name?.charAt(0) || 'S'}
                              </Avatar>
                              <div>
                                <div className="flex items-center gap-1.5">
                                  <p className="text-xs font-bold text-white">{p.user?.name || 'Student'}</p>
                                  {isWinner && (
                                    <span className="text-[10px] font-extrabold uppercase bg-amber-400 text-slate-950 px-1.5 py-0.2 rounded font-mono flex items-center gap-0.5 shadow-sm">
                                      👑 Winner
                                    </span>
                                  )}
                                  {isRefunded && (
                                    <span className="text-[10px] font-extrabold uppercase bg-red-950 border border-red-500/40 text-red-400 px-1.5 py-0.2 rounded font-mono">
                                      Refunded
                                    </span>
                                  )}
                                </div>
                                <p className="text-[10px] text-slate-400 font-mono">{p.user?.email || 'N/A'}</p>
                              </div>
                            </div>
                          </TableCell>

                          {/* SCORE */}
                          <TableCell sx={{ borderColor: '#1e293b' }}>
                            <span className="text-xs font-extrabold font-mono text-emerald-400">
                              {p.score !== null ? `${p.score} pts` : '--'}
                            </span>
                          </TableCell>

                          {/* TIME TAKEN IN MINUTES AND SECONDS */}
                          <TableCell sx={{ borderColor: '#1e293b' }}>
                            {p.status === 'SUBMITTED' || p.status === 'GRADED' ? (
                              <span className="flex items-center gap-1 text-xs font-extrabold text-amber-400 font-mono">
                                <TimerIcon sx={{ fontSize: 13 }} />
                                {formatDuration(p.timeTakenSeconds)}
                              </span>
                            ) : p.status === 'IN_PROGRESS' ? (
                              <span className="text-[11px] text-amber-400 font-semibold">Active in Arena</span>
                            ) : (
                              <span className="text-[11px] text-slate-500">Pending</span>
                            )}
                          </TableCell>

                          {/* STARTED AT */}
                          <TableCell sx={{ borderColor: '#1e293b', fontSize: '0.75rem', color: '#94a3b8' }}>
                            {p.startedAt ? (
                              <span className="flex items-center gap-1 font-mono text-indigo-300">
                                <PlayArrowIcon sx={{ fontSize: 13 }} />
                                {new Date(p.startedAt).toLocaleTimeString()}
                              </span>
                            ) : (
                              <span className="text-[11px] text-slate-500 italic">Not started yet</span>
                            )}
                          </TableCell>

                          {/* SUBMITTED AT */}
                          <TableCell sx={{ borderColor: '#1e293b', fontSize: '0.75rem', color: '#94a3b8' }}>
                            {p.submittedAt ? (
                              <span className="font-mono text-slate-200">
                                {new Date(p.submittedAt).toLocaleTimeString()}
                              </span>
                            ) : (
                              <span className="text-[11px] text-slate-500 italic">--</span>
                            )}
                          </TableCell>

                          {/* ENROLLED ON */}
                          <TableCell sx={{ borderColor: '#1e293b', fontSize: '0.75rem', color: '#cbd5e1' }}>
                            {p.registeredAt ? new Date(p.registeredAt).toLocaleDateString() : 'N/A'}
                          </TableCell>

                          {/* STATUS */}
                          <TableCell sx={{ borderColor: '#1e293b' }}>
                            <Chip
                              label={p.status || 'REGISTERED'}
                              size="small"
                              color={
                                p.status === 'SUBMITTED' || p.status === 'GRADED'
                                  ? 'success'
                                  : p.status === 'IN_PROGRESS'
                                  ? 'warning'
                                  : p.status === 'REFUNDED'
                                  ? 'error'
                                  : 'default'
                              }
                              sx={{ height: 20, fontSize: '0.65rem', fontWeight: 700 }}
                            />
                          </TableCell>

                          {/* ACTIONS */}
                          <TableCell align="right" sx={{ borderColor: '#1e293b' }}>
                            <div className="flex items-center justify-end space-x-1.5">
                              {p.status === 'SUBMITTED' || p.status === 'GRADED' ? (
                                <Button
                                  size="small"
                                  variant="contained"
                                  color="primary"
                                  startIcon={<VisibilityIcon sx={{ fontSize: 13 }} />}
                                  onClick={() => setSelectedParticipantForInspect(p)}
                                  sx={{
                                    fontSize: '0.7rem',
                                    fontWeight: 700,
                                    textTransform: 'none',
                                    py: 0.35,
                                    px: 1.25,
                                    borderRadius: '8px',
                                    boxShadow: '0 2px 8px rgba(99, 102, 241, 0.3)',
                                  }}
                                >
                                  Inspect
                                </Button>
                              ) : null}

                              {!isSettled && (p.status === 'SUBMITTED' || p.status === 'GRADED') && (
                                <Button
                                  size="small"
                                  variant="outlined"
                                  color="warning"
                                  onClick={() => {
                                    setSelectedWinnerCandidate(p);
                                    setWinnerDialogOpen(true);
                                  }}
                                  sx={{
                                    fontSize: '0.68rem',
                                    fontWeight: 800,
                                    textTransform: 'none',
                                    py: 0.3,
                                    px: 1,
                                    borderRadius: '8px',
                                    borderColor: '#d97706',
                                    color: '#fde68a',
                                    '&:hover': { backgroundColor: 'rgba(217, 119, 6, 0.2)', borderColor: '#f59e0b' },
                                  }}
                                >
                                  👑 Crown Winner
                                </Button>
                              )}

                              {/* DIRECT REFUND BUTTON */}
                              {p.status !== 'REFUNDED' && contest.entryFee > 0 && (
                                <Button
                                  size="small"
                                  variant="outlined"
                                  color="error"
                                  startIcon={<CurrencyRupeeIcon sx={{ fontSize: 12 }} />}
                                  onClick={() => {
                                    setSelectedParticipantForRefund(p);
                                    setRefundDialogOpen(true);
                                  }}
                                  sx={{
                                    fontSize: '0.68rem',
                                    fontWeight: 700,
                                    textTransform: 'none',
                                    py: 0.3,
                                    px: 1,
                                    borderRadius: '8px',
                                    borderColor: '#7f1d1d',
                                    color: '#fca5a5',
                                    '&:hover': { backgroundColor: 'rgba(239, 68, 68, 0.15)', borderColor: '#ef4444' },
                                  }}
                                >
                                  Refund ₹{contest.entryFee}
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>
            ) : (
              <div className="p-12 rounded-2xl bg-slate-950/60 border border-slate-800 text-center space-y-2">
                <GroupsIcon sx={{ fontSize: 40, color: '#64748b' }} />
                <p className="text-sm font-semibold text-slate-300">No students registered yet</p>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  When students join this competition from their portal, their enrolled date, started time, submitted time, completion duration (min, sec), and answers will appear here.
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* 👑 WINNER DECLARATION & PRIZE SETTLEMENT CONFIRMATION MODAL */}
        <Dialog
          open={winnerDialogOpen}
          onClose={declaringWinner ? undefined : () => setWinnerDialogOpen(false)}
          maxWidth="sm"
          fullWidth
          slotProps={{
            paper: {
              sx: {
                backgroundColor: '#0f172a',
                border: '1px solid rgba(245, 158, 11, 0.4)',
                borderRadius: '24px',
                p: 1,
                color: '#f8fafc',
              },
            },
          }}
        >
          <DialogTitle sx={{ p: 2.5, pb: 1, color: '#f59e0b', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 1 }}>
            <EmojiEventsIcon />
            Confirm Contest Winner & Direct Razorpay Prize Transfer
          </DialogTitle>

          <DialogContent sx={{ p: 2.5, pt: 1 }} className="space-y-4 text-xs">
            <p className="text-slate-300">
              You are about to declare the official winner for <strong>"{contest?.title}"</strong>. The winning prize pool will be <strong>transferred directly from the owner account to the student's payment method</strong>.
            </p>

            {selectedWinnerCandidate && (
              <div className="p-4 rounded-2xl bg-slate-950/90 border border-amber-500/30 space-y-3.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <Avatar
                      sx={{
                        width: 42,
                        height: 42,
                        bgcolor: '#b45309',
                        fontWeight: 'bold',
                      }}
                    >
                      {selectedWinnerCandidate.user?.name?.charAt(0) || 'W'}
                    </Avatar>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-amber-400 block">Declared 1st Place Winner</span>
                      <h4 className="text-sm font-extrabold text-white">{selectedWinnerCandidate.user?.name}</h4>
                      <span className="text-[10px] text-slate-400 font-mono">{selectedWinnerCandidate.user?.email}</span>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-[10px] uppercase font-bold text-slate-500 block">Performance</span>
                    <span className="text-xs font-mono font-bold text-emerald-400">
                      {selectedWinnerCandidate.score} pts • {formatDuration(selectedWinnerCandidate.timeTakenSeconds)}
                    </span>
                  </div>
                </div>

                {/* Direct Prize Transfer Box */}
                <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/30 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-emerald-400 block">Direct Prize Payout Amount</span>
                    <span className="text-lg font-extrabold text-emerald-300 font-mono">
                      ₹{contest?.prizePool || 0}
                    </span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400 bg-slate-900/80 px-2.5 py-1 rounded-lg border border-slate-800">
                    Debit: Owner Razorpay Account
                  </span>
                </div>

                {/* Payout Destination Selector */}
                <div className="space-y-2 pt-1 border-t border-slate-900">
                  <label className="text-slate-400 block font-bold text-[11px]">Prize Transfer Destination</label>
                  <RadioGroup
                    value={winnerPayoutMode}
                    onChange={(e) => setWinnerPayoutMode(e.target.value)}
                  >
                    <FormControlLabel
                      value="ORIGINAL_SOURCE"
                      control={<Radio size="small" sx={{ color: '#f59e0b', '&.Mui-checked': { color: '#f59e0b' } }} />}
                      label={
                        <span className="text-xs text-slate-200">
                          ⚡ <strong>Original Payment Method (Razorpay UPI / Card / Source)</strong>
                        </span>
                      }
                    />
                    <FormControlLabel
                      value="CUSTOM_UPI"
                      control={<Radio size="small" sx={{ color: '#f59e0b', '&.Mui-checked': { color: '#f59e0b' } }} />}
                      label={<span className="text-xs text-slate-200">📱 Custom UPI ID (Instant Transfer)</span>}
                    />
                    <FormControlLabel
                      value="CUSTOM_BANK"
                      control={<Radio size="small" sx={{ color: '#f59e0b', '&.Mui-checked': { color: '#f59e0b' } }} />}
                      label={<span className="text-xs text-slate-200">🏦 Direct Bank Account (IMPS/NEFT)</span>}
                    />
                  </RadioGroup>
                </div>

                {/* Custom UPI Field */}
                {winnerPayoutMode === 'CUSTOM_UPI' && (
                  <div className="pt-1">
                    <label className="text-slate-400 block font-bold mb-1 text-[11px]">Enter Winner's UPI ID</label>
                    <TextField
                      fullWidth
                      size="small"
                      value={customWinnerUpi}
                      onChange={(e) => setCustomWinnerUpi(e.target.value)}
                      placeholder="e.g. winner@okhdfcbank or 9876543210@upi"
                      InputProps={{
                        sx: { backgroundColor: '#020617', color: '#fff', borderRadius: '10px', fontSize: '0.8rem' },
                      }}
                    />
                  </div>
                )}

                {/* Custom Bank Fields */}
                {winnerPayoutMode === 'CUSTOM_BANK' && (
                  <div className="space-y-2 pt-1">
                    <div>
                      <label className="text-slate-400 block font-bold mb-1 text-[11px]">Bank Account Number</label>
                      <TextField
                        fullWidth
                        size="small"
                        value={customWinnerAccount}
                        onChange={(e) => setCustomWinnerAccount(e.target.value)}
                        placeholder="Account number"
                        InputProps={{
                          sx: { backgroundColor: '#020617', color: '#fff', borderRadius: '10px', fontSize: '0.8rem' },
                        }}
                      />
                    </div>
                    <div>
                      <label className="text-slate-400 block font-bold mb-1 text-[11px]">IFSC Code</label>
                      <TextField
                        fullWidth
                        size="small"
                        value={customWinnerIfsc}
                        onChange={(e) => setCustomWinnerIfsc(e.target.value.toUpperCase())}
                        placeholder="e.g. HDFC0001234"
                        InputProps={{
                          sx: { backgroundColor: '#020617', color: '#fff', borderRadius: '10px', fontSize: '0.8rem' },
                        }}
                      />
                    </div>
                  </div>
                )}

                <p className="text-[10px] text-slate-400 leading-relaxed pt-1">
                  💡 Clicking confirm will initiate an immediate direct payout from the merchant Razorpay account to the student's payment method and mark the contest as officially Settled.
                </p>
              </div>
            )}
          </DialogContent>

          <DialogActions sx={{ p: 2.5, pt: 1, gap: 1 }}>
            <Button
              onClick={() => setWinnerDialogOpen(false)}
              variant="outlined"
              disabled={declaringWinner}
              sx={{ borderColor: '#334155', color: '#94a3b8', fontSize: '0.8rem', textTransform: 'none' }}
            >
              Cancel
            </Button>
            <Button
              onClick={handleConfirmDeclareWinner}
              variant="contained"
              color="warning"
              disabled={declaringWinner}
              sx={{
                fontSize: '0.8rem',
                fontWeight: 800,
                textTransform: 'none',
                px: 2.5,
                backgroundColor: '#d97706',
                '&:hover': { backgroundColor: '#b45309' },
              }}
            >
              {declaringWinner ? <CircularProgress size={16} color="inherit" /> : 'Transfer Prize & Crown Winner 🏆'}
            </Button>
          </DialogActions>
        </Dialog>

        {/* 💸 INDIVIDUAL DIRECT REFUND CONFIRMATION MODAL */}
        <Dialog
          open={refundDialogOpen}
          onClose={refunding ? undefined : () => setRefundDialogOpen(false)}
          maxWidth="xs"
          fullWidth
          slotProps={{
            paper: {
              sx: {
                backgroundColor: '#0f172a',
                border: '1px solid rgba(239, 68, 68, 0.4)',
                borderRadius: '24px',
                p: 1,
                color: '#f8fafc',
              },
            },
          }}
        >
          <DialogTitle sx={{ p: 2.5, pb: 1, color: '#f87171', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 1 }}>
            <CurrencyRupeeIcon />
            Direct Refund from Owner to Student Account
          </DialogTitle>

          <DialogContent sx={{ p: 2.5, pt: 1 }} className="space-y-4 text-xs">
            <p className="text-slate-300">
              You are about to issue an immediate direct refund for this student's registration fee.
            </p>

            {selectedParticipantForRefund && (
              <div className="p-4 rounded-2xl bg-slate-950/90 border border-red-500/30 space-y-3">
                <div className="flex items-center space-x-3">
                  <Avatar sx={{ width: 36, height: 36, bgcolor: '#dc2626', fontWeight: 'bold' }}>
                    {selectedParticipantForRefund.user?.name?.charAt(0) || 'S'}
                  </Avatar>
                  <div>
                    <h4 className="text-sm font-extrabold text-white">{selectedParticipantForRefund.user?.name}</h4>
                    <span className="text-[10px] text-slate-400 font-mono">{selectedParticipantForRefund.user?.email}</span>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-red-950/30 border border-red-500/30 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Refund Amount:</span>
                    <span className="font-extrabold text-white font-mono text-sm">₹{contest?.entryFee || 0}</span>
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-400">Refund Method:</span>
                    <span className="text-amber-300 font-bold uppercase">
                      Direct Razorpay / Original Payment Source
                    </span>
                  </div>
                </div>

                <p className="text-[11px] text-slate-400 leading-relaxed">
                  💡 Funds will be returned directly from the merchant Razorpay account to the student's original payment method (UPI / Card / Netbanking) or Wallet.
                </p>
              </div>
            )}
          </DialogContent>

          <DialogActions sx={{ p: 2.5, pt: 1, gap: 1 }}>
            <Button
              onClick={() => setRefundDialogOpen(false)}
              variant="outlined"
              disabled={refunding}
              sx={{ borderColor: '#334155', color: '#94a3b8', fontSize: '0.8rem', textTransform: 'none' }}
            >
              Cancel
            </Button>
            <Button
              onClick={handleConfirmRefundParticipant}
              variant="contained"
              color="error"
              disabled={refunding}
              sx={{
                fontSize: '0.8rem',
                fontWeight: 800,
                textTransform: 'none',
                px: 2.5,
                backgroundColor: '#dc2626',
                '&:hover': { backgroundColor: '#b91c1c' },
              }}
            >
              {refunding ? <CircularProgress size={16} color="inherit" /> : 'Execute Direct Refund 💸'}
            </Button>
          </DialogActions>
        </Dialog>

        {/* 💸 BATCH CONTEST REFUND CONFIRMATION MODAL */}
        <Dialog
          open={refundAllDialogOpen}
          onClose={refundingAll ? undefined : () => setRefundAllDialogOpen(false)}
          maxWidth="xs"
          fullWidth
          slotProps={{
            paper: {
              sx: {
                backgroundColor: '#0f172a',
                border: '1px solid rgba(239, 68, 68, 0.4)',
                borderRadius: '24px',
                p: 1,
                color: '#f8fafc',
              },
            },
          }}
        >
          <DialogTitle sx={{ p: 2.5, pb: 1, color: '#f87171', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 1 }}>
            <ReplayIcon />
            Refund All Enrolled Competitors
          </DialogTitle>

          <DialogContent sx={{ p: 2.5, pt: 1 }} className="space-y-4 text-xs">
            <p className="text-slate-300">
              Are you sure you want to cancel and refund all <strong>{totalRegistered} student(s)</strong> for{' '}
              <strong>"{contest?.title}"</strong>?
            </p>

            <div className="p-4 rounded-2xl bg-slate-950/90 border border-red-500/30 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Total Enrolled:</span>
                <span className="font-extrabold text-white font-mono">{totalRegistered} Students</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Total Refund Payout:</span>
                <span className="font-extrabold text-emerald-400 font-mono text-sm">₹{totalFeesCollected}</span>
              </div>
              <p className="text-[11px] text-slate-400 pt-1 border-t border-slate-800 leading-relaxed">
                Direct Razorpay refunds will be issued automatically to all UPI/Card transactions, and wallet balances will be restored.
              </p>
            </div>
          </DialogContent>

          <DialogActions sx={{ p: 2.5, pt: 1, gap: 1 }}>
            <Button
              onClick={() => setRefundAllDialogOpen(false)}
              variant="outlined"
              disabled={refundingAll}
              sx={{ borderColor: '#334155', color: '#94a3b8', fontSize: '0.8rem', textTransform: 'none' }}
            >
              Cancel
            </Button>
            <Button
              onClick={handleConfirmRefundAll}
              variant="contained"
              color="error"
              disabled={refundingAll}
              sx={{
                fontSize: '0.8rem',
                fontWeight: 800,
                textTransform: 'none',
                px: 2.5,
                backgroundColor: '#dc2626',
                '&:hover': { backgroundColor: '#b91c1c' },
              }}
            >
              {refundingAll ? <CircularProgress size={16} color="inherit" /> : 'Confirm & Refund All 💸'}
            </Button>
          </DialogActions>
        </Dialog>

        {/* DETAILED SUBMISSION INSPECTOR MODAL */}
        {selectedParticipantForInspect && (
          <Dialog
            open={Boolean(selectedParticipantForInspect)}
            onClose={() => setSelectedParticipantForInspect(null)}
            maxWidth="md"
            fullWidth
            slotProps={{
              paper: {
                sx: {
                  backgroundColor: '#090d16',
                  border: '1px solid rgba(99, 102, 241, 0.3)',
                  borderRadius: '24px',
                  p: 1,
                  color: '#f8fafc',
                },
              },
            }}
          >
            <DialogTitle sx={{ p: 3, pb: 1.5 }}>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <Avatar sx={{ width: 36, height: 36, bgcolor: '#6366f1', fontWeight: 'bold' }}>
                    {selectedParticipantForInspect.user?.name?.charAt(0) || 'S'}
                  </Avatar>
                  <div>
                    <Typography variant="h6" className="font-extrabold text-white text-base">
                      {selectedParticipantForInspect.user?.name || 'Student'}'s Submission
                    </Typography>
                    <Typography variant="caption" className="text-slate-400 font-mono">
                      {selectedParticipantForInspect.user?.email}
                    </Typography>
                  </div>
                </div>
                <IconButton onClick={() => setSelectedParticipantForInspect(null)} sx={{ color: '#94a3b8' }}>
                  <CloseIcon />
                </IconButton>
              </div>
            </DialogTitle>

            <DialogContent sx={{ p: 3, pt: 1 }} className="space-y-4 max-h-[70vh] overflow-y-auto">
              {/* Score & Time Header Strip */}
              <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Enrolled On</span>
                  <span className="font-bold text-slate-300 font-mono mt-0.5 block">
                    {selectedParticipantForInspect.registeredAt
                      ? new Date(selectedParticipantForInspect.registeredAt).toLocaleString()
                      : 'N/A'}
                  </span>
                </div>

                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Started At</span>
                  <span className="font-bold text-indigo-300 font-mono flex items-center gap-1 mt-0.5">
                    <PlayArrowIcon sx={{ fontSize: 14 }} />
                    {selectedParticipantForInspect.startedAt
                      ? new Date(selectedParticipantForInspect.startedAt).toLocaleTimeString()
                      : selectedParticipantForInspect.registeredAt
                      ? new Date(selectedParticipantForInspect.registeredAt).toLocaleTimeString()
                      : 'N/A'}
                  </span>
                </div>

                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Submitted At</span>
                  <span className="font-bold text-slate-200 font-mono mt-0.5 block">
                    {selectedParticipantForInspect.submittedAt
                      ? new Date(selectedParticipantForInspect.submittedAt).toLocaleTimeString()
                      : 'N/A'}
                  </span>
                </div>

                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Time Taken</span>
                  <span className="text-sm font-extrabold text-amber-400 font-mono flex items-center gap-1 mt-0.5">
                    <TimerIcon sx={{ fontSize: 15 }} />
                    {formatDuration(selectedParticipantForInspect.timeTakenSeconds)}
                  </span>
                </div>

                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Score Earned</span>
                  <span className="text-base font-extrabold text-emerald-400 font-mono mt-0.5 block">
                    {selectedParticipantForInspect.score !== null ? `${selectedParticipantForInspect.score} pts` : '--'}
                  </span>
                </div>
              </div>

              {/* QUIZ SUBMISSION BREAKDOWN */}
              {contest?.taskType === 'QUIZ' && (
                <div className="space-y-4">
                  <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                    Question-by-Question Answers
                  </h4>

                  {(contest.quizData || []).map((q, qIdx) => {
                    const studentAnswerIdx = selectedParticipantForInspect.submissionData?.answers?.[qIdx];
                    const isCorrect =
                      studentAnswerIdx !== undefined && Number(studentAnswerIdx) === Number(q.correctOptionIndex);

                    return (
                      <div
                        key={qIdx}
                        className={`p-4 rounded-2xl border space-y-3 ${
                          isCorrect
                            ? 'bg-emerald-950/20 border-emerald-500/30'
                            : 'bg-red-950/20 border-red-500/30'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-white">
                            Question #{qIdx + 1}: {q.questionText}
                          </span>
                          <Chip
                            label={isCorrect ? `+${q.points || 10} pts (Correct)` : '0 pts (Incorrect)'}
                            size="small"
                            color={isCorrect ? 'success' : 'error'}
                            sx={{ height: 20, fontSize: '0.65rem', fontWeight: 800 }}
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                          {(q.options || []).map((opt, optIdx) => {
                            const isStudentPick = studentAnswerIdx === optIdx;
                            const isRightAnswer = q.correctOptionIndex === optIdx;

                            return (
                              <div
                                key={optIdx}
                                className={`p-2.5 rounded-xl border text-xs ${
                                  isRightAnswer
                                    ? 'bg-emerald-900/40 border-emerald-500/60 text-emerald-200 font-bold'
                                    : isStudentPick
                                    ? 'bg-red-900/40 border-red-500/60 text-red-200 font-bold'
                                    : 'bg-slate-900/40 border-slate-800 text-slate-400'
                                }`}
                              >
                                <span className="font-mono mr-1.5">{optIdx + 1}.</span> {opt}
                                {isStudentPick && (
                                  <span className="ml-2 text-[10px] uppercase font-bold text-amber-300">
                                    (Student Choice)
                                  </span>
                                )}
                                {isRightAnswer && (
                                  <span className="ml-2 text-[10px] uppercase font-bold text-emerald-300">
                                    ✓ (Correct Answer)
                                  </span>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* CODING SUBMISSION BREAKDOWN */}
              {contest?.taskType === 'CODING' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                      Submitted Solution Code ({selectedParticipantForInspect.submissionData?.language || 'JavaScript'})
                    </h4>
                    <Button
                      size="small"
                      startIcon={<ContentCopyIcon sx={{ fontSize: 13 }} />}
                      onClick={() => {
                        navigator.clipboard.writeText(selectedParticipantForInspect.submissionData?.solutionCode || '');
                        showInfo('Code copied to clipboard!');
                      }}
                      sx={{ fontSize: '0.7rem', textTransform: 'none', color: '#818cf8' }}
                    >
                      Copy Code
                    </Button>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 overflow-x-auto">
                    <pre className="text-xs font-mono text-emerald-300 whitespace-pre-wrap">
                      {selectedParticipantForInspect.submissionData?.solutionCode || '// No code submitted'}
                    </pre>
                  </div>

                  {selectedParticipantForInspect.submissionData?.notes && (
                    <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300">
                      <strong className="text-slate-400 block uppercase text-[10px]">Student Notes</strong>
                      <p className="mt-1">{selectedParticipantForInspect.submissionData.notes}</p>
                    </div>
                  )}
                </div>
              )}

              {/* TEMPLATE SUBMISSION BREAKDOWN */}
              {contest?.taskType === 'TEMPLATE' && (
                <div className="space-y-4">
                  <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                    Submitted Deliverables & Links
                  </h4>

                  <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3 text-xs">
                    {selectedParticipantForInspect.submissionData?.repoUrl && (
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">GitHub Repository:</span>
                        <a
                          href={selectedParticipantForInspect.submissionData.repoUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-indigo-400 hover:text-indigo-300 font-mono font-bold flex items-center gap-1"
                        >
                          {selectedParticipantForInspect.submissionData.repoUrl}
                          <LaunchIcon sx={{ fontSize: 14 }} />
                        </a>
                      </div>
                    )}

                    {selectedParticipantForInspect.submissionData?.liveUrl && (
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">Live Preview:</span>
                        <a
                          href={selectedParticipantForInspect.submissionData.liveUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-emerald-400 hover:text-emerald-300 font-mono font-bold flex items-center gap-1"
                        >
                          {selectedParticipantForInspect.submissionData.liveUrl}
                          <LaunchIcon sx={{ fontSize: 14 }} />
                        </a>
                      </div>
                    )}

                    {selectedParticipantForInspect.submissionData?.notes && (
                      <div className="pt-2 border-t border-slate-800">
                        <span className="text-slate-400 block text-[10px] uppercase font-bold">Notes / Description</span>
                        <p className="text-slate-300 mt-1">{selectedParticipantForInspect.submissionData.notes}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </DialogContent>

            <DialogActions sx={{ p: 2.5, pt: 1 }}>
              <Button
                onClick={() => setSelectedParticipantForInspect(null)}
                variant="contained"
                sx={{ textTransform: 'none', px: 3, fontSize: '0.8rem' }}
              >
                Close
              </Button>
            </DialogActions>
          </Dialog>
        )}
      </div>
  );

  if (isSuperAdmin) {
    return (
      <SuperAdminLayout
        activeTab="contests"
        onSelectTab={(tab) => {
          if (tab === 'dashboard') navigate('/super-admin');
          else if (tab === 'contests') navigate('/super-admin/contests');
          else if (tab === 'admins') navigate('/super-admin/admins');
          else if (tab === 'customers') navigate('/super-admin/customers');
          else if (tab === 'transactions') navigate('/super-admin/transactions');
        }}
      >
        {pageContent}
      </SuperAdminLayout>
    );
  }

  return (
    <AdminLayout
      activeTab="contests"
      onSelectTab={() => {
        navigate('/dashboard');
      }}
    >
      {pageContent}
    </AdminLayout>
  );
};

export default SuperAdminContestSubmissionsPage;
