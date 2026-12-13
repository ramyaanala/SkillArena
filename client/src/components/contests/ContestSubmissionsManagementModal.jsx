import React, { useState, useEffect, useCallback } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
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
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import GroupsIcon from '@mui/icons-material/Groups';
import AssignmentTurnedInIcon from '@mui/icons-material/AssignmentTurnedIn';
import HourglassEmptyIcon from '@mui/icons-material/HourglassEmpty';
import MonetizationOnIcon from '@mui/icons-material/MonetizationOn';
import VisibilityIcon from '@mui/icons-material/Visibility';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import LaunchIcon from '@mui/icons-material/Launch';
import RefreshIcon from '@mui/icons-material/Refresh';
import { contestAPI } from '../../services/api';
import { useSnackbar } from '../../context/SnackbarContext';

const ContestSubmissionsManagementModal = ({ open, onClose, contestId }) => {
  const { showInfo, showError } = useSnackbar();

  const [contest, setContest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedParticipantForInspect, setSelectedParticipantForInspect] = useState(null);

  const fetchDetails = useCallback(async () => {
    if (!contestId) return;
    try {
      setLoading(true);
      const res = await contestAPI.getContestById(contestId);
      if (res.data && res.data.success) {
        setContest(res.data.contest);
      }
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to load submissions and registrations');
    } finally {
      setLoading(false);
    }
  }, [contestId, showError]);

  useEffect(() => {
    if (!open || !contestId) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await contestAPI.getContestById(contestId);
        if (!cancelled && res.data && res.data.success) {
          setContest(res.data.contest);
        }
      } catch (err) {
        if (!cancelled) {
          showError(err.response?.data?.message || 'Failed to load submissions and registrations');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, contestId, showError]);

  if (!open) return null;

  const participants = contest?.participants || [];
  const totalRegistered = participants.length;
  const totalSubmitted = participants.filter((p) => p.status === 'SUBMITTED').length;
  const pendingAttempts = totalRegistered - totalSubmitted;
  const totalFeesCollected = totalRegistered * (contest?.entryFee || 0);

  return (
    <>
      <Dialog
        open={open}
        onClose={onClose}
        maxWidth="lg"
        fullWidth
        slotProps={{
          paper: {
            sx: {
              backgroundColor: '#090d16',
              border: '1px solid rgba(99, 102, 241, 0.3)',
              borderRadius: '24px',
              p: 1,
              color: '#f8fafc',
              minHeight: '600px',
            },
          },
        }}
      >
        <DialogTitle sx={{ p: 3, pb: 1.5 }}>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-2xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center flex-shrink-0">
                <GroupsIcon sx={{ color: '#818cf8', fontSize: 22 }} />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <span className="text-[11px] font-bold text-indigo-400 uppercase tracking-wider">
                    Super Admin Console
                  </span>
                  <span className="text-slate-600">/</span>
                  <span className="text-[11px] text-slate-400 font-mono">
                    Registrations & Submissions Management
                  </span>
                </div>
                <Typography variant="h6" className="font-extrabold text-white text-lg">
                  {contest?.title || 'Contest Details'}
                </Typography>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <IconButton onClick={fetchDetails} sx={{ color: '#94a3b8' }}>
                <RefreshIcon sx={{ fontSize: 18 }} />
              </IconButton>
              <IconButton onClick={onClose} sx={{ color: '#94a3b8' }}>
                <CloseIcon />
              </IconButton>
            </div>
          </div>
        </DialogTitle>

        <DialogContent sx={{ p: 3, pt: 1 }} className="space-y-5">
          {loading ? (
            <div className="p-16 flex flex-col items-center justify-center space-y-3">
              <CircularProgress size={36} sx={{ color: '#6366f1' }} />
              <p className="text-sm text-slate-400">Loading registrations & submissions data...</p>
            </div>
          ) : (
            <>
              {/* 1. TOP SUMMARY KPI STRIP */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-1">
                  <span className="text-[10px] uppercase font-bold text-slate-400 flex items-center justify-between">
                    Total Registered
                    <GroupsIcon sx={{ fontSize: 14, color: '#818cf8' }} />
                  </span>
                  <p className="text-xl font-extrabold text-white font-mono">{totalRegistered}</p>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-1">
                  <span className="text-[10px] uppercase font-bold text-slate-400 flex items-center justify-between">
                    Submissions Received
                    <AssignmentTurnedInIcon sx={{ fontSize: 14, color: '#34d399' }} />
                  </span>
                  <p className="text-xl font-extrabold text-emerald-400 font-mono">{totalSubmitted}</p>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-1">
                  <span className="text-[10px] uppercase font-bold text-slate-400 flex items-center justify-between">
                    Pending Attempts
                    <HourglassEmptyIcon sx={{ fontSize: 14, color: '#f59e0b' }} />
                  </span>
                  <p className="text-xl font-extrabold text-amber-400 font-mono">{pendingAttempts}</p>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-1">
                  <span className="text-[10px] uppercase font-bold text-slate-400 flex items-center justify-between">
                    Fees Collected
                    <MonetizationOnIcon sx={{ fontSize: 14, color: '#38bdf8' }} />
                  </span>
                  <p className="text-xl font-extrabold text-sky-400 font-mono">₹{totalFeesCollected}</p>
                </div>
              </div>

              {/* 2. PARTICIPANTS & SUBMISSIONS TABLE */}
              {participants.length > 0 ? (
                <TableContainer className="rounded-2xl border border-slate-800 overflow-x-auto bg-slate-950/60">
                  <Table size="small">
                    <TableHead sx={{ backgroundColor: '#020617' }}>
                      <TableRow>
                        <TableCell sx={{ color: '#94a3b8', fontSize: '0.75rem', fontWeight: 700, borderColor: '#1e293b' }}>
                          STUDENT NAME & EMAIL
                        </TableCell>
                        <TableCell sx={{ color: '#94a3b8', fontSize: '0.75rem', fontWeight: 700, borderColor: '#1e293b' }}>
                          REGISTERED ON
                        </TableCell>
                        <TableCell sx={{ color: '#94a3b8', fontSize: '0.75rem', fontWeight: 700, borderColor: '#1e293b' }}>
                          STATUS
                        </TableCell>
                        <TableCell sx={{ color: '#94a3b8', fontSize: '0.75rem', fontWeight: 700, borderColor: '#1e293b' }}>
                          SUBMITTED AT
                        </TableCell>
                        <TableCell sx={{ color: '#94a3b8', fontSize: '0.75rem', fontWeight: 700, borderColor: '#1e293b' }}>
                          SCORE
                        </TableCell>
                        <TableCell align="right" sx={{ color: '#94a3b8', fontSize: '0.75rem', fontWeight: 700, borderColor: '#1e293b' }}>
                          SUBMISSION ACTION
                        </TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {participants.map((p, pIndex) => (
                        <TableRow
                          key={pIndex}
                          sx={{
                            borderColor: '#1e293b',
                            '&:hover': { backgroundColor: 'rgba(30, 41, 59, 0.4)' },
                          }}
                        >
                          <TableCell sx={{ borderColor: '#1e293b', py: 1.5 }}>
                            <div className="flex items-center space-x-2.5">
                              <Avatar sx={{ width: 28, height: 28, bgcolor: '#6366f1', fontSize: '0.7rem', fontWeight: 'bold' }}>
                                {p.user?.name?.charAt(0) || 'S'}
                              </Avatar>
                              <div>
                                <p className="text-xs font-bold text-white">{p.user?.name || 'Student'}</p>
                                <p className="text-[10px] text-slate-400 font-mono">{p.user?.email || 'N/A'}</p>
                              </div>
                            </div>
                          </TableCell>

                          <TableCell sx={{ borderColor: '#1e293b', fontSize: '0.75rem', color: '#cbd5e1' }}>
                            {p.registeredAt ? new Date(p.registeredAt).toLocaleString() : 'N/A'}
                          </TableCell>

                          <TableCell sx={{ borderColor: '#1e293b' }}>
                            <Chip
                              label={p.status || 'REGISTERED'}
                              size="small"
                              color={p.status === 'SUBMITTED' ? 'success' : 'default'}
                              sx={{ height: 20, fontSize: '0.65rem', fontWeight: 700 }}
                            />
                          </TableCell>

                          <TableCell sx={{ borderColor: '#1e293b', fontSize: '0.75rem', color: '#94a3b8' }}>
                            {p.submittedAt ? new Date(p.submittedAt).toLocaleTimeString() : '--'}
                          </TableCell>

                          <TableCell sx={{ borderColor: '#1e293b', fontMono: true, fontWeight: 'bold', color: '#34d399' }}>
                            {p.score !== null ? `${p.score} pts` : '--'}
                          </TableCell>

                          <TableCell align="right" sx={{ borderColor: '#1e293b' }}>
                            {p.status === 'SUBMITTED' ? (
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
                                  py: 0.4,
                                  px: 1.75,
                                  borderRadius: '8px',
                                  boxShadow: '0 2px 8px rgba(99, 102, 241, 0.3)',
                                }}
                              >
                                Inspect Submission
                              </Button>
                            ) : (
                              <span className="text-[11px] text-slate-500 italic">Attempt pending</span>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              ) : (
                <div className="p-12 rounded-2xl bg-slate-950/60 border border-slate-800 text-center space-y-2">
                  <GroupsIcon sx={{ fontSize: 40, color: '#64748b' }} />
                  <p className="text-sm font-semibold text-slate-300">No students registered yet</p>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    When students join this competition from their dashboard, their registration records and completed submissions will appear here.
                  </p>
                </div>
              )}
            </>
          )}
        </DialogContent>

        <DialogActions sx={{ p: 2.5, pt: 1 }}>
          <Button
            onClick={onClose}
            variant="outlined"
            sx={{ borderColor: '#334155', color: '#94a3b8', textTransform: 'none', fontSize: '0.8rem' }}
          >
            Close
          </Button>
        </DialogActions>
      </Dialog>

      {/* ========================================================================= */}
      {/* 3. DETAILED SUBMISSION INSPECTOR MODAL                                    */}
      {/* ========================================================================= */}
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
                    {selectedParticipantForInspect.user?.name || 'Student'}'s Submission Details
                  </Typography>
                  <Typography variant="caption" className="text-slate-400 font-mono">
                    {selectedParticipantForInspect.user?.email} • Submitted at{' '}
                    {selectedParticipantForInspect.submittedAt
                      ? new Date(selectedParticipantForInspect.submittedAt).toLocaleString()
                      : 'N/A'}
                  </Typography>
                </div>
              </div>
              <IconButton onClick={() => setSelectedParticipantForInspect(null)} sx={{ color: '#94a3b8' }}>
                <CloseIcon />
              </IconButton>
            </div>
          </DialogTitle>

          <DialogContent sx={{ p: 3, pt: 1 }} className="space-y-4 max-h-[70vh] overflow-y-auto">
            {/* Score & Format Header */}
            <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Competition</span>
                <span className="text-sm font-bold text-white">{contest?.title}</span>
              </div>

              <div className="text-right">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Score Earned</span>
                <span className="text-base font-extrabold text-emerald-400 font-mono">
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
                        <span className="font-bold text-white">Question #{qIdx + 1}: {q.questionText}</span>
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
    </>
  );
};

export default ContestSubmissionsManagementModal;
