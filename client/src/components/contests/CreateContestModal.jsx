import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  CircularProgress,
  Typography,
  IconButton,
  Alert,
} from '@mui/material';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import QuizIcon from '@mui/icons-material/Quiz';
import CodeIcon from '@mui/icons-material/Code';
import WebIcon from '@mui/icons-material/Web';
import CloseIcon from '@mui/icons-material/Close';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import { contestAPI, superAdminAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useSnackbar } from '../../context/SnackbarContext';

const getNowLocalDateTime = () => {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  return now.toISOString().slice(0, 16);
};

const CreateContestModal = ({ open, onClose, onContestCreated }) => {
  const { isSuperAdmin } = useAuth();
  const { showSuccess } = useSnackbar();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Step 1: Basic Details Only
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [taskType, setTaskType] = useState('QUIZ');
  const [entryFee, setEntryFee] = useState('50');
  const [prizePool, setPrizePool] = useState('500');
  const [minEntries, setMinEntries] = useState('5');
  const [maxEntries, setMaxEntries] = useState('30');
  const [durationMinutes, setDurationMinutes] = useState('45');
  const [startTime, setStartTime] = useState(getNowLocalDateTime());
  const [assignedAdmin, setAssignedAdmin] = useState('');

  // Host Admins list for Super Admin selection
  const [adminsList, setAdminsList] = useState([]);

  useEffect(() => {
    if (isSuperAdmin && open) {
      superAdminAPI
        .getAdmins()
        .then((res) => {
          if (res.data?.admins) {
            setAdminsList(res.data.admins);
          }
        })
        .catch((err) => console.warn('Could not load admins list:', err));
    }
  }, [isSuperAdmin, open]);

  // Submit Basic Contest Creation (ALWAYS as DRAFT initially)
  const handleSubmit = async (e) => {
    if (e) e.preventDefault();

    if (!title.trim() || !description.trim()) {
      setErrorMsg('Please enter contest title and description.');
      return;
    }

    if (Number(entryFee) < 0 || Number(prizePool) <= 0 || Number(minEntries) < 1) {
      setErrorMsg('Please enter valid entry fee, prize pool (> 0), and minimum entries.');
      return;
    }

    try {
      setLoading(true);
      setErrorMsg('');

      const payload = {
        title: title.trim(),
        description: description.trim(),
        taskType,
        entryFee: Number(entryFee),
        prizePool: Number(prizePool),
        minEntries: Number(minEntries),
        maxEntries: Number(maxEntries) || 50,
        durationMinutes: Number(durationMinutes) || 60,
        startTime: startTime ? new Date(startTime).toISOString() : new Date().toISOString(),
        assignedAdmin: assignedAdmin || undefined,
        assignedAdmins: assignedAdmin ? [assignedAdmin] : [],
        status: 'DRAFT', // Never publish directly in the beginning
      };

      const res = await contestAPI.createContest(payload);

      if (res.data && res.data.success) {
        const createdContest = res.data.contest;
        showSuccess(res.data.message || 'Contest created! Opening management console...');

        // Reset form
        setTitle('');
        setDescription('');
        setEntryFee('50');
        setPrizePool('500');
        setMinEntries('5');
        setMaxEntries('30');
        setDurationMinutes('45');
        setAssignedAdmin('');

        if (onContestCreated) {
          onContestCreated(createdContest);
        }
        onClose();

        // Redirect immediately to the management route with ID
        navigate(`/super-admin/contests/${createdContest._id}`);
      } else {
        setErrorMsg(res.data?.message || 'Failed to create contest');
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Server error creating contest.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={loading ? undefined : onClose}
      maxWidth="sm"
      fullWidth
      slotProps={{
        paper: {
          sx: {
            backgroundColor: '#090d16',
            border: '1px solid rgba(99, 102, 241, 0.3)',
            borderRadius: '24px',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.8)',
            p: 1,
            color: '#f8fafc',
          },
        },
      }}
    >
      <form onSubmit={handleSubmit}>
        <DialogTitle sx={{ p: 3, pb: 1.5 }}>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-emerald-500 flex items-center justify-center shadow-lg shadow-indigo-500/20 flex-shrink-0">
                <EmojiEventsIcon sx={{ color: '#ffffff', fontSize: 22 }} />
              </div>
              <div>
                <Typography variant="h6" className="font-extrabold text-white text-lg">
                  Create Contest (Basic Details)
                </Typography>
                <Typography variant="caption" className="text-slate-400 font-medium">
                  Step 1: Set basic info & access $\rightarrow$ Step 2: Add questions/content in management
                </Typography>
              </div>
            </div>
            <IconButton onClick={onClose} disabled={loading} sx={{ color: '#94a3b8' }}>
              <CloseIcon />
            </IconButton>
          </div>
        </DialogTitle>

        <DialogContent sx={{ p: 3, pt: 1 }} className="space-y-4 max-h-[70vh] overflow-y-auto">
          {errorMsg && (
            <Alert
              severity="error"
              sx={{
                backgroundColor: 'rgba(239, 68, 68, 0.1)',
                color: '#fca5a5',
                border: '1px solid rgba(239, 68, 68, 0.2)',
                fontSize: '0.8rem',
                py: 0.5,
              }}
            >
              {errorMsg}
            </Alert>
          )}

          <div className="space-y-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1 uppercase tracking-wider">
                Contest Title *
              </label>
              <TextField
                fullWidth
                placeholder="e.g. Master React 19 Core Challenge"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                size="small"
                disabled={loading}
                required
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1 uppercase tracking-wider">
                Description / Overview *
              </label>
              <TextField
                fullWidth
                multiline
                rows={2}
                placeholder="Brief summary of skills tested, evaluation criteria, and rewards."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                size="small"
                disabled={loading}
                required
              />
            </div>

            {/* Task Format Selector */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">
                Task Format *
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {[
                  {
                    id: 'QUIZ',
                    label: 'Timed Quiz / MCQ',
                    desc: 'Objective multiple choice',
                    icon: <QuizIcon sx={{ fontSize: 18, color: '#34d399' }} />,
                  },
                  {
                    id: 'CODING',
                    label: 'Coding Challenge',
                    desc: 'Problem statement solution',
                    icon: <CodeIcon sx={{ fontSize: 18, color: '#818cf8' }} />,
                  },
                  {
                    id: 'TEMPLATE',
                    label: 'Project Template',
                    desc: 'App build / repo submission',
                    icon: <WebIcon sx={{ fontSize: 18, color: '#c084fc' }} />,
                  },
                ].map((fmt) => (
                  <button
                    type="button"
                    key={fmt.id}
                    onClick={() => setTaskType(fmt.id)}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      taskType === fmt.id
                        ? 'bg-indigo-950/60 border-indigo-500 shadow-md shadow-indigo-500/10'
                        : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center space-x-2">
                      {fmt.icon}
                      <span className="text-xs font-bold text-white">{fmt.label}</span>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1">{fmt.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Financial & Limit Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-1">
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
                  disabled={loading}
                />
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-slate-300 mb-1 uppercase tracking-wider">
                  Prize Pool (₹) *
                </label>
                <TextField
                  fullWidth
                  type="number"
                  size="small"
                  value={prizePool}
                  onChange={(e) => setPrizePool(e.target.value)}
                  disabled={loading}
                  required
                />
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-slate-300 mb-1 uppercase tracking-wider">
                  Min Entries *
                </label>
                <TextField
                  fullWidth
                  type="number"
                  size="small"
                  value={minEntries}
                  onChange={(e) => setMinEntries(e.target.value)}
                  disabled={loading}
                  required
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
                  disabled={loading}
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
                  disabled={loading}
                />
              </div>
            </div>

            {/* Starting Date & Time Picker */}
            <div className="pt-1 p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-1.5">
              <label className="block text-[11px] font-bold text-indigo-300 uppercase tracking-wider flex items-center gap-1.5">
                <CalendarMonthIcon sx={{ fontSize: 16, color: '#818cf8' }} />
                Contest Starting Date & Time *
              </label>
              <TextField
                fullWidth
                type="datetime-local"
                size="small"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                disabled={loading}
                required
                helperText="Students will see this exact start time on their cards. The contest unlocks when this time arrives."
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

            {/* SUPER ADMIN CONTEST ACCESS DELEGATION */}
            {isSuperAdmin && (
              <div className="pt-1 p-3.5 rounded-2xl bg-amber-950/20 border border-amber-500/30 space-y-1.5">
                <label className="block text-[11px] font-bold text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
                  <AdminPanelSettingsIcon sx={{ fontSize: 16, color: '#f59e0b' }} />
                  Assign Host Administrator (Access Delegation)
                </label>
                <TextField
                  select
                  fullWidth
                  size="small"
                  value={assignedAdmin}
                  onChange={(e) => setAssignedAdmin(e.target.value)}
                  disabled={loading}
                  SelectProps={{
                    native: true,
                    sx: { colorScheme: 'dark', backgroundColor: '#020617', borderRadius: '10px' },
                  }}
                  helperText="Select which Host Admin has access to govern, review submissions, and crown winners for this tournament."
                  FormHelperTextProps={{ sx: { color: '#94a3b8', fontSize: '0.72rem' } }}
                >
                  <option value="">🌐 Super Admin (Unassigned / Global)</option>
                  {adminsList.map((adm) => (
                    <option key={adm.id} value={adm.id}>
                      👤 {adm.name} ({adm.email})
                    </option>
                  ))}
                </TextField>
              </div>
            )}
          </div>
        </DialogContent>

        <DialogActions sx={{ p: 3, pt: 1.5, gap: 1.5 }}>
          <Button
            onClick={onClose}
            variant="outlined"
            disabled={loading}
            sx={{
              borderColor: '#334155',
              color: '#94a3b8',
              fontSize: '0.8rem',
              textTransform: 'none',
            }}
          >
            Cancel
          </Button>

          <Button
            type="submit"
            variant="contained"
            color="primary"
            disabled={loading}
            sx={{
              fontSize: '0.8rem',
              fontWeight: 700,
              textTransform: 'none',
              px: 3,
              py: 1,
              boxShadow: '0 4px 14px rgba(99, 102, 241, 0.4)',
            }}
          >
            {loading ? <CircularProgress size={18} color="inherit" /> : 'Create Contest & Add Task Details'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};

export default CreateContestModal;
