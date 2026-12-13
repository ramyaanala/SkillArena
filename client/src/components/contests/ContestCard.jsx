import React, { useState } from 'react';
import { Card, CardContent, Button, LinearProgress } from '@mui/material';
import { Link, useNavigate } from 'react-router-dom';
import QuizIcon from '@mui/icons-material/Quiz';
import CodeIcon from '@mui/icons-material/Code';
import WebIcon from '@mui/icons-material/Web';
import TimerIcon from '@mui/icons-material/Timer';
import GroupsIcon from '@mui/icons-material/Groups';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import { useAuth } from '../../context/AuthContext';

const ContestCard = ({ contest, onJoinClick, onAttemptClick }) => {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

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

  const badge = getTaskBadge(contest.taskType);
  const isMinReached = (contest.currentEntries || 0) >= (contest.minEntries || 1);
  const progressPct = Math.min(
    100,
    Math.round(((contest.currentEntries || 0) / (contest.minEntries || 1)) * 100)
  );

  const contestId = contest.id || contest._id;
  const [now] = useState(() => Date.now());
  const startDateObj = new Date(contest.startTime || contest.createdAt);
  const durationMins = contest.durationMinutes || 60;
  const endDateObj = contest.endTime
    ? new Date(contest.endTime)
    : new Date(startDateObj.getTime() + durationMins * 60000);

  // Expiration / Timeout calculation
  const isTimedOut =
    ['SETTLED', 'EVALUATING', 'REFUNDED'].includes(contest.status) ||
    endDateObj.getTime() < now;

  const isUpcoming = !isTimedOut && Boolean(contest.startTime && startDateObj.getTime() > now);

  const formattedStartTime = startDateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const formattedStartDate = startDateObj.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });

  // Check if current user is already a participant
  const isUserRegistered =
    contest.isRegistered ||
    (user &&
      Array.isArray(contest.participants) &&
      contest.participants.some(
        (p) =>
          (p.user?._id || p.user)?.toString() === user._id?.toString() ||
          (p.user?._id || p.user)?.toString() === user.id?.toString()
      ));

  const isSubmitted =
    contest.isSubmitted ||
    contest.participantStatus === 'SUBMITTED' ||
    (user &&
      Array.isArray(contest.participants) &&
      contest.participants.some(
        (p) =>
          ((p.user?._id || p.user)?.toString() === user._id?.toString() ||
            (p.user?._id || p.user)?.toString() === user.id?.toString()) &&
          (p.status === 'SUBMITTED' || p.status === 'GRADED')
      ));

  return (
    <Card
      className={`bg-[#090d16] border rounded-3xl shadow-xl transition-all duration-200 hover:-translate-y-1 flex flex-col justify-between ${
        isTimedOut
          ? 'border-slate-800/60 opacity-90'
          : 'border-slate-800/80 hover:border-slate-700'
      }`}
      sx={{
        backgroundColor: '#090d16',
      }}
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
            {getTaskIcon(contest.taskType)}
            {badge.label}
          </span>

          <div className="flex items-center text-xs text-slate-400 gap-1 font-medium">
            <TimerIcon sx={{ fontSize: 14 }} />
            <span>{contest.durationMinutes || 60} mins</span>
          </div>
        </div>

        {/* Title & Description */}
        <div className="space-y-1">
          <h4 className="text-base font-bold text-white leading-snug line-clamp-2">
            {contest.title}
          </h4>
          <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
            {contest.description}
          </p>
        </div>

        {/* 📅 CONTEST STARTING DATE & TIME BANNER */}
        <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center space-x-2">
            <div className="w-7 h-7 rounded-lg bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center flex-shrink-0">
              <CalendarMonthIcon sx={{ color: '#818cf8', fontSize: 16 }} />
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 block leading-none">
                Start Time
              </span>
              <span className="text-xs font-bold text-slate-200 font-mono">
                {formattedStartDate} • <strong className="text-indigo-300">{formattedStartTime}</strong>
              </span>
            </div>
          </div>

          <div>
            {isTimedOut ? (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-red-500/15 text-red-300 border border-red-500/30 block whitespace-nowrap">
                ⌛ Ended (Time Out)
              </span>
            ) : isUpcoming ? (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-500/15 text-amber-300 border border-amber-500/30 block whitespace-nowrap">
                ⏳ Upcoming
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 block whitespace-nowrap">
                ⚡ Live Now
              </span>
            )}
          </div>
        </div>

        {/* Financial Grid */}
        <div className="grid grid-cols-2 gap-3 p-3 rounded-2xl bg-slate-950/80 border border-slate-800">
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Entry Fee</span>
            <span className="text-base font-extrabold text-white font-mono">
              {contest.entryFee === 0 ? 'FREE' : `₹${contest.entryFee}`}
            </span>
          </div>
          <div className="text-right">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Prize Pool</span>
            <span className="text-base font-extrabold text-emerald-400 font-mono flex items-center justify-end gap-1">
              <EmojiEventsIcon sx={{ fontSize: 16 }} />
              ₹{contest.prizePool}
            </span>
          </div>
        </div>

        {/* Minimum Participants Progress Bar */}
        <div className="space-y-1.5 pt-1">
          <div className="flex justify-between text-xs">
            <span className="text-slate-400 flex items-center gap-1 text-[11px]">
              <GroupsIcon sx={{ fontSize: 14 }} />
              {contest.currentEntries || 0} / {contest.minEntries} entries
            </span>
            <span
              className={`text-[11px] font-bold ${
                isTimedOut
                  ? 'text-slate-400'
                  : isMinReached
                  ? 'text-emerald-400'
                  : 'text-amber-400'
              }`}
            >
              {isTimedOut
                ? 'Concluded'
                : isMinReached
                ? '✓ Min Met (Guaranteed)'
                : `${contest.minEntries - (contest.currentEntries || 0)} more needed`}
            </span>
          </div>
          <LinearProgress
            variant="determinate"
            value={progressPct}
            sx={{
              height: 5,
              borderRadius: 3,
              backgroundColor: '#1e293b',
              '& .MuiLinearProgress-bar': {
                backgroundColor: isTimedOut ? '#475569' : isMinReached ? '#10b981' : '#6366f1',
              },
            }}
          />
        </div>
      </CardContent>

      {/* Card Action Footer */}
      <div className="p-5 sm:p-6 pt-0">
        {!isAuthenticated ? (
          <Button
            fullWidth
            component={Link}
            to="/login"
            variant="contained"
            color="primary"
            sx={{
              py: 1,
              fontWeight: 700,
              fontSize: '0.8rem',
              textTransform: 'none',
              borderRadius: '12px',
            }}
          >
            Sign In to Join Task
          </Button>
        ) : isTimedOut ? (
          /* ======================================================= */
          /* CASE 1: CONTEST TIMED OUT / ENDED - NO ATTEND OPTION   */
          /* ======================================================= */
          isSubmitted ? (
            <Button
              fullWidth
              variant="outlined"
              color="primary"
              startIcon={<EmojiEventsIcon sx={{ fontSize: 16 }} />}
              onClick={() => navigate(`/dashboard/contests/${contestId}`)}
              sx={{
                py: 1,
                fontWeight: 700,
                fontSize: '0.8rem',
                textTransform: 'none',
                borderRadius: '12px',
                borderColor: 'rgba(99, 102, 241, 0.4)',
                color: '#a5b4fc',
                backgroundColor: 'rgba(99, 102, 241, 0.08)',
                '&:hover': { backgroundColor: 'rgba(99, 102, 241, 0.2)', color: '#ffffff' },
              }}
            >
              View My Result & Podium 🏆
            </Button>
          ) : isUserRegistered ? (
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
          ) : (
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
                backgroundColor: '#0f172a !important',
                color: '#64748b !important',
                border: '1px solid #1e293b',
              }}
            >
              ⌛ Contest Closed (Time Out)
            </Button>
          )
        ) : isUserRegistered ? (
          /* ======================================================= */
          /* CASE 2: USER IS REGISTERED & ACTIVE/UPCOMING           */
          /* ======================================================= */
          <Button
            fullWidth
            variant="contained"
            color={isUpcoming ? 'warning' : 'success'}
            startIcon={isUpcoming ? <AccessTimeIcon /> : <CheckCircleIcon />}
            onClick={() => {
              if (onAttemptClick) onAttemptClick(contest);
              else navigate(`/dashboard/contests/${contestId}`);
            }}
            sx={{
              py: 1,
              fontWeight: 700,
              fontSize: '0.8rem',
              textTransform: 'none',
              borderRadius: '12px',
              backgroundColor: isUpcoming ? '#d97706' : '#059669',
              '&:hover': { backgroundColor: isUpcoming ? '#b45309' : '#047857' },
            }}
          >
            {isUpcoming ? `⏳ Joined • Starts at ${formattedStartTime} ➔` : '✓ Joined • Start Contest Now 🚀'}
          </Button>
        ) : (
          /* ======================================================= */
          /* CASE 3: OPEN FOR REGISTRATION                          */
          /* ======================================================= */
          <Button
            fullWidth
            variant="contained"
            color="primary"
            endIcon={<ArrowForwardIcon />}
            onClick={() => onJoinClick && onJoinClick(contest)}
            sx={{
              py: 1,
              fontWeight: 700,
              fontSize: '0.8rem',
              textTransform: 'none',
              borderRadius: '12px',
              boxShadow: '0 4px 14px rgba(99, 102, 241, 0.4)',
            }}
          >
            {contest.entryFee === 0 ? 'Join Free Competition 🚀' : `Join Contest • ₹${contest.entryFee}`}
          </Button>
        )}
      </div>
    </Card>
  );
};

export default ContestCard;
