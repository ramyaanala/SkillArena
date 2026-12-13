import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Card,
  CardContent,
  Tabs,
  Tab,
  Button,
  IconButton,
  TextField,
  Chip,
  CircularProgress,
  Radio,
  RadioGroup,
  FormControlLabel,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  Tooltip,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import QuizIcon from '@mui/icons-material/Quiz';
import CodeIcon from '@mui/icons-material/Code';
import WebIcon from '@mui/icons-material/Web';
import AddCircleIcon from '@mui/icons-material/AddCircle';
import DeleteIcon from '@mui/icons-material/Delete';
import SaveIcon from '@mui/icons-material/Save';
import PublishIcon from '@mui/icons-material/Publish';
import EditIcon from '@mui/icons-material/Edit';
import SettingsIcon from '@mui/icons-material/Settings';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import TimerIcon from '@mui/icons-material/Timer';
import GroupsIcon from '@mui/icons-material/Groups';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import LockIcon from '@mui/icons-material/Lock';
import { contestAPI, superAdminAPI } from '../../services/api';
import { useSnackbar } from '../../context/SnackbarContext';
import { useAuth } from '../../context/AuthContext';

const ContestDetailManagement = ({ contestId, onBack, onContestUpdated }) => {
  const { isSuperAdmin } = useAuth();
  const { showSuccess, showError } = useSnackbar();
  const navigate = useNavigate();

  const [contest, setContest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState(0);

  // Editable Basic Info State
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [entryFee, setEntryFee] = useState(0);
  const [prizePool, setPrizePool] = useState(0);
  const [minEntries, setMinEntries] = useState(5);
  const [maxEntries, setMaxEntries] = useState(50);
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [startTime, setStartTime] = useState('');
  const [assignedAdmin, setAssignedAdmin] = useState('');

  // Host Admins list for Super Admin assignment
  const [adminsList, setAdminsList] = useState([]);

  // Editable Task Content: Quiz
  const [quizQuestions, setQuizQuestions] = useState([]);

  // Editable Task Content: Coding
  const [codingProblem, setCodingProblem] = useState({
    problemStatement: '',
    constraints: '',
    sampleInput: '',
    sampleOutput: '',
    starterCode: '',
  });

  // Editable Task Content: Template
  const [templateChallenge, setTemplateChallenge] = useState({
    brief: '',
    deliverables: '',
    templateZipUrl: '',
    submissionInstructions: '',
  });

  // Delete dialog
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Load Host Admins for Super Admin
  useEffect(() => {
    if (isSuperAdmin) {
      superAdminAPI
        .getAdmins()
        .then((res) => {
          if (res.data?.admins) {
            setAdminsList(res.data.admins);
          }
        })
        .catch((err) => console.warn('Could not load admins list:', err));
    }
  }, [isSuperAdmin]);

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else {
      navigate('/super-admin/contests');
    }
  };

  const formatToLocalDateTimeInput = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
    return date.toISOString().slice(0, 16);
  };

  useEffect(() => {
    if (!contestId) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await contestAPI.getContestById(contestId);
        if (!cancelled && res.data && res.data.success) {
          const c = res.data.contest;
          setContest(c);
          setTitle(c.title || '');
          setDescription(c.description || '');
          setEntryFee(c.entryFee || 0);
          setPrizePool(c.prizePool || 0);
          setMinEntries(c.minEntries || 5);
          setMaxEntries(c.maxEntries || 50);
          setDurationMinutes(c.durationMinutes || 60);
          setStartTime(formatToLocalDateTimeInput(c.startTime));

          const currentAssigned =
            c.assignedAdmin?._id ||
            c.assignedAdmin?.id ||
            c.assignedAdmin ||
            (Array.isArray(c.assignedAdmins) && (c.assignedAdmins[0]?._id || c.assignedAdmins[0])) ||
            '';
          setAssignedAdmin(currentAssigned);

          setQuizQuestions(c.quizData || []);
          setCodingProblem(
            c.codingData || {
              problemStatement: '',
              constraints: '',
              sampleInput: '',
              sampleOutput: '',
              starterCode: '',
            }
          );
          setTemplateChallenge({
            brief: c.templateData?.brief || '',
            deliverables: (c.templateData?.deliverables || []).join(', '),
            templateZipUrl: c.templateData?.templateZipUrl || '',
            submissionInstructions: c.templateData?.submissionInstructions || '',
          });
        }
      } catch (err) {
        if (!cancelled) {
          showError(err.response?.data?.message || 'Failed to load contest details');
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
  }, [contestId, showError]);

  // Validation: Check whether required task content is added before allowing publish
  const isContentReadyToPublish = () => {
    if (!contest) return false;
    if (contest.taskType === 'QUIZ') {
      return (
        quizQuestions.length > 0 &&
        quizQuestions.every(
          (q) => q.questionText?.trim() && q.options?.every((opt) => opt?.trim())
        )
      );
    }
    if (contest.taskType === 'CODING') {
      return Boolean(codingProblem.problemStatement?.trim());
    }
    if (contest.taskType === 'TEMPLATE') {
      return Boolean(templateChallenge.brief?.trim());
    }
    return true;
  };

  // Quiz: Add new question
  const handleAddQuizQuestion = () => {
    setQuizQuestions((prev) => [
      ...prev,
      {
        questionText: '',
        options: ['', '', '', ''],
        correctOptionIndex: 0,
        points: 10,
      },
    ]);
  };

  // Quiz: Remove question
  const handleRemoveQuizQuestion = (qIndex) => {
    setQuizQuestions((prev) => prev.filter((_, i) => i !== qIndex));
  };

  // Quiz: Update question text
  const handleQuizQuestionTextChange = (qIndex, val) => {
    setQuizQuestions((prev) => {
      const updated = [...prev];
      updated[qIndex].questionText = val;
      return updated;
    });
  };

  // Quiz: Update option text
  const handleQuizOptionChange = (qIndex, optIndex, val) => {
    setQuizQuestions((prev) => {
      const updated = [...prev];
      updated[qIndex].options[optIndex] = val;
      return updated;
    });
  };

  // Quiz: Update correct option
  const handleQuizCorrectOptionChange = (qIndex, optIndex) => {
    setQuizQuestions((prev) => {
      const updated = [...prev];
      updated[qIndex].correctOptionIndex = optIndex;
      return updated;
    });
  };

  // Save All Changes (Task Content & Basic Details)
  const handleSaveChanges = async (silenceSuccess = false) => {
    try {
      setSaving(true);
      const payload = {
        title: title.trim(),
        description: description.trim(),
        entryFee: Number(entryFee),
        prizePool: Number(prizePool),
        minEntries: Number(minEntries),
        maxEntries: Number(maxEntries),
        durationMinutes: Number(durationMinutes),
        startTime: startTime ? new Date(startTime).toISOString() : new Date().toISOString(),
        assignedAdmin: assignedAdmin || undefined,
        assignedAdmins: assignedAdmin ? [assignedAdmin] : [],
        quizData: contest.taskType === 'QUIZ' ? quizQuestions : [],
        codingData: contest.taskType === 'CODING' ? codingProblem : {},
        templateData:
          contest.taskType === 'TEMPLATE'
            ? {
                ...templateChallenge,
                deliverables: templateChallenge.deliverables
                  .split(',')
                  .map((d) => d.trim())
                  .filter(Boolean),
              }
            : {},
      };

      const res = await contestAPI.updateContest(contestId, payload);
      if (res.data && res.data.success) {
        if (!silenceSuccess) showSuccess(res.data.message);
        setContest(res.data.contest);
        if (onContestUpdated) onContestUpdated(res.data.contest);
        return true;
      }
      return false;
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to save changes');
      return false;
    } finally {
      setSaving(false);
    }
  };

  // Publish / Release to students (Enforcing data-added check)
  const handlePublishClick = async () => {
    if (!isContentReadyToPublish()) {
      showError(
        contest.taskType === 'QUIZ'
          ? 'Cannot publish empty quiz! Please add at least 1 complete question with 4 options first.'
          : contest.taskType === 'CODING'
          ? 'Cannot publish coding challenge without a problem statement! Please enter the problem statement first.'
          : 'Cannot publish template contest without a project brief! Please fill out the project brief first.'
      );
      return;
    }

    const saved = await handleSaveChanges(true);
    if (!saved) return;

    try {
      const res = await contestAPI.publishContest(contestId);
      if (res.data && res.data.success) {
        showSuccess(res.data.message);
        setContest(res.data.contest);
        if (onContestUpdated) onContestUpdated(res.data.contest);
      }
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to update publish status');
    }
  };

  // Delete Contest
  const handleDeleteContest = async () => {
    try {
      setDeleting(true);
      const res = await contestAPI.deleteContest(contestId);
      if (res.data && res.data.success) {
        showSuccess(res.data.message);
        handleBack();
      }
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to delete contest');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="p-16 flex flex-col items-center justify-center space-y-3">
        <CircularProgress size={36} sx={{ color: '#6366f1' }} />
        <p className="text-sm text-slate-400">Loading contest management console...</p>
      </div>
    );
  }

  if (!contest) {
    return (
      <div className="p-12 rounded-2xl bg-slate-900 border border-slate-800 text-center space-y-3">
        <p className="text-white font-bold">Contest not found</p>
        <Button onClick={handleBack} startIcon={<ArrowBackIcon />}>
          Back to All Contests
        </Button>
      </div>
    );
  }

  const isPublished = contest.status === 'PUBLISHED';
  const readyToPublish = isContentReadyToPublish();

  return (
    <div className="space-y-6">
      {/* 1. STATUS ADVISORY BANNER */}
      {!isPublished ? (
        <Alert
          severity={readyToPublish ? 'info' : 'warning'}
          icon={readyToPublish ? <CheckCircleIcon /> : <WarningAmberIcon />}
          sx={{
            backgroundColor: readyToPublish ? 'rgba(99, 102, 241, 0.1)' : 'rgba(245, 158, 11, 0.1)',
            color: readyToPublish ? '#c7d2fe' : '#fde68a',
            border: `1px solid ${readyToPublish ? 'rgba(99, 102, 241, 0.3)' : 'rgba(245, 158, 11, 0.3)'}`,
            borderRadius: '16px',
            fontSize: '0.85rem',
            alignItems: 'center',
          }}
        >
          {readyToPublish ? (
            <span>
              <strong>Ready to Publish:</strong> Task content is filled in. Click <strong>"Publish to Students 🚀"</strong> below to release.
            </span>
          ) : (
            <span>
              <strong>Draft Contest (Not Released):</strong> Add and save the {contest.taskType === 'QUIZ' ? 'quiz questions' : contest.taskType === 'CODING' ? 'problem statement' : 'template brief'} below to unlock publishing.
            </span>
          )}
        </Alert>
      ) : (
        <Alert
          severity="success"
          icon={<CheckCircleIcon />}
          sx={{
            backgroundColor: 'rgba(16, 185, 129, 0.1)',
            color: '#a7f3d0',
            border: '1px solid rgba(16, 185, 129, 0.3)',
            borderRadius: '16px',
            fontSize: '0.85rem',
            alignItems: 'center',
          }}
        >
          <strong>Contest Live & Released:</strong> Currently active on the Student Portal.
        </Alert>
      )}

      {/* 2. TOP HEADER & BREADCRUMB */}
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
                  Contests Management
                </span>
                <span className="text-slate-600">/</span>
                <span className="text-[11px] text-slate-400 font-mono">ID: {contest._id}</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-white">{contest.title}</h2>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outlined"
              color="secondary"
              startIcon={<GroupsIcon sx={{ fontSize: 16 }} />}
              onClick={() => navigate(`/super-admin/contests/${contest._id}/submissions`)}
              sx={{
                fontSize: '0.8rem',
                fontWeight: 700,
                textTransform: 'none',
                px: 2,
                borderRadius: '10px',
                borderColor: 'rgba(99, 102, 241, 0.4)',
                color: '#a5b4fc',
                backgroundColor: 'rgba(99, 102, 241, 0.1)',
                '&:hover': { backgroundColor: 'rgba(99, 102, 241, 0.25)', borderColor: '#818cf8', color: '#ffffff' },
              }}
            >
              Submissions & Times ({contest.currentEntries || 0})
            </Button>

            {isSuperAdmin ? (
              <>
                <Tooltip
                  title={
                    !readyToPublish && !isPublished
                      ? 'Add questions / task content before publishing'
                      : ''
                  }
                >
                  <span>
                    <Button
                      variant={isPublished ? 'outlined' : 'contained'}
                      color={isPublished ? 'warning' : 'success'}
                      startIcon={<PublishIcon />}
                      onClick={handlePublishClick}
                      disabled={!readyToPublish && !isPublished}
                      sx={{
                        fontSize: '0.8rem',
                        fontWeight: 700,
                        textTransform: 'none',
                        px: 2.5,
                        opacity: !readyToPublish && !isPublished ? 0.6 : 1,
                      }}
                    >
                      {isPublished ? 'Unpublish (Revert to Draft)' : 'Publish to Students 🚀'}
                    </Button>
                  </span>
                </Tooltip>

                <Button
                  variant="contained"
                  color="primary"
                  startIcon={<SaveIcon />}
                  onClick={() => handleSaveChanges(false)}
                  disabled={saving}
                  sx={{
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    textTransform: 'none',
                    px: 2.5,
                    boxShadow: '0 4px 14px rgba(99, 102, 241, 0.4)',
                  }}
                >
                  {saving ? <CircularProgress size={18} color="inherit" /> : 'Save Changes'}
                </Button>

                <IconButton
                  onClick={() => setDeleteDialogOpen(true)}
                  sx={{ color: '#ef4444', backgroundColor: 'rgba(239, 68, 68, 0.1)' }}
                >
                  <DeleteIcon sx={{ fontSize: 18 }} />
                </IconButton>
              </>
            ) : (
              <Chip
                icon={<LockIcon sx={{ fontSize: 13 }} />}
                label="View-Only Mode (Super Admin Configured)"
                size="small"
                sx={{
                  backgroundColor: 'rgba(51, 65, 85, 0.6)',
                  color: '#94a3b8',
                  fontSize: '0.72rem',
                  fontWeight: 600,
                  border: '1px solid #334155',
                }}
              />
            )}
          </div>
        </div>

        {/* Quick Info Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-6 gap-3 pt-2 border-t border-slate-800 text-xs">
          <div>
            <span className="text-slate-500 block">Task Format</span>
            <span className="font-bold text-indigo-400 flex items-center gap-1 mt-0.5">
              {contest.taskType === 'QUIZ' && <QuizIcon sx={{ fontSize: 14 }} />}
              {contest.taskType === 'CODING' && <CodeIcon sx={{ fontSize: 14 }} />}
              {contest.taskType === 'TEMPLATE' && <WebIcon sx={{ fontSize: 14 }} />}
              {contest.taskType}
            </span>
          </div>

          <div>
            <span className="text-slate-500 block">Status</span>
            <Chip
              label={contest.status}
              size="small"
              color={isPublished ? 'success' : 'default'}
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
            <span className="font-bold text-emerald-400 font-mono mt-0.5 block">
              ₹{contest.prizePool}
            </span>
          </div>

          <div>
            <span className="text-slate-500 block">Allowed Time</span>
            <span className="font-bold text-amber-400 font-mono mt-0.5 flex items-center gap-1">
              <TimerIcon sx={{ fontSize: 13 }} />
              {contest.durationMinutes || 60} Mins
            </span>
          </div>

          <div>
            <span className="text-slate-500 block">Student Entries</span>
            <span className="font-bold text-indigo-300 font-mono mt-0.5 flex items-center gap-1">
              <GroupsIcon sx={{ fontSize: 13 }} />
              {contest.currentEntries || 0} / {contest.minEntries} min
            </span>
          </div>
        </div>
      </div>

      {/* 3. MANAGEMENT TABS */}
      <Card className="bg-[#090d16] border border-slate-800 rounded-2xl shadow-xl">
        <div className="border-b border-slate-800 px-4">
          <Tabs
            value={activeTab}
            onChange={(e, val) => setActiveTab(val)}
            textColor="primary"
            indicatorColor="primary"
            sx={{
              '& .MuiTab-root': {
                color: '#94a3b8',
                fontSize: '0.85rem',
                fontWeight: 700,
                textTransform: 'none',
                py: 2,
              },
              '& .Mui-selected': {
                color: '#818cf8',
              },
            }}
          >
            <Tab
              icon={<EditIcon sx={{ fontSize: 16 }} />}
              iconPosition="start"
              label={
                contest.taskType === 'QUIZ'
                  ? `Quiz Questions (${quizQuestions.length})`
                  : contest.taskType === 'CODING'
                  ? 'Coding Problem Details'
                  : 'Template Challenge Details'
              }
            />
            <Tab
              icon={<SettingsIcon sx={{ fontSize: 16 }} />}
              iconPosition="start"
              label="Basic Settings & Financials"
            />
          </Tabs>
        </div>

        <CardContent className="p-6">
          {/* TAB 1: TASK CONTENT EDITOR */}
          {activeTab === 0 && (
            <div className="space-y-6">
              {/* QUIZ QUESTIONS BUILDER */}
              {contest.taskType === 'QUIZ' && (
                <div className="space-y-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-base font-bold text-white flex items-center gap-2">
                        <QuizIcon className="text-emerald-400" />
                        Interactive Quiz Questions Builder
                      </h3>
                      <p className="text-xs text-slate-400">
                        Add multiple choice questions, set 4 options, and choose the correct answer for automated evaluation.
                      </p>
                    </div>

                    <Button
                      variant="contained"
                      color="primary"
                      startIcon={<AddCircleIcon />}
                      onClick={handleAddQuizQuestion}
                      sx={{
                        fontSize: '0.8rem',
                        fontWeight: 700,
                        textTransform: 'none',
                        px: 2.5,
                      }}
                    >
                      + Add New Question
                    </Button>
                  </div>

                  {quizQuestions.length > 0 ? (
                    <div className="space-y-4">
                      {quizQuestions.map((q, qIndex) => (
                        <div
                          key={qIndex}
                          className="p-5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-4 relative"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-extrabold text-indigo-400 uppercase tracking-wider">
                              Question #{qIndex + 1}
                            </span>
                            <IconButton
                              size="small"
                              onClick={() => handleRemoveQuizQuestion(qIndex)}
                              sx={{ color: '#ef4444' }}
                            >
                              <DeleteIcon sx={{ fontSize: 18 }} />
                            </IconButton>
                          </div>

                          <TextField
                            fullWidth
                            size="small"
                            placeholder="Enter question text..."
                            value={q.questionText}
                            onChange={(e) =>
                              handleQuizQuestionTextChange(qIndex, e.target.value)
                            }
                            slotProps={{
                              input: { sx: { color: '#ffffff', fontSize: '0.85rem' } },
                            }}
                          />

                          {/* Options */}
                          <div className="space-y-2">
                            <span className="text-[10px] text-slate-400 uppercase font-semibold block">
                              Options (Select the Radio button next to the correct answer)
                            </span>

                            <RadioGroup
                              value={q.correctOptionIndex}
                              onChange={(e) =>
                                handleQuizCorrectOptionChange(qIndex, Number(e.target.value))
                              }
                            >
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                {q.options.map((opt, optIndex) => (
                                  <div
                                    key={optIndex}
                                    className={`flex items-center space-x-2 p-2 rounded-xl border transition-all ${
                                      q.correctOptionIndex === optIndex
                                        ? 'bg-emerald-950/30 border-emerald-500/50'
                                        : 'bg-slate-900/60 border-slate-800'
                                    }`}
                                  >
                                    <FormControlLabel
                                      value={optIndex}
                                      control={<Radio size="small" sx={{ color: '#10b981' }} />}
                                      label=""
                                      sx={{ m: 0 }}
                                    />
                                    <TextField
                                      fullWidth
                                      size="small"
                                      placeholder={`Option ${optIndex + 1}`}
                                      value={opt}
                                      onChange={(e) =>
                                        handleQuizOptionChange(qIndex, optIndex, e.target.value)
                                      }
                                      slotProps={{
                                        input: {
                                          sx: { fontSize: '0.75rem', py: 0.25 },
                                        },
                                      }}
                                    />
                                  </div>
                                ))}
                              </div>
                            </RadioGroup>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-10 rounded-2xl bg-slate-950/60 border border-slate-800 text-center space-y-3">
                      <QuizIcon sx={{ fontSize: 40, color: '#64748b' }} />
                      <p className="text-sm font-bold text-white">No questions added to this quiz yet</p>
                      <p className="text-xs text-slate-400 max-w-sm mx-auto">
                        Click <strong>"+ Add New Question"</strong> to craft your MCQ challenge and enable publishing.
                      </p>
                      <Button
                        variant="contained"
                        startIcon={<AddCircleIcon />}
                        onClick={handleAddQuizQuestion}
                        sx={{ fontSize: '0.8rem', textTransform: 'none' }}
                      >
                        Add First Question
                      </Button>
                    </div>
                  )}
                </div>
              )}

              {/* CODING PROBLEM DETAILS */}
              {contest.taskType === 'CODING' && (
                <div className="space-y-4">
                  <div>
                    <h3 className="text-base font-bold text-white flex items-center gap-2">
                      <CodeIcon className="text-indigo-400" />
                      Coding Challenge Problem Description
                    </h3>
                    <p className="text-xs text-slate-400">
                      Define the coding problem, constraints, and instructions for student competitors. (No execution sandbox or test cases required).
                    </p>
                  </div>

                  <div className="p-5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-4">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-300 mb-1 uppercase tracking-wider">
                        Problem Statement *
                      </label>
                      <TextField
                        fullWidth
                        multiline
                        rows={4}
                        placeholder="Explain the coding challenge, algorithm goal, and requirements..."
                        value={codingProblem.problemStatement}
                        onChange={(e) =>
                          setCodingProblem({
                            ...codingProblem,
                            problemStatement: e.target.value,
                          })
                        }
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-300 mb-1 uppercase tracking-wider">
                          Constraints & Notes
                        </label>
                        <TextField
                          fullWidth
                          placeholder="e.g. 1 <= N <= 10^5, Time Complexity: O(N)"
                          value={codingProblem.constraints}
                          onChange={(e) =>
                            setCodingProblem({ ...codingProblem, constraints: e.target.value })
                          }
                          size="small"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-300 mb-1 uppercase tracking-wider">
                          Sample Input & Output
                        </label>
                        <TextField
                          fullWidth
                          placeholder="e.g. Input: [1, 2, 3] -> Output: [3, 2, 1]"
                          value={codingProblem.sampleOutput}
                          onChange={(e) =>
                            setCodingProblem({ ...codingProblem, sampleOutput: e.target.value })
                          }
                          size="small"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-300 mb-1 uppercase tracking-wider">
                        Starter Boilerplate Code (Optional)
                      </label>
                      <TextField
                        fullWidth
                        multiline
                        rows={3}
                        placeholder="function solution(input) {\n  // Starter template\n}"
                        value={codingProblem.starterCode}
                        onChange={(e) =>
                          setCodingProblem({ ...codingProblem, starterCode: e.target.value })
                        }
                        slotProps={{
                          input: {
                            sx: { fontFamily: 'monospace', fontSize: '0.8rem' },
                          },
                        }}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* TEMPLATE CHALLENGE DETAILS */}
              {contest.taskType === 'TEMPLATE' && (
                <div className="space-y-4">
                  <div>
                    <h3 className="text-base font-bold text-white flex items-center gap-2">
                      <WebIcon className="text-purple-400" />
                      Project Template Challenge Specifications
                    </h3>
                    <p className="text-xs text-slate-400">
                      Provide project guidelines, deliverables, and starter repo URLs for students.
                    </p>
                  </div>

                  <div className="p-5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-4">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-300 mb-1 uppercase tracking-wider">
                        Project Brief *
                      </label>
                      <TextField
                        fullWidth
                        multiline
                        rows={4}
                        placeholder="Explain the application to build, core features required, and evaluation rubric..."
                        value={templateChallenge.brief}
                        onChange={(e) =>
                          setTemplateChallenge({
                            ...templateChallenge,
                            brief: e.target.value,
                          })
                        }
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-300 mb-1 uppercase tracking-wider">
                          Required Deliverables (Comma-separated)
                        </label>
                        <TextField
                          fullWidth
                          placeholder="GitHub Repo URL, Live Preview URL, Figma Design File"
                          value={templateChallenge.deliverables}
                          onChange={(e) =>
                            setTemplateChallenge({
                              ...templateChallenge,
                              deliverables: e.target.value,
                            })
                          }
                          size="small"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-300 mb-1 uppercase tracking-wider">
                          Starter Kit / ZIP URL
                        </label>
                        <TextField
                          fullWidth
                          placeholder="https://github.com/skillarena/starter.zip"
                          value={templateChallenge.templateZipUrl}
                          onChange={(e) =>
                            setTemplateChallenge({
                              ...templateChallenge,
                              templateZipUrl: e.target.value,
                            })
                          }
                          size="small"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: BASIC SETTINGS & FINANCIALS */}
          {activeTab === 1 && (
            <div className="space-y-4 max-w-2xl">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <SettingsIcon className="text-indigo-400" />
                  Contest Settings & Financial Economics
                </h3>
                <p className="text-xs text-slate-400">
                  Update title, description, entry fee, prize pool, and participant thresholds.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-4">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1 uppercase tracking-wider">
                    Contest Title *
                  </label>
                  <TextField
                    fullWidth
                    size="small"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1 uppercase tracking-wider">
                    Description *
                  </label>
                  <TextField
                    fullWidth
                    multiline
                    rows={3}
                    size="small"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-300 mb-1 uppercase tracking-wider">
                      Entry Fee (₹)
                    </label>
                    <TextField
                      fullWidth
                      type="number"
                      size="small"
                      value={entryFee}
                      onChange={(e) => setEntryFee(e.target.value)}
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-semibold text-slate-300 mb-1 uppercase tracking-wider">
                      Prize Pool (₹)
                    </label>
                    <TextField
                      fullWidth
                      type="number"
                      size="small"
                      value={prizePool}
                      onChange={(e) => setPrizePool(e.target.value)}
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-semibold text-slate-300 mb-1 uppercase tracking-wider">
                      Min Entries
                    </label>
                    <TextField
                      fullWidth
                      type="number"
                      size="small"
                      value={minEntries}
                      onChange={(e) => setMinEntries(e.target.value)}
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-semibold text-slate-300 mb-1 uppercase tracking-wider">
                      Max Seats
                    </label>
                    <TextField
                      fullWidth
                      type="number"
                      size="small"
                      value={maxEntries}
                      onChange={(e) => setMaxEntries(e.target.value)}
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-semibold text-slate-300 mb-1 uppercase tracking-wider">
                      Duration (Mins)
                    </label>
                    <TextField
                      fullWidth
                      type="number"
                      size="small"
                      value={durationMinutes}
                      onChange={(e) => setDurationMinutes(e.target.value)}
                    />
                  </div>
                </div>

                {/* Starting Date & Time Picker */}
                <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 space-y-1.5">
                  <label className="block text-[11px] font-bold text-indigo-300 uppercase tracking-wider">
                    Contest Starting Date & Time *
                  </label>
                  <TextField
                    fullWidth
                    type="datetime-local"
                    size="small"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    helperText="Students will see this exact date & time on their dashboard. The contest task will unlock when this time arrives."
                    FormHelperTextProps={{ sx: { color: '#94a3b8', fontSize: '0.72rem' } }}
                    InputProps={{
                      sx: {
                        colorScheme: 'dark',
                        backgroundColor: '#020617',
                        borderRadius: '10px',
                        fontSize: '0.85rem',
                      },
                    }}
                  />
                </div>

                {/* Super Admin Contest Access Delegation */}
                {isSuperAdmin && (
                  <div className="p-3.5 rounded-xl bg-amber-950/20 border border-amber-500/30 space-y-1.5">
                    <label className="block text-[11px] font-bold text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
                      <AdminPanelSettingsIcon sx={{ fontSize: 16, color: '#f59e0b' }} />
                      Assigned Host Administrator (Access Delegation)
                    </label>
                    <TextField
                      select
                      fullWidth
                      size="small"
                      value={assignedAdmin}
                      onChange={(e) => setAssignedAdmin(e.target.value)}
                      SelectProps={{
                        native: true,
                        sx: { colorScheme: 'dark', backgroundColor: '#020617', borderRadius: '10px' },
                      }}
                      helperText="Choose which Host Admin can inspect submissions, grade code/quiz tasks, and declare winners for this tournament."
                      FormHelperTextProps={{ sx: { color: '#94a3b8', fontSize: '0.72rem' } }}
                    >
                      <option value="">🌐 Super Admin Only (Unassigned)</option>
                      {adminsList.map((adm) => (
                        <option key={adm.id} value={adm.id}>
                          👤 {adm.name} ({adm.email})
                        </option>
                      ))}
                    </TextField>
                  </div>
                )}

                <div className="pt-2">
                  <Button
                    variant="contained"
                    color="primary"
                    startIcon={<SaveIcon />}
                    onClick={() => handleSaveChanges(false)}
                    disabled={saving}
                    sx={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'none', px: 3 }}
                  >
                    {saving ? <CircularProgress size={18} color="inherit" /> : 'Save Settings'}
                  </Button>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 4. DELETE CONFIRMATION DIALOG */}
      <Dialog
        open={deleteDialogOpen}
        onClose={deleting ? undefined : () => setDeleteDialogOpen(false)}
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
          Delete Contest
        </DialogTitle>
        <DialogContent sx={{ p: 2.5, pt: 1 }} className="text-xs text-slate-300 space-y-2">
          <p>
            Are you sure you want to delete <strong>"{contest.title}"</strong>?
          </p>
          <p className="text-[11px] text-slate-400">
            This will permanently remove the competition and any student submissions.
          </p>
        </DialogContent>
        <DialogActions sx={{ p: 2.5, pt: 1, gap: 1 }}>
          <Button
            onClick={() => setDeleteDialogOpen(false)}
            variant="outlined"
            disabled={deleting}
            sx={{ borderColor: '#334155', color: '#94a3b8', fontSize: '0.8rem', textTransform: 'none' }}
          >
            Cancel
          </Button>
          <Button
            onClick={handleDeleteContest}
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

export default ContestDetailManagement;
