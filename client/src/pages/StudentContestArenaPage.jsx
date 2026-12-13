import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Card,
  Button,
  Chip,
  CircularProgress,
  IconButton,
  Radio,
  RadioGroup,
  FormControlLabel,
  TextField,
  LinearProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import TimerIcon from '@mui/icons-material/Timer';
import QuizIcon from '@mui/icons-material/Quiz';
import CodeIcon from '@mui/icons-material/Code';
import WebIcon from '@mui/icons-material/Web';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import SendIcon from '@mui/icons-material/Send';
import InfoIcon from '@mui/icons-material/Info';
import ShieldIcon from '@mui/icons-material/Shield';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import HourglassEmptyIcon from '@mui/icons-material/HourglassEmpty';
import { StudentLayout, ContestTopRankersPodium } from '../components/student';
import { contestAPI } from '../services/api';
import { useSnackbar } from '../context/SnackbarContext';

const StudentContestArenaPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showSuccess, showError, showWarning } = useSnackbar();

  const [contest, setContest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isRegistered, setIsRegistered] = useState(false);
  const [participation, setParticipation] = useState(null);

  // Contest Arena State: 'OVERVIEW' | 'IN_PROGRESS' | 'SUBMITTED'
  const [arenaState, setArenaState] = useState('OVERVIEW');

  // Live Timer State (in seconds)
  const [timeLeft, setTimeLeft] = useState(0);
  const [timerActive, setTimerActive] = useState(false);

  // Quiz Answers State: object mapping { [questionIndex]: selectedOptionIndex }
  const [quizAnswers, setQuizAnswers] = useState({});
  const [currentQuizIndex, setCurrentQuizIndex] = useState(0);

  // Coding Solution State
  const [solutionCode, setSolutionCode] = useState('');
  const [codingLanguage] = useState('javascript');
  const [codingNotes] = useState('');

  // Template Solution State
  const [repoUrl, setRepoUrl] = useState('');
  const [liveUrl, setLiveUrl] = useState('');
  const [templateNotes] = useState('');

  // Submission / Loading State
  const [submitting, setSubmitting] = useState(false);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [submissionResult, setSubmissionResult] = useState(null);

  // Fetch Contest Details & Participation Status
  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await contestAPI.getContestById(id);
        if (!cancelled && res.data && res.data.success) {
          const c = res.data.contest;
          setContest(c);
          setIsRegistered(res.data.isRegistered);
          setParticipation(res.data.participation);

          if (res.data.participation?.status === 'SUBMITTED') {
            setArenaState('SUBMITTED');
            setSubmissionResult({
              score: res.data.participation.score,
              submittedAt: res.data.participation.submittedAt,
              submissionData: res.data.participation.submissionData,
            });
          }

          // Initialize timer with duration
          setTimeLeft((c.durationMinutes || 60) * 60);

          // Pre-fill starter code if coding contest
          if (c.taskType === 'CODING' && c.codingData?.starterCode) {
            setSolutionCode(c.codingData.starterCode);
          }
        }
      } catch (err) {
        if (!cancelled) {
          showError(err.response?.data?.message || 'Failed to load contest details');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, showError]);

  const [now, setNow] = useState(() => Date.now());

  // Live Clock Tick for Scheduled Start Time Countdown
  useEffect(() => {
    const clockInterval = setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => clearInterval(clockInterval);
  }, []);

  const startDateObj = contest?.startTime ? new Date(contest.startTime) : (contest?.createdAt ? new Date(contest.createdAt) : null);
  const durationMins = contest?.durationMinutes || 60;
  const endDateObj = contest?.endTime
    ? new Date(contest.endTime)
    : (startDateObj ? new Date(startDateObj.getTime() + durationMins * 60000) : null);

  const isTimedOut = Boolean(
    contest &&
    (['SETTLED', 'EVALUATING', 'REFUNDED'].includes(contest.status) || (endDateObj && endDateObj.getTime() < now))
  );

  const isUpcoming = Boolean(startDateObj && startDateObj.getTime() > now && !isTimedOut);
  const timeUntilStartMs = startDateObj ? Math.max(0, startDateObj.getTime() - now) : 0;

  const formatCountdown = (ms) => {
    const totalSeconds = Math.floor(ms / 1000);
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    if (days > 0) return `${days}d ${hours}h ${mins}m ${secs}s`;
    return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const formattedStartTime = startDateObj ? startDateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--';
  const formattedStartDate = startDateObj ? startDateObj.toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' }) : '--';
  const formattedEndTime = endDateObj ? endDateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--';
  const formattedEndDate = endDateObj ? endDateObj.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' }) : '--';

  // Ref to always hold the latest submit callback so the countdown timer auto-submits cleanly without re-registering intervals
  const handleFinalSubmitRef = useRef(null);

  // Live Timer Countdown Effect (When Student is In-Progress)
  useEffect(() => {
    let interval = null;
    if (timerActive && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(interval);
            setTimerActive(false);
            showWarning('Time is up! Submitting your answers automatically...');
            handleFinalSubmitRef.current?.();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [timerActive, timeLeft, showWarning]);

  // Format seconds to MM:SS
  const formatTime = (secs) => {
    const mins = Math.floor(secs / 60);
    const remainingSecs = secs % 60;
    return `${mins.toString().padStart(2, '0')}:${remainingSecs.toString().padStart(2, '0')}`;
  };

  // Start the Contest (Transition from OVERVIEW to IN_PROGRESS)
  const handleStartContest = async () => {
    if (isTimedOut) {
      showError('This contest has timed out / ended. You can no longer start or attend this contest.');
      return;
    }
    if (isUpcoming) {
      showError(`This contest is scheduled to start on ${formattedStartDate} at ${formattedStartTime}. Please wait for the countdown to complete.`);
      return;
    }
    try {
      await contestAPI.startContestTask(id);
    } catch (err) {
      console.warn('Could not record start time on server:', err);
    }
    setArenaState('IN_PROGRESS');
    setTimerActive(true);
    showSuccess('Contest started! Timer is running. Best of luck! 🚀');
  };

  // Final Submit Handler
  const handleFinalSubmit = useCallback(async () => {
    try {
      setSubmitting(true);
      setTimerActive(false);
      setConfirmSubmitOpen(false);

      const totalDurationSeconds = (contest.durationMinutes || 60) * 60;
      const timeTakenSeconds = Math.max(1, totalDurationSeconds - timeLeft);

      let payload = { timeTakenSeconds };

      if (contest.taskType === 'QUIZ') {
        const answersArray = (contest.quizData || []).map((_, idx) =>
          quizAnswers[idx] !== undefined ? quizAnswers[idx] : null
        );
        payload.answers = answersArray;
      } else if (contest.taskType === 'CODING') {
        payload.solutionCode = solutionCode;
        payload.language = codingLanguage;
        payload.notes = codingNotes;
      } else if (contest.taskType === 'TEMPLATE') {
        payload.repoUrl = repoUrl;
        payload.liveUrl = liveUrl;
        payload.notes = templateNotes;
      }

      const res = await contestAPI.submitContestTask(id, payload);
      if (res.data && res.data.success) {
        showSuccess(res.data.message || 'Contest task submitted successfully! 🎉');
        setArenaState('SUBMITTED');
        setSubmissionResult({
          score: res.data.score,
          maxPossibleScore: res.data.maxPossibleScore,
          timeTakenSeconds: res.data.timeTakenSeconds || timeTakenSeconds,
          startedAt: res.data.participant?.startedAt || participation?.startedAt || new Date(),
          submittedAt: new Date(),
          participant: res.data.participant,
        });
      }
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to submit task.');
    } finally {
      setSubmitting(false);
    }
  }, [
    contest,
    timeLeft,
    quizAnswers,
    solutionCode,
    codingLanguage,
    codingNotes,
    repoUrl,
    liveUrl,
    templateNotes,
    id,
    participation,
    showSuccess,
    showError,
  ]);

  useEffect(() => {
    handleFinalSubmitRef.current = handleFinalSubmit;
  }, [handleFinalSubmit]);

  const getFormatIcon = (type) => {
    switch (type) {
      case 'CODING':
        return <CodeIcon sx={{ fontSize: 20, color: '#818cf8' }} />;
      case 'QUIZ':
        return <QuizIcon sx={{ fontSize: 20, color: '#34d399' }} />;
      default:
        return <WebIcon sx={{ fontSize: 20, color: '#c084fc' }} />;
    }
  };

  if (loading) {
    return (
      <StudentLayout>
        <div className="p-16 flex flex-col items-center justify-center space-y-3">
          <CircularProgress size={36} sx={{ color: '#6366f1' }} />
          <p className="text-sm text-slate-400">Loading competition arena...</p>
        </div>
      </StudentLayout>
    );
  }

  if (!contest) {
    return (
      <StudentLayout>
        <div className="p-12 rounded-2xl bg-slate-900 border border-slate-800 text-center space-y-3">
          <p className="text-white font-bold">Contest not found</p>
          <Button onClick={() => navigate('/dashboard/contests')} startIcon={<ArrowBackIcon />}>
            Back to All Contests
          </Button>
        </div>
      </StudentLayout>
    );
  }

  const quizQuestions = contest.quizData || [];
  const answeredCount = Object.keys(quizAnswers).length;

  return (
    <StudentLayout>
      <div className="space-y-6 max-w-5xl mx-auto">
        {/* ========================================================================= */}
        {/* STAGE 1: PRE-START CONTEST DETAILS & START BUTTON (OVERVIEW)             */}
        {/* ========================================================================= */}
        {arenaState === 'OVERVIEW' && (
          <div className="space-y-6">
            {/* Top Navigation & Breadcrumb */}
            <div className="flex items-center space-x-3">
              <IconButton
                onClick={() => navigate('/dashboard/contests')}
                sx={{
                  color: '#94a3b8',
                  backgroundColor: '#090d16',
                  border: '1px solid #1e293b',
                  p: 1,
                }}
              >
                <ArrowBackIcon sx={{ fontSize: 18 }} />
              </IconButton>
              <div className="flex items-center space-x-2 text-xs text-slate-400">
                <span className="cursor-pointer hover:text-white" onClick={() => navigate('/dashboard/contests')}>
                  All Contests
                </span>
                <span>/</span>
                <span className="text-indigo-400 font-semibold">{contest.taskType} Arena</span>
              </div>
            </div>

            {/* Main Contest Briefing Card */}
            <Card className="bg-[#090d16] border border-slate-800 rounded-3xl shadow-2xl overflow-hidden">
              <div className="p-6 sm:p-8 space-y-6 bg-gradient-to-b from-indigo-950/30 to-transparent">
                {/* Header Strip */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center space-x-3">
                    <div className="w-12 h-12 rounded-2xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center flex-shrink-0">
                      {getFormatIcon(contest.taskType)}
                    </div>
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="text-[11px] font-bold text-indigo-400 uppercase tracking-wider">
                          {contest.taskType} COMPETITION
                        </span>
                        {isRegistered && (
                          <Chip
                            icon={<CheckCircleIcon sx={{ fontSize: 14 }} />}
                            label="REGISTERED & READY"
                            color="success"
                            size="small"
                            sx={{ height: 20, fontSize: '0.65rem', fontWeight: 800 }}
                          />
                        )}
                      </div>
                      <h1 className="text-xl sm:text-2xl font-extrabold text-white mt-0.5">
                        {contest.title}
                      </h1>
                    </div>
                  </div>

                  {/* Financial & Duration Badges */}
                  <div className="flex items-center space-x-3 self-start sm:self-auto">
                    <div className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-right">
                      <span className="text-[10px] text-slate-500 block">Prize Pool</span>
                      <span className="text-sm font-extrabold text-emerald-400 font-mono">
                        ₹{contest.prizePool}
                      </span>
                    </div>
                    <div className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-right">
                      <span className="text-[10px] text-slate-500 block">Duration</span>
                      <span className="text-sm font-extrabold text-indigo-400 font-mono">
                        {contest.durationMinutes || 60}m
                      </span>
                    </div>
                  </div>
                </div>

                {/* 📅 CONTEST STARTING SCHEDULE & LIVE COUNTDOWN BANNER */}
                <div
                  className={`p-5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                    isTimedOut
                      ? 'bg-red-950/25 border-red-500/30'
                      : isUpcoming
                      ? 'bg-amber-950/25 border-amber-500/30'
                      : 'bg-emerald-950/25 border-emerald-500/30'
                  }`}
                >
                  <div className="flex items-center space-x-3.5">
                    <div
                      className={`w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0 ${
                        isTimedOut
                          ? 'bg-red-500/15 border border-red-500/40 text-red-300'
                          : isUpcoming
                          ? 'bg-amber-500/15 border border-amber-500/40 text-amber-300'
                          : 'bg-emerald-500/15 border border-emerald-500/40 text-emerald-300'
                      }`}
                    >
                      {isTimedOut ? (
                        <AccessTimeIcon sx={{ fontSize: 26 }} />
                      ) : isUpcoming ? (
                        <HourglassEmptyIcon sx={{ fontSize: 26 }} />
                      ) : (
                        <CalendarMonthIcon sx={{ fontSize: 26 }} />
                      )}
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-extrabold text-slate-400 block tracking-wider">
                        {isTimedOut ? 'Contest Concluded / Timed Out' : 'Contest Schedule & Start Time'}
                      </span>
                      <p className="text-base sm:text-lg font-black text-white">
                        {isTimedOut
                          ? `Ended on ${formattedEndDate} at ${formattedEndTime}`
                          : `${formattedStartDate} at `}
                        {!isTimedOut && <strong className="text-indigo-300">{formattedStartTime}</strong>}
                      </p>
                      <span className="text-xs text-slate-400">
                        {isTimedOut
                          ? '⌛ The time limit for this competition has concluded. Starting or attending is no longer permitted.'
                          : isUpcoming
                          ? '⏳ You are registered! The quiz & coding questions will unlock automatically when the countdown reaches 00:00:00.'
                          : '⚡ Competition is Live & Active! You can start anytime and your continuous timer will begin.'}
                      </span>
                    </div>
                  </div>

                  <div className="text-right self-start sm:self-auto flex flex-col sm:items-end">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">
                      {isTimedOut ? 'Status' : isUpcoming ? 'Challenge Unlocks In' : 'Current Status'}
                    </span>
                    {isTimedOut ? (
                      <Chip
                        label="⌛ Timed Out"
                        color="error"
                        size="small"
                        sx={{ fontWeight: 800, fontSize: '0.75rem' }}
                      />
                    ) : isUpcoming ? (
                      <span className="text-xl sm:text-2xl font-black font-mono text-amber-300 animate-pulse">
                        {formatCountdown(timeUntilStartMs)}
                      </span>
                    ) : (
                      <Chip
                        label="⚡ Live Now"
                        color="success"
                        size="small"
                        sx={{ fontWeight: 800, fontSize: '0.75rem' }}
                      />
                    )}
                  </div>
                </div>

                {/* Description & Overview */}
                <div className="p-5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2">
                  <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                    <InfoIcon sx={{ fontSize: 16, color: '#818cf8' }} />
                    Contest Overview & Description
                  </h3>
                  <p className="text-sm text-slate-300 leading-relaxed">{contest.description}</p>
                </div>

                {/* Challenge Specifications Matrix */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-1">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Challenge Structure</span>
                    <p className="text-sm font-extrabold text-white">
                      {contest.taskType === 'QUIZ'
                        ? `${quizQuestions.length} Multiple Choice Questions`
                        : contest.taskType === 'CODING'
                        ? 'Algorithmic Problem Solution'
                        : 'Project Deliverables Submission'}
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-1">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Allowed Time</span>
                    <p className="text-sm font-extrabold text-white">
                      {contest.durationMinutes || 60} Minutes Non-stop
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-1">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Evaluation Mode</span>
                    <p className="text-sm font-extrabold text-emerald-400">
                      {contest.taskType === 'QUIZ' ? 'Instant Automatic Scoring' : 'Ranked Review'}
                    </p>
                  </div>
                </div>

                {/* Important Rules Banner */}
                <div className="p-4 rounded-2xl bg-indigo-950/30 border border-indigo-500/20 space-y-2 text-xs">
                  <div className="flex items-center space-x-2 text-indigo-300 font-bold">
                    <ShieldIcon sx={{ fontSize: 16 }} />
                    <span>Contest Rules & Security Instructions</span>
                  </div>
                  <ul className="list-disc list-inside text-slate-400 space-y-1 text-[11px] leading-relaxed">
                    <li>Once you click <strong>"Start Contest"</strong>, the continuous timer will begin immediately.</li>
                    <li>Ensure a stable internet connection before starting.</li>
                    <li>When the timer expires, any answered questions or code will be submitted automatically.</li>
                  </ul>
                </div>

                {/* Action Button: START CONTEST */}
                <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="text-xs text-slate-400">
                    {isTimedOut
                      ? '⌛ Competition has concluded. Attending is closed.'
                      : isUpcoming
                      ? `⏳ Registered! Contest will open on ${formattedStartDate} at ${formattedStartTime}.`
                      : 'Ready to compete? Click the start button when you are prepared.'}
                  </div>

                  <Button
                    variant="contained"
                    color={isTimedOut ? 'inherit' : isUpcoming ? 'warning' : 'primary'}
                    size="large"
                    disabled={isUpcoming || isTimedOut}
                    startIcon={
                      isTimedOut ? (
                        <AccessTimeIcon sx={{ fontSize: 22 }} />
                      ) : isUpcoming ? (
                        <HourglassEmptyIcon sx={{ fontSize: 22 }} />
                      ) : (
                        <PlayArrowIcon sx={{ fontSize: 24 }} />
                      )
                    }
                    onClick={handleStartContest}
                    sx={{
                      py: 1.5,
                      px: 4,
                      fontSize: '0.95rem',
                      fontWeight: 800,
                      textTransform: 'none',
                      borderRadius: '16px',
                      boxShadow: isUpcoming || isTimedOut ? 'none' : '0 8px 24px rgba(99, 102, 241, 0.4)',
                      backgroundColor: isTimedOut ? '#1e293b !important' : isUpcoming ? '#d97706' : undefined,
                      color: isTimedOut ? '#94a3b8 !important' : undefined,
                      border: isTimedOut ? '1px solid #334155' : undefined,
                      '&:hover': { backgroundColor: isUpcoming ? '#b45309' : undefined },
                    }}
                  >
                    {isTimedOut
                      ? '⌛ Contest Ended (Time Out)'
                      : isUpcoming
                      ? `⏳ Contest Opens at ${formattedStartTime} (${formatCountdown(timeUntilStartMs)})`
                      : 'Start Contest / Begin Challenge 🚀'}
                  </Button>
                </div>
              </div>
            </Card>

            {/* If timed out, show podium & leaderboard if participants/winner exist */}
            {isTimedOut && (
              <div className="mt-8 space-y-6">
                <div className="text-center space-y-1">
                  <h3 className="text-lg font-extrabold text-white flex items-center justify-center gap-2">
                    <EmojiEventsIcon sx={{ color: '#f59e0b' }} />
                    Final Contest Standings & Winners
                  </h3>
                  <p className="text-xs text-slate-400">
                    This contest has officially concluded. See the top performers below.
                  </p>
                </div>
                <ContestTopRankersPodium contestId={id} />
              </div>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* STAGE 2: LIVE ATTEMPT ARENA (IN_PROGRESS)                                */}
        {/* ========================================================================= */}
        {arenaState === 'IN_PROGRESS' && (
          <div className="space-y-6">
            {/* Top Live Bar: Contest Title & Countdown Timer */}
            <div className="p-4 sm:p-5 rounded-2xl bg-[#090d16] border border-indigo-500/30 shadow-xl flex items-center justify-between sticky top-[72px] z-30 backdrop-blur-md">
              <div className="flex items-center space-x-3">
                <div className="w-9 h-9 rounded-xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center">
                  {getFormatIcon(contest.taskType)}
                </div>
                <div>
                  <h2 className="text-sm sm:text-base font-extrabold text-white truncate max-w-[200px] sm:max-w-md">
                    {contest.title}
                  </h2>
                  <span className="text-[10px] text-indigo-400 uppercase font-semibold tracking-wider">
                    {contest.taskType} Arena In Progress
                  </span>
                </div>
              </div>

              {/* Timer Pill */}
              <div className="flex items-center space-x-2 px-3.5 py-1.5 rounded-xl bg-red-950/40 border border-red-500/40 animate-pulse">
                <TimerIcon sx={{ color: '#f87171', fontSize: 18 }} />
                <span className="text-sm sm:text-base font-extrabold text-red-400 font-mono">
                  {formatTime(timeLeft)}
                </span>
              </div>
            </div>

            {/* FORMAT 1: QUIZ ATTEMPT ARENA */}
            {contest.taskType === 'QUIZ' && (
              <div className="space-y-6">
                {/* Progress Bar & Question Tracker */}
                <div className="p-4 rounded-2xl bg-[#090d16] border border-slate-800 space-y-3">
                  <div className="flex justify-between text-xs">
                    <span className="font-bold text-slate-300">
                      Question {currentQuizIndex + 1} of {quizQuestions.length}
                    </span>
                    <span className="text-emerald-400 font-bold font-mono">
                      Answered: {answeredCount} / {quizQuestions.length}
                    </span>
                  </div>
                  <LinearProgress
                    variant="determinate"
                    value={Math.round(((currentQuizIndex + 1) / (quizQuestions.length || 1)) * 100)}
                    sx={{
                      height: 6,
                      borderRadius: 3,
                      backgroundColor: '#1e293b',
                      '& .MuiLinearProgress-bar': { backgroundColor: '#6366f1' },
                    }}
                  />

                  {/* Question Pills Stepper */}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {quizQuestions.map((_, idx) => (
                      <button
                        key={idx}
                        onClick={() => setCurrentQuizIndex(idx)}
                        className={`w-7 h-7 rounded-lg text-xs font-bold transition-all cursor-pointer border ${
                          currentQuizIndex === idx
                            ? 'bg-indigo-600 text-white border-indigo-400 shadow-md'
                            : quizAnswers[idx] !== undefined
                            ? 'bg-emerald-950/50 text-emerald-400 border-emerald-500/40'
                            : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                        }`}
                      >
                        {idx + 1}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Active Question Card */}
                {quizQuestions[currentQuizIndex] && (
                  <Card className="bg-[#090d16] border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
                    <div>
                      <span className="text-xs font-extrabold text-indigo-400 uppercase tracking-widest block mb-2">
                        Question #{currentQuizIndex + 1} ({quizQuestions[currentQuizIndex].points || 10} Points)
                      </span>
                      <h3 className="text-base sm:text-lg font-bold text-white leading-relaxed">
                        {quizQuestions[currentQuizIndex].questionText}
                      </h3>
                    </div>

                    {/* Options List */}
                    <div className="space-y-3">
                      <RadioGroup
                        value={quizAnswers[currentQuizIndex] !== undefined ? quizAnswers[currentQuizIndex] : ''}
                        onChange={(e) =>
                          setQuizAnswers({
                            ...quizAnswers,
                            [currentQuizIndex]: Number(e.target.value),
                          })
                        }
                      >
                        <div className="space-y-2.5">
                          {(quizQuestions[currentQuizIndex].options || []).map((opt, optIdx) => {
                            const isSelected = quizAnswers[currentQuizIndex] === optIdx;
                            return (
                              <div
                                key={optIdx}
                                onClick={() =>
                                  setQuizAnswers({
                                    ...quizAnswers,
                                    [currentQuizIndex]: optIdx,
                                  })
                                }
                                className={`flex items-center p-3.5 sm:p-4 rounded-2xl border transition-all cursor-pointer ${
                                  isSelected
                                    ? 'bg-indigo-950/40 border-indigo-500 shadow-lg shadow-indigo-500/10'
                                    : 'bg-slate-950/60 border-slate-800 hover:border-slate-700 hover:bg-slate-900/60'
                                }`}
                              >
                                <FormControlLabel
                                  value={optIdx}
                                  control={<Radio sx={{ color: isSelected ? '#818cf8' : '#64748b' }} />}
                                  label=""
                                  sx={{ m: 0 }}
                                />
                                <span className={`text-xs sm:text-sm font-medium ${isSelected ? 'text-white font-bold' : 'text-slate-300'}`}>
                                  {opt}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </RadioGroup>
                    </div>

                    {/* Navigation Controls */}
                    <div className="flex items-center justify-between pt-4 border-t border-slate-800">
                      <Button
                        disabled={currentQuizIndex === 0}
                        onClick={() => setCurrentQuizIndex((prev) => prev - 1)}
                        variant="outlined"
                        sx={{ borderColor: '#334155', color: '#94a3b8', textTransform: 'none' }}
                      >
                        ← Previous
                      </Button>

                      {currentQuizIndex < quizQuestions.length - 1 ? (
                        <Button
                          variant="contained"
                          color="primary"
                          onClick={() => setCurrentQuizIndex((prev) => prev + 1)}
                          sx={{ textTransform: 'none', px: 3 }}
                        >
                          Next Question →
                        </Button>
                      ) : (
                        <Button
                          variant="contained"
                          color="success"
                          startIcon={<SendIcon />}
                          onClick={() => setConfirmSubmitOpen(true)}
                          sx={{
                            textTransform: 'none',
                            px: 3,
                            fontWeight: 700,
                            boxShadow: '0 4px 14px rgba(16, 185, 129, 0.4)',
                          }}
                        >
                          Finish & Submit Quiz 🚀
                        </Button>
                      )}
                    </div>
                  </Card>
                )}
              </div>
            )}

            {/* FORMAT 2: CODING CHALLENGE ATTEMPT ARENA */}
            {contest.taskType === 'CODING' && (
              <div className="space-y-6">
                <Card className="bg-[#090d16] border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-5 shadow-xl">
                  <div>
                    <h3 className="text-base font-bold text-white flex items-center gap-2">
                      <CodeIcon className="text-indigo-400" />
                      Problem Statement
                    </h3>
                    <p className="text-xs text-slate-300 mt-2 whitespace-pre-line leading-relaxed">
                      {contest.codingData?.problemStatement || contest.description}
                    </p>
                  </div>

                  {contest.codingData?.constraints && (
                    <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs">
                      <span className="font-bold text-slate-400 block uppercase text-[10px]">Constraints</span>
                      <p className="text-slate-300 font-mono mt-0.5">{contest.codingData.constraints}</p>
                    </div>
                  )}

                  {contest.codingData?.sampleOutput && (
                    <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs">
                      <span className="font-bold text-slate-400 block uppercase text-[10px]">Sample Input / Output</span>
                      <p className="text-slate-300 font-mono mt-0.5">{contest.codingData.sampleOutput}</p>
                    </div>
                  )}

                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider">
                      Your Solution Code *
                    </label>
                    <TextField
                      fullWidth
                      multiline
                      rows={10}
                      placeholder="// Write your solution code here..."
                      value={solutionCode}
                      onChange={(e) => setSolutionCode(e.target.value)}
                      slotProps={{
                        input: {
                          sx: { fontFamily: 'monospace', fontSize: '0.85rem', color: '#f8fafc', bgcolor: '#020617' },
                        },
                      }}
                    />
                  </div>

                  <div className="pt-2 flex justify-end">
                    <Button
                      variant="contained"
                      color="success"
                      startIcon={<SendIcon />}
                      onClick={() => setConfirmSubmitOpen(true)}
                      sx={{ py: 1.2, px: 3, fontWeight: 700, textTransform: 'none' }}
                    >
                      Submit Solution Code 🚀
                    </Button>
                  </div>
                </Card>
              </div>
            )}

            {/* FORMAT 3: TEMPLATE PROJECT CHALLENGE ATTEMPT ARENA */}
            {contest.taskType === 'TEMPLATE' && (
              <div className="space-y-6">
                <Card className="bg-[#090d16] border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-5 shadow-xl">
                  <div>
                    <h3 className="text-base font-bold text-white flex items-center gap-2">
                      <WebIcon className="text-purple-400" />
                      Project Challenge Brief & Guidelines
                    </h3>
                    <p className="text-xs text-slate-300 mt-2 whitespace-pre-line leading-relaxed">
                      {contest.templateData?.brief || contest.description}
                    </p>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-300 uppercase mb-1">
                        GitHub Repository URL *
                      </label>
                      <TextField
                        fullWidth
                        size="small"
                        placeholder="https://github.com/username/project-repo"
                        value={repoUrl}
                        onChange={(e) => setRepoUrl(e.target.value)}
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-300 uppercase mb-1">
                        Live Preview / Deployment URL
                      </label>
                      <TextField
                        fullWidth
                        size="small"
                        placeholder="https://my-app.vercel.app"
                        value={liveUrl}
                        onChange={(e) => setLiveUrl(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="pt-2 flex justify-end">
                    <Button
                      variant="contained"
                      color="success"
                      startIcon={<SendIcon />}
                      onClick={() => setConfirmSubmitOpen(true)}
                      sx={{ py: 1.2, px: 3, fontWeight: 700, textTransform: 'none' }}
                    >
                      Submit Project Deliverables 🚀
                    </Button>
                  </div>
                </Card>
              </div>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* STAGE 3: POST-SUBMISSION / RESULTS SUMMARY SCREEN                         */}
        {/* ========================================================================= */}
        {arenaState === 'SUBMITTED' && (
          <div className="space-y-6">
            <Card className="bg-[#090d16] border border-emerald-500/30 rounded-3xl p-8 sm:p-12 text-center shadow-2xl space-y-6">
              <div className="w-16 h-16 mx-auto rounded-3xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center">
                <CheckCircleIcon sx={{ fontSize: 36, color: '#34d399' }} />
              </div>

              <div className="space-y-2">
                <span className="text-xs font-extrabold text-emerald-400 uppercase tracking-widest">
                  COMPETITION COMPLETED
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
                  Submission Received Successfully! 🎉
                </h2>
                <p className="text-xs sm:text-sm text-slate-400 max-w-md mx-auto">
                  You have successfully completed <strong>"{contest.title}"</strong>.
                </p>
              </div>

              {/* Submission Timing & Results Strip */}
              {submissionResult && (
                <div className="p-5 rounded-2xl bg-slate-950/80 border border-slate-800 max-w-xl mx-auto grid grid-cols-2 sm:grid-cols-5 gap-3 text-left">
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">Enrolled On</span>
                    <span className="text-xs font-bold text-slate-300 font-mono mt-0.5 block">
                      {participation?.registeredAt ? new Date(participation.registeredAt).toLocaleDateString() : 'Today'}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">Started At</span>
                    <span className="text-xs font-bold text-indigo-300 font-mono mt-0.5 block">
                      {submissionResult.startedAt ? new Date(submissionResult.startedAt).toLocaleTimeString() : 'N/A'}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">Submitted At</span>
                    <span className="text-xs font-bold text-slate-200 font-mono mt-0.5 block">
                      {submissionResult.submittedAt ? new Date(submissionResult.submittedAt).toLocaleTimeString() : 'N/A'}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">Time Taken</span>
                    <span className="text-xs font-extrabold text-amber-400 font-mono mt-0.5 block">
                      {Math.floor((submissionResult.timeTakenSeconds || 0) / 60)}m {((submissionResult.timeTakenSeconds || 0) % 60).toString().padStart(2, '0')}s
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">Final Score</span>
                    <span className="text-sm font-extrabold text-emerald-400 font-mono mt-0.5 block">
                      {submissionResult.score !== null ? `${submissionResult.score} pts` : '--'}
                    </span>
                  </div>
                </div>
              )}

              {/* 🏆 TOP 3 LEADERBOARD PODIUM */}
              {(submissionResult?.top3 || contest?.top3) && (
                <div className="max-w-2xl mx-auto text-left">
                  <ContestTopRankersPodium
                    top3={submissionResult?.top3 || contest?.top3}
                    myRank={submissionResult?.myRank || contest?.myRank}
                    prizePool={contest.prizePool}
                    contestStatus={contest.status}
                    winner={contest.winner}
                    isWinner={submissionResult?.isWinner || false}
                  />
                </div>
              )}

              {/* Navigation Actions */}
              <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
                <Button
                  variant="outlined"
                  onClick={() => navigate('/dashboard')}
                  sx={{ borderColor: '#334155', color: '#94a3b8', textTransform: 'none', px: 3 }}
                >
                  Return to Dashboard
                </Button>
                <Button
                  variant="contained"
                  color="primary"
                  onClick={() => navigate('/dashboard/my-contests')}
                  sx={{ textTransform: 'none', px: 3, fontWeight: 700 }}
                >
                  View My Contests & Scores 🏆
                </Button>
              </div>
            </Card>
          </div>
        )}

        {/* SUBMISSION CONFIRMATION MODAL */}
        <Dialog
          open={confirmSubmitOpen}
          onClose={submitting ? undefined : () => setConfirmSubmitOpen(false)}
          maxWidth="xs"
          fullWidth
          slotProps={{
            paper: {
              sx: {
                backgroundColor: '#0f172a',
                border: '1px solid rgba(99, 102, 241, 0.3)',
                borderRadius: '20px',
                p: 1,
              },
            },
          }}
        >
          <DialogTitle sx={{ p: 2.5, pb: 1, color: '#ffffff', fontWeight: 800 }}>
            Submit Contest Answers?
          </DialogTitle>
          <DialogContent sx={{ p: 2.5, pt: 1 }} className="text-xs text-slate-300 space-y-2">
            <p>
              Are you ready to submit your answers for <strong>"{contest.title}"</strong>?
            </p>
            {contest.taskType === 'QUIZ' && (
              <p className="text-[11px] text-indigo-300">
                You have answered <strong>{answeredCount}</strong> out of <strong>{quizQuestions.length}</strong> questions.
              </p>
            )}
            <p className="text-[11px] text-slate-400">
              Once submitted, your responses cannot be modified.
            </p>
          </DialogContent>
          <DialogActions sx={{ p: 2.5, pt: 1, gap: 1 }}>
            <Button
              onClick={() => setConfirmSubmitOpen(false)}
              variant="outlined"
              disabled={submitting}
              sx={{ borderColor: '#334155', color: '#94a3b8', fontSize: '0.8rem', textTransform: 'none' }}
            >
              Review More
            </Button>
            <Button
              onClick={handleFinalSubmit}
              variant="contained"
              color="success"
              disabled={submitting}
              sx={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'none', px: 2.5 }}
            >
              {submitting ? <CircularProgress size={16} color="inherit" /> : 'Confirm & Submit 🚀'}
            </Button>
          </DialogActions>
        </Dialog>
      </div>
    </StudentLayout>
  );
};

export default StudentContestArenaPage;
