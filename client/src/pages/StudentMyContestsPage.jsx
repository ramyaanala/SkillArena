import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Card,
  CardContent,
  Button,
  Chip,
  CircularProgress,
  TextField,
  InputAdornment,
} from '@mui/material';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import AssignmentTurnedInIcon from '@mui/icons-material/AssignmentTurnedIn';
import HourglassEmptyIcon from '@mui/icons-material/HourglassEmpty';
import SearchIcon from '@mui/icons-material/Search';
import RefreshIcon from '@mui/icons-material/Refresh';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import QuizIcon from '@mui/icons-material/Quiz';
import CodeIcon from '@mui/icons-material/Code';
import WebIcon from '@mui/icons-material/Web';
import TimerIcon from '@mui/icons-material/Timer';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import { StudentLayout } from '../components/student';
import StudentSubmissionReviewModal from '../components/student/StudentSubmissionReviewModal';
import { contestAPI } from '../services/api';
import { useSnackbar } from '../context/SnackbarContext';

// Helper to format seconds into "Xm Ys" (e.g. 4m 32s)
const formatDuration = (totalSeconds) => {
  if (totalSeconds === undefined || totalSeconds === null || isNaN(totalSeconds)) return '--';
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  if (mins === 0) return `${secs}s`;
  return `${mins}m ${secs.toString().padStart(2, '0')}s`;
};

