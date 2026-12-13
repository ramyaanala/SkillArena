import React, { useState, useEffect, useCallback } from 'react';
import {
  Card,
  CardContent,
  Avatar,
  Chip,
  Button,
  Switch,
  CircularProgress,
  TextField,
  InputAdornment,
  Checkbox,
  Divider,
} from '@mui/material';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import ShieldIcon from '@mui/icons-material/Shield';
import PeopleAltIcon from '@mui/icons-material/PeopleAlt';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import AddCircleIcon from '@mui/icons-material/AddCircle';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import MilitaryTechIcon from '@mui/icons-material/MilitaryTech';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import SearchIcon from '@mui/icons-material/Search';
import SaveIcon from '@mui/icons-material/Save';
import RefreshIcon from '@mui/icons-material/Refresh';
import { superAdminAPI, contestAPI } from '../../services/api';
import { useSnackbar } from '../../context/SnackbarContext';

const SuperAdminAccessControl = () => {
  const { showSuccess, showError } = useSnackbar();

  const [admins, setAdmins] = useState([]);
  const [contests, setContests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [searchAdminQuery, setSearchAdminQuery] = useState('');
  const [searchContestQuery, setSearchContestQuery] = useState('');

  // Selected Admin for Deep Permission Customization
  const [selectedAdminId, setSelectedAdminId] = useState('');
  const [permissionsState, setPermissionsState] = useState({
    canManageContests: false,
    canCreateContests: false,
    canViewStudents: false,
    canManageWallets: false,
    canViewTransactions: false,
    canDeclareWinners: false,
  });
  const [assignedContestIds, setAssignedContestIds] = useState([]);

  const selectAdmin = useCallback((admin) => {
    setSelectedAdminId(admin.id);
    setPermissionsState({
      canManageContests: Boolean(admin.adminPermissions?.canManageContests),
      canCreateContests: Boolean(admin.adminPermissions?.canCreateContests),
      canViewStudents: Boolean(admin.adminPermissions?.canViewStudents),
      canManageWallets: Boolean(admin.adminPermissions?.canManageWallets),
      canViewTransactions: Boolean(admin.adminPermissions?.canViewTransactions),
      canDeclareWinners: Boolean(admin.adminPermissions?.canDeclareWinners),
    });

    const contestIds = Array.isArray(admin.assignedContests)
      ? admin.assignedContests.map((c) => c.id || c._id || c)
      : [];
    setAssignedContestIds(contestIds);
  }, []);

  // Load live data from database
  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [adminsRes, contestsRes] = await Promise.all([
        superAdminAPI.getAdmins(),
        contestAPI.getContests(),
      ]);

      const loadedAdmins = adminsRes.data?.admins || [];
      const loadedContests = contestsRes.data?.contests || [];

      setAdmins(loadedAdmins);
      setContests(loadedContests);

      const currentSelected = loadedAdmins.find((a) => a.id === selectedAdminId) || loadedAdmins[0];
      if (currentSelected) {
        selectAdmin(currentSelected);
      }
    } catch (err) {
      console.error('Failed to load access control data:', err);
      showError('Failed to load administrators and contests');
    } finally {
      setLoading(false);
    }
  }, [selectedAdminId, selectAdmin, showError]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [adminsRes, contestsRes] = await Promise.all([
          superAdminAPI.getAdmins(),
          contestAPI.getContests(),
        ]);
        if (cancelled) return;

        const loadedAdmins = adminsRes.data?.admins || [];
        const loadedContests = contestsRes.data?.contests || [];

        setAdmins(loadedAdmins);
        setContests(loadedContests);

        if (loadedAdmins[0]) {
          selectAdmin(loadedAdmins[0]);
        }
      } catch (err) {
        if (!cancelled) {
          console.error('Failed to load access control data:', err);
          showError('Failed to load administrators and contests');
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
  }, [selectAdmin, showError]);

  const handleTogglePermission = (key) => {
    setPermissionsState((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleToggleContest = (contestId) => {
    setAssignedContestIds((prev) =>
      prev.includes(contestId)
        ? prev.filter((id) => id !== contestId)
        : [...prev, contestId]
    );
  };

  const handleSelectAllContests = () => {
    const allIds = contests.map((c) => c.id || c._id);
    setAssignedContestIds(allIds);
  };

  const handleClearAllContests = () => {
    setAssignedContestIds([]);
  };

  const handleSavePermissions = async () => {
    if (!selectedAdminId) return;

    try {
      setSaving(true);
      const res = await superAdminAPI.updateAdminPermissions(selectedAdminId, {
        adminPermissions: permissionsState,
        assignedContests: assignedContestIds,
      });

      if (res.data && res.data.success) {
        showSuccess(res.data.message || 'Permissions and delegated contests saved successfully!');
        // Update local admin state
        setAdmins((prev) =>
          prev.map((a) =>
            a.id === selectedAdminId
              ? {
                  ...a,
                  adminPermissions: permissionsState,
                  assignedContestsCount: assignedContestIds.length,
                  assignedContests: contests
                    .filter((c) => assignedContestIds.includes(c.id || c._id))
                    .map((c) => ({ id: c.id || c._id, title: c.title })),
                }
              : a
          )
        );
      }
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to save permissions');
    } finally {
      setSaving(false);
    }
  };

  const currentAdmin = admins.find((a) => a.id === selectedAdminId);

  const filteredAdmins = admins.filter(
    (a) =>
      a.name?.toLowerCase().includes(searchAdminQuery.toLowerCase()) ||
      a.email?.toLowerCase().includes(searchAdminQuery.toLowerCase())
  );

  const filteredContests = contests.filter(
    (c) =>
      c.title?.toLowerCase().includes(searchContestQuery.toLowerCase()) ||
      c.taskType?.toLowerCase().includes(searchContestQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* 1. Header Banner */}
      <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-red-950/40 via-slate-900 to-slate-900 border border-red-500/20 shadow-2xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-red-500/10 border border-red-500/30 flex items-center justify-center">
              <AdminPanelSettingsIcon sx={{ color: '#f87171', fontSize: 24 }} />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-white">
                Centralized Access & Privilege Control Hub 🛡️
              </h1>
              <p className="text-xs text-slate-400">
                Zero-Default-Trust Authority: Super Admin explicitly controls which Host Admins can view Students, govern individual Contests, view Transactions, or create new challenges.
              </p>
            </div>
          </div>
        </div>

        <Button
          variant="outlined"
          startIcon={<RefreshIcon />}
          onClick={loadData}
          disabled={loading}
          sx={{
            borderColor: '#334155',
            color: '#cbd5e1',
            fontSize: '0.8rem',
            fontWeight: 700,
            textTransform: 'none',
          }}
        >
          Refresh Data
        </Button>
      </div>

      {/* 2. Key Metrics Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl bg-[#090d16] border border-slate-800">
          <p className="text-[11px] font-bold text-slate-400 uppercase">Total Host Admins</p>
          <p className="text-2xl font-extrabold text-white mt-1">{admins.length}</p>
        </div>
        <div className="p-4 rounded-2xl bg-[#090d16] border border-slate-800">
          <p className="text-[11px] font-bold text-slate-400 uppercase">Student Access</p>
          <p className="text-2xl font-extrabold text-indigo-400 mt-1">
            {admins.filter((a) => a.adminPermissions?.canViewStudents).length}
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-[#090d16] border border-slate-800">
          <p className="text-[11px] font-bold text-slate-400 uppercase">Contest Creation</p>
          <p className="text-2xl font-extrabold text-emerald-400 mt-1">
            {admins.filter((a) => a.adminPermissions?.canCreateContests).length}
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-[#090d16] border border-slate-800">
          <p className="text-[11px] font-bold text-slate-400 uppercase">Winner Declaration</p>
          <p className="text-2xl font-extrabold text-amber-400 mt-1">
            {admins.filter((a) => a.adminPermissions?.canDeclareWinners).length}
          </p>
        </div>
      </div>

      {/* 3. Main Workspace: Split Admin Selector + Privilege & Delegation Studio */}
      {loading ? (
        <div className="p-16 flex flex-col items-center justify-center space-y-3">
          <CircularProgress size={32} sx={{ color: '#ef4444' }} />
          <p className="text-xs text-slate-400">Loading access delegation hub...</p>
        </div>
      ) : admins.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-[#090d16] border border-slate-800 space-y-3">
          <ShieldIcon sx={{ fontSize: 40, color: '#64748b' }} />
          <p className="text-sm font-bold text-slate-300">No Host Administrators registered yet</p>
          <p className="text-xs text-slate-500">Register administrators first under "Add New Admin" to delegate access.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Admin Selector List */}
          <div className="lg:col-span-4 space-y-3">
            <div className="p-4 rounded-2xl bg-[#090d16] border border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-white uppercase tracking-wider">
                  Host Administrators ({admins.length})
                </span>
                <span className="text-[10px] text-slate-500 font-mono">Select to Manage</span>
              </div>

              <TextField
                fullWidth
                placeholder="Search admins..."
                size="small"
                value={searchAdminQuery}
                onChange={(e) => setSearchAdminQuery(e.target.value)}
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
                      fontSize: '0.8rem',
                      color: '#fff',
                    },
                  },
                }}
              />

              <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
                {filteredAdmins.map((adm) => {
                  const isSelected = adm.id === selectedAdminId;
                  const assignedCount = adm.assignedContestsCount || adm.assignedContests?.length || 0;

                  return (
                    <div
                      key={adm.id}
                      onClick={() => selectAdmin(adm)}
                      className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                        isSelected
                          ? 'bg-red-950/30 border-red-500/50 shadow-md'
                          : 'bg-slate-900/40 border-slate-800 hover:bg-slate-900 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center space-x-3 overflow-hidden">
                        <Avatar
                          sx={{
                            width: 34,
                            height: 34,
                            bgcolor: isSelected ? '#ef4444' : '#d97706',
                            fontSize: '0.8rem',
                            fontWeight: 'bold',
                          }}
                        >
                          {adm.name?.charAt(0) || 'A'}
                        </Avatar>
                        <div className="overflow-hidden">
                          <p className="text-xs font-bold text-white truncate">{adm.name}</p>
                          <p className="text-[10px] text-slate-400 font-mono truncate">{adm.email}</p>
                        </div>
                      </div>

                      <div className="flex flex-col items-end space-y-1">
                        <Chip
                          label={`${assignedCount} Contests`}
                          size="small"
                          sx={{
                            height: 18,
                            fontSize: '0.6rem',
                            fontWeight: 700,
                            backgroundColor: assignedCount > 0 ? 'rgba(245, 158, 11, 0.2)' : 'rgba(51, 65, 85, 0.4)',
                            color: assignedCount > 0 ? '#fbbf24' : '#64748b',
                          }}
                        />
                        {isSelected && (
                          <span className="text-[9px] font-extrabold text-red-400 uppercase tracking-wider">
                            Active
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Column: Interactive Permissions & Contest Access Studio */}
          <div className="lg:col-span-8 space-y-6">
            <Card className="bg-[#090d16] border border-slate-800 rounded-2xl shadow-xl overflow-hidden">
              {/* Studio Header */}
              <div className="p-5 border-b border-slate-800/80 bg-gradient-to-r from-slate-900 via-slate-900 to-amber-950/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center space-x-3">
                  <Avatar sx={{ width: 42, height: 42, bgcolor: '#d97706', fontWeight: 'bold' }}>
                    {currentAdmin?.name?.charAt(0) || 'A'}
                  </Avatar>
                  <div>
                    <h2 className="text-base sm:text-lg font-extrabold text-white flex items-center gap-2">
                      {currentAdmin?.name || 'Select Administrator'}
                      <Chip
                        label={currentAdmin?.isActive !== false ? 'ACTIVE' : 'SUSPENDED'}
                        size="small"
                        color={currentAdmin?.isActive !== false ? 'success' : 'error'}
                        sx={{ height: 18, fontSize: '0.62rem', fontWeight: 700 }}
                      />
                    </h2>
                    <p className="text-xs text-amber-400 font-mono">{currentAdmin?.email}</p>
                  </div>
                </div>

                <Button
                  variant="contained"
                  color="warning"
                  startIcon={<SaveIcon />}
                  onClick={handleSavePermissions}
                  disabled={saving}
                  sx={{
                    px: 3,
                    py: 1,
                    fontSize: '0.85rem',
                    fontWeight: 800,
                    textTransform: 'none',
                    backgroundColor: '#d97706',
                    '&:hover': { backgroundColor: '#b45309' },
                    boxShadow: '0 4px 14px rgba(217, 119, 6, 0.4)',
                  }}
                >
                  {saving ? <CircularProgress size={18} color="inherit" /> : 'Save Access Delegation'}
                </Button>
              </div>

              <CardContent className="p-5 sm:p-6 space-y-6">
                {/* 1. Module Capabilities Section */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-indigo-300 uppercase tracking-wider flex items-center gap-1.5">
                      <ShieldIcon sx={{ fontSize: 16, color: '#818cf8' }} />
                      1. Module Permissions (Granular Authority)
                    </span>
                    <span className="text-[10px] text-slate-400">Zero default access</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-950 p-4 rounded-xl border border-slate-800/90">
                    {/* A. Student Management */}
                    <div className="p-3 rounded-lg bg-slate-900/60 border border-slate-800 flex items-start justify-between">
                      <div className="space-y-0.5">
                        <p className="text-xs font-bold text-white flex items-center gap-1.5">
                          <PeopleAltIcon sx={{ fontSize: 15, color: '#818cf8' }} />
                          1. Student Directory (Customer Management)
                        </p>
                        <p className="text-[11px] text-slate-400">
                          Grant access to view student profiles and participant directory.
                        </p>
                      </div>
                      <Switch
                        checked={permissionsState.canViewStudents}
                        onChange={() => handleTogglePermission('canViewStudents')}
                        color="success"
                        size="small"
                      />
                    </div>

                    {/* B. Individual Contest Management */}
                    <div className="p-3 rounded-lg bg-slate-900/60 border border-slate-800 flex items-start justify-between">
                      <div className="space-y-0.5">
                        <p className="text-xs font-bold text-white flex items-center gap-1.5">
                          <EmojiEventsIcon sx={{ fontSize: 15, color: '#f59e0b' }} />
                          2. Individual Contest Governance
                        </p>
                        <p className="text-[11px] text-slate-400">
                          Inspect submissions & grade tasks for assigned contests. <em>(Contest settings editing is restricted to Super Admin).</em>
                        </p>
                      </div>
                      <Switch
                        checked={permissionsState.canManageContests}
                        onChange={() => handleTogglePermission('canManageContests')}
                        color="success"
                        size="small"
                      />
                    </div>

                    {/* C. Add New Contest */}
                    <div className="p-3 rounded-lg bg-slate-900/60 border border-slate-800 flex items-start justify-between">
                      <div className="space-y-0.5">
                        <p className="text-xs font-bold text-white flex items-center gap-1.5">
                          <AddCircleIcon sx={{ fontSize: 15, color: '#34d399' }} />
                          3. Add New Contests
                        </p>
                        <p className="text-[11px] text-slate-400">
                          Authorize drafting and publishing new tournaments.
                        </p>
                      </div>
                      <Switch
                        checked={permissionsState.canCreateContests}
                        onChange={() => handleTogglePermission('canCreateContests')}
                        color="success"
                        size="small"
                      />
                    </div>

                    {/* D. Transactions Audit */}
                    <div className="p-3 rounded-lg bg-slate-900/60 border border-slate-800 flex items-start justify-between">
                      <div className="space-y-0.5">
                        <p className="text-xs font-bold text-white flex items-center gap-1.5">
                          <ReceiptLongIcon sx={{ fontSize: 15, color: '#38bdf8' }} />
                          4. Financial Transactions
                        </p>
                        <p className="text-[11px] text-slate-400">
                          View financial transaction records strictly for assigned tournaments.
                        </p>
                      </div>
                      <Switch
                        checked={permissionsState.canViewTransactions}
                        onChange={() => handleTogglePermission('canViewTransactions')}
                        color="success"
                        size="small"
                      />
                    </div>

                    {/* E. Crown Winner */}
                    <div className="p-3 rounded-lg bg-slate-900/60 border border-slate-800 flex items-start justify-between">
                      <div className="space-y-0.5">
                        <p className="text-xs font-bold text-white flex items-center gap-1.5">
                          <MilitaryTechIcon sx={{ fontSize: 15, color: '#fbbf24' }} />
                          5. Crown Winners & Settle Prizes
                        </p>
                        <p className="text-[11px] text-slate-400">
                          Declare tournament champions and trigger direct ₹ prize pool distribution.
                        </p>
                      </div>
                      <Switch
                        checked={permissionsState.canDeclareWinners}
                        onChange={() => handleTogglePermission('canDeclareWinners')}
                        color="success"
                        size="small"
                      />
                    </div>

                    {/* F. Adjust Student Wallets */}
                    <div className="p-3 rounded-lg bg-slate-900/60 border border-slate-800 flex items-start justify-between">
                      <div className="space-y-0.5">
                        <p className="text-xs font-bold text-white flex items-center gap-1.5">
                          <AccountBalanceWalletIcon sx={{ fontSize: 15, color: '#c084fc' }} />
                          6. Student Wallet Corrections
                        </p>
                        <p className="text-[11px] text-slate-400">
                          Credit or debit student bonus balances.
                        </p>
                      </div>
                      <Switch
                        checked={permissionsState.canManageWallets}
                        onChange={() => handleTogglePermission('canManageWallets')}
                        color="success"
                        size="small"
                      />
                    </div>
                  </div>
                </div>

                <Divider sx={{ borderColor: '#1e293b' }} />

                {/* 2. Delegated Competitions Section */}
                <div className="space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <span className="text-xs font-bold text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
                        <EmojiEventsIcon sx={{ fontSize: 16, color: '#f59e0b' }} />
                        2. Delegated Tournaments ({assignedContestIds.length} of {contests.length} Assigned)
                      </span>
                      <p className="text-[11px] text-slate-400">
                        Check the tournaments {currentAdmin?.name} has permission to manage and inspect submissions for.
                      </p>
                    </div>

                    <div className="flex items-center space-x-2">
                      <Button
                        size="small"
                        onClick={handleSelectAllContests}
                        sx={{ fontSize: '0.72rem', color: '#fbbf24', textTransform: 'none' }}
                      >
                        Delegate All
                      </Button>
                      <Button
                        size="small"
                        onClick={handleClearAllContests}
                        sx={{ fontSize: '0.72rem', color: '#94a3b8', textTransform: 'none' }}
                      >
                        Clear All
                      </Button>
                    </div>
                  </div>

                  <TextField
                    fullWidth
                    placeholder="Filter competitions by title or task type..."
                    size="small"
                    value={searchContestQuery}
                    onChange={(e) => setSearchContestQuery(e.target.value)}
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
                          fontSize: '0.8rem',
                          color: '#fff',
                        },
                      },
                    }}
                  />

                  {filteredContests.length > 0 ? (
                    <div className="max-h-72 overflow-y-auto space-y-2 bg-slate-950 p-3 rounded-xl border border-slate-800">
                      {filteredContests.map((c) => {
                        const isAssigned = assignedContestIds.includes(c.id || c._id);

                        return (
                          <div
                            key={c.id || c._id}
                            onClick={() => handleToggleContest(c.id || c._id)}
                            className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                              isAssigned
                                ? 'bg-amber-950/20 border-amber-500/40 text-white'
                                : 'bg-slate-900/40 border-slate-800/80 text-slate-300 hover:bg-slate-900'
                            }`}
                          >
                            <div className="flex items-center space-x-3">
                              <Checkbox
                                checked={isAssigned}
                                size="small"
                                sx={{ color: '#64748b', '&.Mui-checked': { color: '#f59e0b' }, p: 0 }}
                              />
                              <div>
                                <p className="text-xs font-bold">{c.title}</p>
                                <p className="text-[10px] text-slate-400">
                                  Format: <strong>{c.taskType}</strong> • Entry Fee: <strong>₹{c.entryFee}</strong> • Prize Pool: <strong>₹{c.prizePool}</strong>
                                </p>
                              </div>
                            </div>

                            <Chip
                              label={c.status}
                              size="small"
                              color={c.status === 'PUBLISHED' ? 'success' : 'default'}
                              sx={{ height: 18, fontSize: '0.62rem', fontWeight: 700 }}
                            />
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="p-6 text-center text-xs text-slate-400 bg-slate-950 rounded-xl border border-slate-800">
                      No competitions match your search query.
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
};

export default SuperAdminAccessControl;
