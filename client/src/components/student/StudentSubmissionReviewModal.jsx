import React from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  IconButton,
  Typography,
  Chip,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import TimerIcon from '@mui/icons-material/Timer';
import QuizIcon from '@mui/icons-material/Quiz';
import CodeIcon from '@mui/icons-material/Code';
import WebIcon from '@mui/icons-material/Web';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import LaunchIcon from '@mui/icons-material/Launch';
import { useSnackbar } from '../../context/SnackbarContext';
import ContestTopRankersPodium from './ContestTopRankersPodium';

// Helper to format seconds into "Xm Ys" (e.g. 4m 32s)
const formatDuration = (totalSeconds) => {
  if (totalSeconds === undefined || totalSeconds === null || isNaN(totalSeconds)) return '--';
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  if (mins === 0) return `${secs}s`;
  return `${mins}m ${secs.toString().padStart(2, '0')}s`;
};

const StudentSubmissionReviewModal = ({ open, onClose, contest }) => {
  const { showInfo } = useSnackbar();

  if (!open || !contest) return null;

  const getTaskIcon = (type) => {
    switch (type) {
      case 'CODING':
        return <CodeIcon sx={{ fontSize: 18, color: '#818cf8' }} />;
      case 'QUIZ':
        return <QuizIcon sx={{ fontSize: 18, color: '#34d399' }} />;
      default:
        return <WebIcon sx={{ fontSize: 18, color: '#c084fc' }} />;
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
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
            <div className="w-10 h-10 rounded-2xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center flex-shrink-0">
              {getTaskIcon(contest.taskType)}
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider">
                  Submission & Performance Review
                </span>
                <span className="text-slate-600">/</span>
                <span className="text-[11px] text-slate-400 font-mono">{contest.taskType} Arena</span>
              </div>
              <Typography variant="h6" className="font-extrabold text-white text-base">
                {contest.title}
              </Typography>
            </div>
          </div>
          <IconButton onClick={onClose} sx={{ color: '#94a3b8' }}>
            <CloseIcon />
          </IconButton>
        </div>
      </DialogTitle>

      <DialogContent sx={{ p: 3, pt: 1 }} className="space-y-5 max-h-[70vh] overflow-y-auto">
        {/* 🏆 WINNER CELEBRATION BANNER (ONLY IF CONTEST IS OFFICIALLY SETTLED & THIS STUDENT WON) */}
        {(contest.contestStatus === 'SETTLED' || contest.status === 'SETTLED') && contest.isWinner && (contest.prizePool > 0) && (
          <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/25 via-emerald-500/20 to-amber-500/25 border border-amber-400/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-[0_0_25px_rgba(245,158,11,0.25)]">
            <div className="flex items-center space-x-3">
              <div className="w-11 h-11 rounded-2xl bg-amber-500/30 border border-amber-400 flex items-center justify-center text-2xl flex-shrink-0 shadow-md">
                👑
              </div>
              <div>
                <span className="text-[10px] uppercase font-extrabold text-amber-400 tracking-wider block">
                  OFFICIAL COMPETITION CHAMPION
                </span>
                <h4 className="text-sm font-extrabold text-white">
                  🎉 Congratulations! You Won 1st Place!
                </h4>
                <p className="text-xs text-slate-200">
                  You achieved 1st place in this challenge! Your prize of{' '}
                  <strong className="text-emerald-300 font-mono">₹{contest.prizePool.toLocaleString('en-IN')}</strong> has been sent directly to your original payment method in Razorpay (UPI / Card).
                </p>
              </div>
            </div>

            <div className="px-4 py-2 rounded-xl bg-emerald-950/80 border border-emerald-400 text-emerald-300 font-extrabold font-mono text-sm self-end sm:self-auto shadow-lg flex items-center gap-1.5">
              <EmojiEventsIcon sx={{ fontSize: 18, color: '#34d399' }} />
              <span>+ ₹{contest.prizePool.toLocaleString('en-IN')} Sent to Razorpay</span>
            </div>
          </div>
        )}

        {/* Score & Time Summary Banner */}
        <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Enrolled On</span>
            <span className="font-bold text-slate-300 font-mono mt-0.5 block">
              {contest.registeredAt ? new Date(contest.registeredAt).toLocaleString() : 'N/A'}
            </span>
          </div>

          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Started At</span>
            <span className="font-bold text-indigo-300 font-mono mt-0.5 block">
              {contest.startedAt ? new Date(contest.startedAt).toLocaleTimeString() : 'N/A'}
            </span>
          </div>

          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Submitted At</span>
            <span className="font-bold text-slate-200 font-mono mt-0.5 block">
              {contest.submittedAt ? new Date(contest.submittedAt).toLocaleTimeString() : 'N/A'}
            </span>
          </div>

          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Time Taken</span>
            <span className="text-sm font-extrabold text-amber-400 font-mono flex items-center gap-1 mt-0.5">
              <TimerIcon sx={{ fontSize: 15 }} />
              {formatDuration(contest.timeTakenSeconds)}
            </span>
          </div>

          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Final Score</span>
            <span className="text-base font-extrabold text-emerald-400 font-mono mt-0.5 block">
              {contest.score !== null ? `${contest.score} pts` : '--'}
            </span>
          </div>
        </div>

        {/* 🏆 TOP 3 LEADERBOARD PODIUM */}
        {contest.top3 && contest.top3.length > 0 && (
          <ContestTopRankersPodium
            top3={contest.top3}
            myRank={contest.myRank}
            prizePool={contest.prizePool}
            contestStatus={contest.contestStatus || contest.status || 'RUNNING'}
            winner={contest.winner}
            isWinner={contest.isWinner}
          />
        )}

        {/* 1. QUIZ ANSWERS BREAKDOWN */}
        {contest.taskType === 'QUIZ' && (
          <div className="space-y-4">
            <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
              Your Answers & Questions Breakdown
            </h4>

            {(contest.quizData || []).map((q, qIdx) => {
              const studentAnswerIdx = contest.submissionData?.answers?.[qIdx];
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
                              (Your Choice)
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

        {/* 2. CODING SOLUTION BREAKDOWN */}
        {contest.taskType === 'CODING' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                Your Submitted Solution Code ({contest.submissionData?.language || 'JavaScript'})
              </h4>
              <Button
                size="small"
                startIcon={<ContentCopyIcon sx={{ fontSize: 13 }} />}
                onClick={() => {
                  navigator.clipboard.writeText(contest.submissionData?.solutionCode || '');
                  showInfo('Code copied to clipboard!');
                }}
                sx={{ fontSize: '0.7rem', textTransform: 'none', color: '#818cf8' }}
              >
                Copy Code
              </Button>
            </div>

            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 overflow-x-auto">
              <pre className="text-xs font-mono text-emerald-300 whitespace-pre-wrap">
                {contest.submissionData?.solutionCode || '// No code submitted'}
              </pre>
            </div>

            {contest.submissionData?.notes && (
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300">
                <strong className="text-slate-400 block uppercase text-[10px]">Your Notes</strong>
                <p className="mt-1">{contest.submissionData.notes}</p>
              </div>
            )}
          </div>
        )}

        {/* 3. TEMPLATE DELIVERABLES BREAKDOWN */}
        {contest.taskType === 'TEMPLATE' && (
          <div className="space-y-4">
            <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
              Your Submitted Deliverables & Links
            </h4>

            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3 text-xs">
              {contest.submissionData?.repoUrl && (
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">GitHub Repository:</span>
                  <a
                    href={contest.submissionData.repoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-indigo-400 hover:text-indigo-300 font-mono font-bold flex items-center gap-1"
                  >
                    {contest.submissionData.repoUrl}
                    <LaunchIcon sx={{ fontSize: 14 }} />
                  </a>
                </div>
              )}

              {contest.submissionData?.liveUrl && (
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Live Preview URL:</span>
                  <a
                    href={contest.submissionData.liveUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-emerald-400 hover:text-emerald-300 font-mono font-bold flex items-center gap-1"
                  >
                    {contest.submissionData.liveUrl}
                    <LaunchIcon sx={{ fontSize: 14 }} />
                  </a>
                </div>
              )}

              {contest.submissionData?.notes && (
                <div className="pt-2 border-t border-slate-800">
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Notes / Description</span>
                  <p className="text-slate-300 mt-1">{contest.submissionData.notes}</p>
                </div>
              )}
            </div>
          </div>
        )}
      </DialogContent>

      <DialogActions sx={{ p: 2.5, pt: 1 }}>
        <Button
          onClick={onClose}
          variant="contained"
          sx={{ textTransform: 'none', px: 3, fontSize: '0.8rem' }}
        >
          Close Review
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default StudentSubmissionReviewModal;