const StudentMyContestsPage = () => {
  const { showError } = useSnackbar();
  const navigate = useNavigate();

  const [contests, setContests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL'); // 'ALL' | 'READY' | 'COMPLETED'
  const [formatFilter, setFormatFilter] = useState('ALL'); // 'ALL' | 'QUIZ' | 'CODING' | 'TEMPLATE'

  // Modal State for Reviewing Submission Details
  const [selectedContestForReview, setSelectedContestForReview] = useState(null);
  const [now] = useState(() => Date.now());

  const fetchMyContests = useCallback(async () => {
    try {
      setLoading(true);
      const res = await contestAPI.getMyContests();
      if (res.data && res.data.success) {
        setContests(res.data.contests || []);
      }
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to retrieve your enrolled competitions');
    } finally {
      setLoading(false);
    }
  }, [showError]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await contestAPI.getMyContests();
        if (!cancelled && res.data && res.data.success) {
          setContests(res.data.contests || []);
        }
      } catch (err) {
        if (!cancelled) {
          showError(err.response?.data?.message || 'Failed to retrieve your enrolled competitions');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [showError]);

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

  // Filtered List
  const displayedContests = contests.filter((c) => {
    // 1. Status Filter
    if (statusFilter === 'READY' && c.status === 'SUBMITTED') return false;
    if (statusFilter === 'COMPLETED' && c.status !== 'SUBMITTED') return false;

    // 2. Format Filter
    if (formatFilter !== 'ALL' && c.taskType !== formatFilter) return false;

    // 3. Search Query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matches =
        c.title?.toLowerCase().includes(q) ||
        c.description?.toLowerCase().includes(q) ||
        c.taskType?.toLowerCase().includes(q);
      if (!matches) return false;
    }
    return true;
  });

  const totalEnrolled = contests.length;
  const completedList = contests.filter((c) => c.status === 'SUBMITTED');
  const completedCount = completedList.length;
  const readyCount = totalEnrolled - completedCount;
  const totalScoreEarned = completedList.reduce((sum, c) => sum + (c.score || 0), 0);

  return (
    <StudentLayout>
      <div className="space-y-6 max-w-6xl mx-auto">
        {/* 1. HEADER BANNER */}
        <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-indigo-950/60 via-slate-900 to-slate-900 border border-indigo-500/20 shadow-2xl space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-[11px] font-bold text-indigo-400 uppercase tracking-wider">
                  Personal Activity Console
                </span>
                <span className="text-slate-600">/</span>
                <span className="text-[11px] text-emerald-400 font-mono">Performance & Scores</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white mt-1">
                My Enrolled & Completed Contests 🏆
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 max-w-2xl mt-1">
                Review your registered challenges ready to be attempted, or click on completed tasks to inspect your submission answers, score, and completion time.
              </p>
            </div>

            <div className="flex items-center space-x-2">
              <TextField
                size="small"
                placeholder="Search my challenges..."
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
                      borderRadius: '12px',
                      fontSize: '0.8rem',
                      color: '#f8fafc',
                      width: { xs: 180, sm: 220 },
                    },
                  },
                }}
              />

              <Button
                onClick={fetchMyContests}
                variant="outlined"
                size="small"
                sx={{
                  borderColor: '#1e293b',
                  color: '#94a3b8',
                  borderRadius: '12px',
                  minWidth: 'auto',
                  p: 1,
                }}
              >
                <RefreshIcon sx={{ fontSize: 18 }} />
              </Button>
            </div>
          </div>

          {/* 2. FILTER PILLS BAR */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800/80">
            {/* Status Pills */}
            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: 'ALL', label: `All My Challenges (${totalEnrolled})` },
                { id: 'READY', label: `Ready to Attempt (${readyCount})`, icon: <HourglassEmptyIcon sx={{ fontSize: 14 }} /> },
                { id: 'COMPLETED', label: `Completed & Evaluated (${completedCount})`, icon: <CheckCircleIcon sx={{ fontSize: 14 }} /> },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setStatusFilter(tab.id)}
                  className={`flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl font-bold text-xs transition-all cursor-pointer border ${
                    statusFilter === tab.id
                      ? tab.id === 'COMPLETED'
                        ? 'bg-emerald-600 text-white border-emerald-500 shadow-md shadow-emerald-500/20'
                        : 'bg-indigo-600 text-white border-indigo-500 shadow-md shadow-indigo-500/20'
                      : 'bg-slate-900/80 text-slate-400 border-slate-800 hover:text-slate-200 hover:bg-slate-800'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              ))}
            </div>

            {/* Format Pills */}
            <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
              {[
                { id: 'ALL', label: 'All' },
                { id: 'QUIZ', label: 'Quizzes' },
                { id: 'CODING', label: 'Coding' },
                { id: 'TEMPLATE', label: 'Templates' },
              ].map((f) => (
                <button
                  key={f.id}
                  onClick={() => setFormatFilter(f.id)}
                  className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition-colors cursor-pointer border-0 ${
                    formatFilter === f.id
                      ? 'bg-indigo-600 text-white'
                      : 'bg-transparent text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 3. FOUR KPI METRIC CARDS */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
          <Card className="bg-[#090d16] border border-slate-800 rounded-2xl p-4 space-y-1 shadow-lg">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
              <span>Total Enrolled</span>
              <EmojiEventsIcon sx={{ fontSize: 18, color: '#818cf8' }} />
            </div>
            <p className="text-2xl font-extrabold text-white font-mono">{totalEnrolled}</p>
            <span className="text-[10px] text-indigo-400 block">Registered competitions</span>
          </Card>

          <Card className="bg-[#090d16] border border-slate-800 rounded-2xl p-4 space-y-1 shadow-lg">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
              <span>Ready to Attempt</span>
              <HourglassEmptyIcon sx={{ fontSize: 18, color: '#f59e0b' }} />
            </div>
            <p className="text-2xl font-extrabold text-amber-400 font-mono">{readyCount}</p>
            <span className="text-[10px] text-amber-400/80 block">Action needed</span>
          </Card>

          <Card className="bg-[#090d16] border border-slate-800 rounded-2xl p-4 space-y-1 shadow-lg">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
              <span>Completed Tasks</span>
              <AssignmentTurnedInIcon sx={{ fontSize: 18, color: '#34d399' }} />
            </div>
            <p className="text-2xl font-extrabold text-emerald-400 font-mono">{completedCount}</p>
            <span className="text-[10px] text-emerald-400/80 block">Submitted & graded</span>
          </Card>

          <Card className="bg-[#090d16] border border-slate-800 rounded-2xl p-4 space-y-1 shadow-lg">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
              <span>Points Earned</span>
              <CheckCircleIcon sx={{ fontSize: 18, color: '#38bdf8' }} />
            </div>
            <p className="text-2xl font-extrabold text-sky-400 font-mono">{totalScoreEarned} pts</p>
            <span className="text-[10px] text-slate-500 block">Across completed quizzes</span>
          </Card>
        </div>

        {/* 4. CONTESTS LIST GRID */}
        {loading ? (
          <div className="p-16 flex flex-col items-center justify-center space-y-3">
            <CircularProgress size={36} sx={{ color: '#6366f1' }} />
            <p className="text-sm text-slate-400">Loading your challenges...</p>
          </div>
        ) : displayedContests.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {displayedContests.map((c) => {
              const badge = getTaskBadge(c.taskType);
              const isCompleted = c.status === 'SUBMITTED';
              const isContestSettled = c.contestStatus === 'SETTLED' || c.status === 'SETTLED';
              const isConfirmedWinner =
                isContestSettled &&
                (Boolean(c.isWinner) || (c.winner && (c.winner._id === user?.id || c.winner.id === user?.id)));
              const isCurrentlyFirst = !isContestSettled && c.myRank && Number(c.myRank.rank) === 1;

              const startDateObj = new Date(c.startTime || c.createdAt);
              const durationMins = c.durationMinutes || 60;
              const endDateObj = c.endTime
                ? new Date(c.endTime)
                : new Date(startDateObj.getTime() + durationMins * 60000);

              const isTimedOut = ['SETTLED', 'EVALUATING', 'REFUNDED'].includes(c.contestStatus) || endDateObj.getTime() < now;
              const isUpcoming = Boolean(c.startTime && startDateObj.getTime() > now && !isTimedOut);

              return (
                <Card
                  key={c.id}
                  className={`rounded-2xl shadow-xl transition-all duration-200 hover:-translate-y-1 flex flex-col justify-between ${
                    isConfirmedWinner
                      ? 'bg-gradient-to-b from-amber-950/25 via-[#090d16] to-[#090d16] border border-amber-500/40 shadow-[0_4px_20px_rgba(245,158,11,0.15)]'
                      : isCurrentlyFirst
                      ? 'bg-gradient-to-b from-indigo-950/20 via-[#090d16] to-[#090d16] border border-indigo-500/30'
                      : isTimedOut
                      ? 'bg-[#090d16] border border-slate-800/60 opacity-90'
                      : 'bg-[#090d16] border border-slate-800/80 hover:border-slate-700'
                  }`}
                >
                  <CardContent className="p-5 sm:p-6 space-y-4">
                    {/* Header Badges */}
                    <div className="flex items-center justify-between">
                      <span
                        className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold"
                        style={{
                          backgroundColor: badge.bg,
                          color: badge.color,
                          border: `1px solid ${badge.border}`,
                        }}
                      >
                        {getTaskIcon(c.taskType)}
                        {badge.label}
                      </span>

                      <div className="flex items-center gap-1.5">
                        {isConfirmedWinner && c.prizePool > 0 && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-400 text-slate-950 flex items-center gap-1 shadow-sm uppercase font-mono">
                            👑 Won ₹{c.prizePool}
                          </span>
                        )}
                        {isCurrentlyFirst && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 flex items-center gap-1 uppercase font-mono">
                            ⚡ Live Leader (#1)
                          </span>
                        )}
                        <Chip
                          label={
                            isCompleted
                              ? '✓ COMPLETED'
                              : isTimedOut
                              ? '⌛ TIMED OUT / CLOSED'
                              : isUpcoming
                              ? '⏳ UPCOMING'
                              : 'READY TO ATTEMPT'
                          }
                          size="small"
                          color={isCompleted ? 'success' : isTimedOut ? 'error' : isUpcoming ? 'info' : 'warning'}
                          sx={{ height: 20, fontSize: '0.65rem', fontWeight: 800 }}
                        />
                      </div>
                    </div>

                    {/* Title & Description */}
                    <div className="space-y-1">
                      <h4 className="text-base font-bold text-white leading-snug line-clamp-2">
                        {c.title}
                      </h4>
                      <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                        {c.description}
                      </p>
                    </div>

                    {/* Results / Performance Block */}
                    {isCompleted ? (
                      <div className="p-3 rounded-xl bg-slate-950/80 border border-emerald-500/20 text-xs space-y-2.5">
                        <div className="flex items-center justify-between">
                          <div>
                            <span className="text-[10px] uppercase font-bold text-slate-400 block">Score Earned</span>
                            <span className="text-base font-extrabold text-emerald-400 font-mono">
                              {c.score !== null ? `${c.score} pts` : '--'}
                            </span>
                          </div>

                          {c.myRank && (
                            <div className="text-center">
                              <span className="text-[10px] uppercase font-bold text-slate-400 block">Your Rank</span>
                              <span
                                className={`text-xs font-extrabold font-mono px-2 py-0.5 rounded-full inline-block mt-0.5 ${
                                  Number(c.myRank.rank) === 1
                                    ? 'bg-amber-400 text-slate-950 shadow-sm'
                                    : Number(c.myRank.rank) <= 3
                                    ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
                                    : 'bg-slate-800 text-slate-300'
                                }`}
                              >
                                #{c.myRank.rank}
                              </span>
                            </div>
                          )}

                          <div className="text-right">
                            <span className="text-[10px] uppercase font-bold text-slate-400 block">Time Taken</span>
                            <span className="text-xs font-bold text-slate-300 font-mono flex items-center justify-end gap-1 mt-0.5">
                              <TimerIcon sx={{ fontSize: 13 }} />
                              {formatDuration(c.timeTakenSeconds)}
                            </span>
                          </div>
                        </div>

                        {/* CASE A: OFFICIAL WINNER PRIZE BANNER */}
                        {isConfirmedWinner && c.prizePool > 0 && (
                          <div className="p-2 rounded-lg bg-gradient-to-r from-amber-500/20 via-emerald-500/20 to-amber-500/20 border border-amber-400/40 flex items-center justify-between text-xs">
                            <span className="text-[11px] font-bold text-amber-300 flex items-center gap-1">
                              👑 Official 1st Place Winner
                            </span>
                            <span className="font-extrabold text-emerald-300 font-mono text-xs">
                              + ₹{c.prizePool.toLocaleString('en-IN')} Won 💰
                            </span>
                          </div>
                        )}

                        {/* CASE B: LIVE STANDINGS LEADER BANNER (BEFORE WINNER ANNOUNCEMENT) */}
                        {isCurrentlyFirst && (
                          <div className="p-2 rounded-lg bg-indigo-950/40 border border-indigo-500/30 flex items-center justify-between text-xs">
                            <span className="text-[11px] font-bold text-indigo-300 flex items-center gap-1">
                              ⚡ Currently in 1st Place
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono">
                              Awaiting Official Settlement
                            </span>
                          </div>
                        )}

                        {/* CASE C: SETTLED AND OTHER COMPETITOR WON */}
                        {isContestSettled && !isConfirmedWinner && c.winner && (
                          <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between text-xs">
                            <span className="text-[11px] font-bold text-slate-300 flex items-center gap-1">
                              🏆 Winner Declared
                            </span>
                            <span className="text-xs text-amber-400 font-mono font-bold">
                              {c.winner.name}
                            </span>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {/* 📅 Starting Date & Time Banner */}
                        <div className="p-2.5 rounded-xl bg-slate-950/90 border border-indigo-500/20 flex items-center justify-between text-xs">
                          <div className="flex items-center space-x-2">
                            <CalendarMonthIcon sx={{ color: '#818cf8', fontSize: 16 }} />
                            <div>
                              <span className="text-[10px] text-slate-400 block uppercase font-bold">Start Time</span>
                              <span className="text-xs font-bold text-slate-200 font-mono">
                                {new Date(c.startTime || c.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' })} at{' '}
                                <strong className="text-indigo-300">
                                  {new Date(c.startTime || c.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </strong>
                              </span>
                            </div>
                          </div>
                          {isTimedOut ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-red-500/15 text-red-300 border border-red-500/30">
                              ⌛ Ended (Time Out)
                            </span>
                          ) : isUpcoming ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-500/15 text-amber-300 border border-amber-500/30">
                              ⏳ Upcoming
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                              ⚡ Live Now
                            </span>
                          )}
                        </div>

                        <div className="grid grid-cols-2 gap-2.5 p-3 rounded-xl bg-slate-950/80 border border-slate-800 text-xs">
                          <div>
                            <span className="text-[10px] uppercase font-bold text-slate-400 block">Prize Pool</span>
                            <span className="text-base font-extrabold text-emerald-400 font-mono">
                              ₹{c.prizePool}
                            </span>
                          </div>
                          <div className="text-right">
                            <span className="text-[10px] uppercase font-bold text-slate-400 block">Allowed Time</span>
                            <span className="text-xs font-bold text-amber-400 font-mono flex items-center justify-end gap-1 mt-0.5">
                              <TimerIcon sx={{ fontSize: 13 }} />
                              {c.durationMinutes || 60}m
                            </span>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Action Button */}
                    <div className="pt-2">
                      {isCompleted ? (
                        <Button
                          fullWidth
                          variant="outlined"
                          color="primary"
                          startIcon={<EmojiEventsIcon sx={{ fontSize: 16 }} />}
                          onClick={() => setSelectedContestForReview(c)}
                          sx={{
                            py: 1,
                            fontWeight: 700,
                            fontSize: '0.8rem',
                            textTransform: 'none',
                            borderRadius: '12px',
                            borderColor: 'rgba(99, 102, 241, 0.4)',
                            color: '#a5b4fc',
                            backgroundColor: 'rgba(99, 102, 241, 0.08)',
                            '&:hover': { borderColor: '#6366f1', backgroundColor: 'rgba(99, 102, 241, 0.2)', color: '#ffffff' },
                          }}
                        >
                          View Answers & Top 3 Podium 🏆
                        </Button>
                      ) : isTimedOut ? (
                        <Button
                          fullWidth
                          variant="contained"
                          disabled
                          startIcon={<AccessTimeIcon sx={{ fontSize: 16 }} />}
                          sx={{
                            py: 1,
                            fontWeight: 700,
                            fontSize: '0.8rem',
                            textTransform: 'none',
                            borderRadius: '12px',
                            backgroundColor: '#1e293b !important',
                            color: '#94a3b8 !important',
                            border: '1px solid #334155',
                          }}
                        >
                          ⌛ Contest Ended (Time Out)
                        </Button>
                      ) : isUpcoming ? (
                        <Button
                          fullWidth
                          variant="contained"
                          color="warning"
                          startIcon={<HourglassEmptyIcon />}
                          onClick={() => navigate(`/dashboard/contests/${c.id}`)}
                          sx={{
                            py: 1,
                            fontWeight: 700,
                            fontSize: '0.8rem',
                            textTransform: 'none',
                            borderRadius: '12px',
                            backgroundColor: '#d97706',
                            '&:hover': { backgroundColor: '#b45309' },
                          }}
                        >
                          ⏳ Opens at {new Date(c.startTime || c.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} ➔
                        </Button>
                      ) : (
                        <Button
                          fullWidth
                          variant="contained"
                          color="success"
                          startIcon={<PlayArrowIcon />}
                          onClick={() => navigate(`/dashboard/contests/${c.id}`)}
                          sx={{
                            py: 1,
                            fontWeight: 700,
                            fontSize: '0.8rem',
                            textTransform: 'none',
                            borderRadius: '12px',
                            backgroundColor: '#059669',
                            '&:hover': { backgroundColor: '#047857' },
                            boxShadow: '0 4px 14px rgba(16, 185, 129, 0.3)',
                          }}
                        >
                          Start / Resume Contest 🚀
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        ) : (
          <Card className="bg-[#090d16] border border-slate-800 rounded-3xl p-12 text-center shadow-xl">
            <CardContent className="space-y-3 max-w-md mx-auto">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center">
                <EmojiEventsIcon sx={{ fontSize: 30, color: '#64748b' }} />
              </div>
              <h3 className="text-base font-bold text-white">No enrolled competitions found</h3>
              <p className="text-xs text-slate-400">
                You have not joined any challenges in this category yet. Explore live arenas to get started!
              </p>
              <Button
                variant="contained"
                color="primary"
                endIcon={<ArrowForwardIcon />}
                onClick={() => navigate('/dashboard/contests')}
                sx={{ textTransform: 'none', mt: 1, fontSize: '0.8rem', fontWeight: 700 }}
              >
                Explore Live Competitions 🚀
              </Button>
            </CardContent>
          </Card>
        )}

        {/* 5. SUBMISSION PERFORMANCE REVIEW MODAL */}
        {selectedContestForReview && (
          <StudentSubmissionReviewModal
            open={Boolean(selectedContestForReview)}
            onClose={() => setSelectedContestForReview(null)}
            contest={selectedContestForReview}
          />
        )}
      </div>
    </StudentLayout>
  );
};

export default StudentMyContestsPage;
