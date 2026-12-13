import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Card,
  CardContent,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Avatar,
  Chip,
  Button,
  IconButton,
  Switch,
  TextField,
  InputAdornment,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  MenuItem,
  Tooltip,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import RefreshIcon from '@mui/icons-material/Refresh';
import PeopleAltIcon from '@mui/icons-material/PeopleAlt';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import EditIcon from '@mui/icons-material/Edit';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import BlockIcon from '@mui/icons-material/Block';
import { customerAPI } from '../../services/api';
import { useSnackbar } from '../../context/SnackbarContext';

const CustomerManagement = ({ title = 'Student & Customer Management' }) => {
  const { showSuccess, showError, showWarning } = useSnackbar();

  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Selected customer for wallet adjustment modal
  const [walletModalCustomer, setWalletModalCustomer] = useState(null);
  const [walletAmount, setWalletAmount] = useState('');
  const [walletActionType, setWalletActionType] = useState('credit');
  const [targetWalletField, setTargetWalletField] = useState('balance');
  const [walletReason, setWalletReason] = useState('');
  const [adjustingWallet, setAdjustingWallet] = useState(false);

  // Selected customer for details drawer/dialog
  const [detailsCustomer, setDetailsCustomer] = useState(null);

  const searchQueryRef = useRef(searchQuery);
  useEffect(() => {
    searchQueryRef.current = searchQuery;
  }, [searchQuery]);

  // Fetch real customers from MongoDB
  const fetchCustomers = useCallback(async (overrideSearch) => {
    try {
      setLoading(true);
      const q = overrideSearch !== undefined ? overrideSearch : searchQueryRef.current;
      const params = {};
      if (q.trim()) params.q = q.trim();
      if (statusFilter !== 'ALL') params.status = statusFilter;

      const res = await customerAPI.getCustomers(params);
      if (res.data && res.data.success) {
        setCustomers(res.data.customers || []);
      }
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to load customers');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, showError]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const params = {};
        if (searchQueryRef.current.trim()) params.q = searchQueryRef.current.trim();
        if (statusFilter !== 'ALL') params.status = statusFilter;

        const res = await customerAPI.getCustomers(params);
        if (!cancelled && res.data && res.data.success) {
          setCustomers(res.data.customers || []);
        }
      } catch (err) {
        if (!cancelled) {
          showError(err.response?.data?.message || 'Failed to load customers');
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
  }, [statusFilter, showError]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchCustomers(searchQuery);
  };

  // Toggle Customer Active/Suspended status
  const handleToggleStatus = async (customerId) => {
    try {
      const res = await customerAPI.toggleCustomerStatus(customerId);
      if (res.data && res.data.success) {
        const updated = res.data.customer;
        if (updated.isActive) {
          showSuccess(res.data.message);
        } else {
          showWarning(res.data.message);
        }
        setCustomers((prev) =>
          prev.map((c) =>
            c.id === customerId
              ? { ...c, isActive: updated.isActive, status: updated.status }
              : c
          )
        );
      }
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to update customer status');
    }
  };

  // Submit Wallet Adjustment
  const handleAdjustWalletSubmit = async (e) => {
    e.preventDefault();
    if (!walletModalCustomer || !walletAmount || Number(walletAmount) <= 0) {
      showError('Please enter a valid amount greater than 0');
      return;
    }

    try {
      setAdjustingWallet(true);
      const res = await customerAPI.adjustCustomerWallet(walletModalCustomer.id, {
        amount: Number(walletAmount),
        type: walletActionType,
        walletType: targetWalletField,
        reason: walletReason,
      });

      if (res.data && res.data.success) {
        showSuccess(res.data.message);
        // Update local state
        setCustomers((prev) =>
          prev.map((c) =>
            c.id === walletModalCustomer.id
              ? {
                  ...c,
                  wallet: {
                    balance: res.data.wallet.balance,
                    winningBalance: res.data.wallet.winningBalance,
                    totalBalance: res.data.wallet.balance + res.data.wallet.winningBalance,
                  },
                }
              : c
          )
        );
        // Reset modal
        setWalletModalCustomer(null);
        setWalletAmount('');
        setWalletReason('');
      }
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to adjust wallet balance');
    } finally {
      setAdjustingWallet(false);
    }
  };

  // Aggregated quick metrics
  const totalCustomers = customers.length;
  const activeCount = customers.filter((c) => c.isActive).length;
  const suspendedCount = customers.filter((c) => !c.isActive).length;
  const totalCustomerFunds = customers.reduce(
    (acc, c) => acc + (c.wallet?.totalBalance || 0),
    0
  );

  return (
    <div className="space-y-5">
      {/* 1. TOP STATS BAR */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <Card className="bg-[#090d16] border border-slate-800 rounded-xl p-3.5 space-y-1">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
            <span>Total Students</span>
            <PeopleAltIcon sx={{ fontSize: 16, color: '#818cf8' }} />
          </div>
          <p className="text-xl sm:text-2xl font-extrabold text-white font-mono">{totalCustomers}</p>
        </Card>

        <Card className="bg-[#090d16] border border-slate-800 rounded-xl p-3.5 space-y-1">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
            <span>Active Accounts</span>
            <CheckCircleIcon sx={{ fontSize: 16, color: '#10b981' }} />
          </div>
          <p className="text-xl sm:text-2xl font-extrabold text-emerald-400 font-mono">{activeCount}</p>
        </Card>

        <Card className="bg-[#090d16] border border-slate-800 rounded-xl p-3.5 space-y-1">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
            <span>Suspended</span>
            <BlockIcon sx={{ fontSize: 16, color: '#ef4444' }} />
          </div>
          <p className="text-xl sm:text-2xl font-extrabold text-red-400 font-mono">{suspendedCount}</p>
        </Card>

        <Card className="bg-[#090d16] border border-slate-800 rounded-xl p-3.5 space-y-1">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
            <span>Student Balances</span>
            <AccountBalanceWalletIcon sx={{ fontSize: 16, color: '#38bdf8' }} />
          </div>
          <p className="text-xl sm:text-2xl font-extrabold text-sky-400 font-mono">
            ₹{totalCustomerFunds.toLocaleString('en-IN')}
          </p>
        </Card>
      </div>

      {/* 2. MAIN DIRECTORY CARD */}
      <Card className="bg-[#090d16] border border-slate-800 rounded-2xl shadow-xl">
        <CardContent className="p-5 sm:p-6 space-y-5">
          {/* Header + Search / Filters */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="text-base sm:text-lg font-extrabold text-white flex items-center gap-2">
                <PeopleAltIcon className="text-indigo-400" />
                {title}
              </h3>
              <p className="text-xs text-slate-400">
                Manage registered students, monitor deposit & winning balances, and control account access.
              </p>
            </div>

            {/* Controls */}
            <div className="flex flex-wrap items-center gap-2">
              <form onSubmit={handleSearchSubmit} className="flex items-center">
                <TextField
                  size="small"
                  placeholder="Search name or email..."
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
                        width: { xs: 180, sm: 220 },
                      },
                    },
                  }}
                />
              </form>

              {/* Status Filter Toggle */}
              <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
                {['ALL', 'ACTIVE', 'SUSPENDED'].map((st) => (
                  <button
                    key={st}
                    onClick={() => setStatusFilter(st)}
                    className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition-colors cursor-pointer border-0 ${
                      statusFilter === st
                        ? 'bg-indigo-600 text-white'
                        : 'bg-transparent text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>

              {/* Refresh Button */}
              <IconButton
                size="small"
                onClick={fetchCustomers}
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

          {/* 3. TABLE / LOADING / EMPTY STATE */}
          {loading ? (
            <div className="p-12 flex flex-col items-center justify-center space-y-3">
              <CircularProgress size={30} sx={{ color: '#6366f1' }} />
              <p className="text-xs text-slate-400">Loading student directory...</p>
            </div>
          ) : customers.length > 0 ? (
            <TableContainer className="rounded-xl border border-slate-800/80 overflow-x-auto">
              <Table size="small">
                <TableHead sx={{ backgroundColor: '#020617' }}>
                  <TableRow>
                    <TableCell sx={{ color: '#94a3b8', fontSize: '0.75rem', fontWeight: 700, borderColor: '#1e293b' }}>
                      STUDENT / AUTH
                    </TableCell>
                    <TableCell sx={{ color: '#94a3b8', fontSize: '0.75rem', fontWeight: 700, borderColor: '#1e293b' }}>
                      DEPOSIT / BONUS
                    </TableCell>
                    <TableCell sx={{ color: '#94a3b8', fontSize: '0.75rem', fontWeight: 700, borderColor: '#1e293b' }}>
                      WINNING WALLET
                    </TableCell>
                    <TableCell sx={{ color: '#94a3b8', fontSize: '0.75rem', fontWeight: 700, borderColor: '#1e293b' }}>
                      CONTEST STATS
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
                  {customers.map((c) => {
                    const isActive = c.isActive !== false;
                    return (
                      <TableRow
                        key={c.id}
                        sx={{
                          '&:hover': { backgroundColor: 'rgba(30, 41, 59, 0.4)' },
                          borderColor: '#1e293b',
                        }}
                      >
                        {/* Student Info */}
                        <TableCell sx={{ borderColor: '#1e293b', py: 2 }}>
                          <div className="flex items-center space-x-3">
                            <Avatar
                              src={c.avatar}
                              sx={{
                                width: 34,
                                height: 34,
                                bgcolor: '#6366f1',
                                fontSize: '0.8rem',
                                fontWeight: 'bold',
                              }}
                            >
                              {c.name?.charAt(0)?.toUpperCase() || 'S'}
                            </Avatar>
                            <div>
                              <p className="text-xs font-bold text-white leading-tight">{c.name}</p>
                              <p className="text-[11px] text-slate-400 font-mono">{c.email}</p>
                              <span className="text-[10px] text-slate-500">
                                Via {c.authProvider}
                              </span>
                            </div>
                          </div>
                        </TableCell>

                        {/* Deposit / Starter Balance */}
                        <TableCell sx={{ borderColor: '#1e293b' }}>
                          <div className="text-xs">
                            <span className="font-bold text-emerald-400 font-mono">
                              ₹{(c.wallet?.balance || 0).toLocaleString('en-IN')}
                            </span>
                            <p className="text-[10px] text-slate-500">Deposit Balance</p>
                          </div>
                        </TableCell>

                        {/* Winning Balance */}
                        <TableCell sx={{ borderColor: '#1e293b' }}>
                          <div className="text-xs">
                            <span className="font-bold text-amber-400 font-mono flex items-center gap-1">
                              <EmojiEventsIcon sx={{ fontSize: 14 }} />
                              ₹{(c.wallet?.winningBalance || 0).toLocaleString('en-IN')}
                            </span>
                            <p className="text-[10px] text-slate-500">Withdrawable Prize</p>
                          </div>
                        </TableCell>

                        {/* Stats */}
                        <TableCell sx={{ borderColor: '#1e293b' }}>
                          <div className="text-xs space-y-0.5">
                            <span className="text-slate-300 font-medium">
                              {c.stats?.contestsEntered || 0} entered
                            </span>
                            <p className="text-[10px] text-emerald-400">
                              {c.stats?.contestsWon || 0} won
                            </p>
                          </div>
                        </TableCell>

                        {/* Status */}
                        <TableCell sx={{ borderColor: '#1e293b' }}>
                          <Chip
                            label={isActive ? 'ACTIVE' : 'SUSPENDED'}
                            size="small"
                            color={isActive ? 'success' : 'error'}
                            sx={{ height: 20, fontSize: '0.65rem', fontWeight: 700 }}
                          />
                        </TableCell>

                        {/* Actions */}
                        <TableCell align="right" sx={{ borderColor: '#1e293b' }}>
                          <div className="flex items-center justify-end space-x-1">
                            {/* Adjust Wallet Balance Button */}
                            <Tooltip title="Adjust Wallet Balance">
                              <IconButton
                                size="small"
                                onClick={() => {
                                  setWalletModalCustomer(c);
                                  setWalletAmount('');
                                  setWalletActionType('credit');
                                  setTargetWalletField('balance');
                                  setWalletReason('');
                                }}
                                sx={{ color: '#38bdf8', '&:hover': { bgcolor: 'rgba(56, 189, 248, 0.1)' } }}
                              >
                                <EditIcon sx={{ fontSize: 16 }} />
                              </IconButton>
                            </Tooltip>

                            {/* View Details Button */}
                            <Tooltip title="Account Details & Sessions">
                              <IconButton
                                size="small"
                                onClick={() => setDetailsCustomer(c)}
                                sx={{ color: '#94a3b8', '&:hover': { bgcolor: 'rgba(148, 163, 184, 0.1)' } }}
                              >
                                <InfoOutlinedIcon sx={{ fontSize: 16 }} />
                              </IconButton>
                            </Tooltip>

                            {/* Status Switch */}
                            <Tooltip title={isActive ? 'Suspend Customer' : 'Activate Customer'}>
                              <Switch
                                size="small"
                                checked={isActive}
                                onChange={() => handleToggleStatus(c.id, isActive)}
                                color="error"
                              />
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
              <PeopleAltIcon sx={{ fontSize: 38, color: '#64748b' }} />
              <p className="text-sm font-semibold text-slate-300">No student accounts found</p>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Students registered via Email OTP or Google OAuth will appear here with live wallet balances and contest activity.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 4. WALLET ADJUSTMENT MODAL */}
      <Dialog
        open={Boolean(walletModalCustomer)}
        onClose={adjustingWallet ? undefined : () => setWalletModalCustomer(null)}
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
        <form onSubmit={handleAdjustWalletSubmit}>
          <DialogTitle sx={{ p: 2.5, pb: 1 }}>
            <div className="flex items-center space-x-2.5">
              <AccountBalanceWalletIcon sx={{ color: '#818cf8', fontSize: 22 }} />
              <div>
                <h4 className="text-base font-extrabold text-white">Adjust Customer Wallet</h4>
                <p className="text-[11px] text-slate-400">{walletModalCustomer?.name} ({walletModalCustomer?.email})</p>
              </div>
            </div>
          </DialogTitle>

          <DialogContent sx={{ p: 2.5, pt: 1 }} className="space-y-3">
            {/* Current Balances */}
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex justify-between text-xs">
              <div>
                <span className="text-slate-500">Deposit Balance:</span>
                <p className="font-bold text-emerald-400 font-mono">₹{walletModalCustomer?.wallet?.balance || 0}</p>
              </div>
              <div>
                <span className="text-slate-500">Winning Balance:</span>
                <p className="font-bold text-amber-400 font-mono">₹{walletModalCustomer?.wallet?.winningBalance || 0}</p>
              </div>
            </div>

            {/* Action Type: Credit vs Debit */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1 uppercase tracking-wider">
                Adjustment Operation
              </label>
              <TextField
                fullWidth
                select
                size="small"
                value={walletActionType}
                onChange={(e) => setWalletActionType(e.target.value)}
              >
                <MenuItem value="credit">+ Credit (Add Funds)</MenuItem>
                <MenuItem value="debit">- Debit (Deduct Funds)</MenuItem>
              </TextField>
            </div>

            {/* Wallet Type: Deposit vs Winning */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1 uppercase tracking-wider">
                Target Wallet Account
              </label>
              <TextField
                fullWidth
                select
                size="small"
                value={targetWalletField}
                onChange={(e) => setTargetWalletField(e.target.value)}
              >
                <MenuItem value="balance">Deposit Wallet (Promotional / Entry Fee Balance)</MenuItem>
                <MenuItem value="winningBalance">Winning Wallet (Withdrawable Prize Balance)</MenuItem>
              </TextField>
            </div>

            {/* Amount */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1 uppercase tracking-wider">
                Amount (₹) *
              </label>
              <TextField
                fullWidth
                type="number"
                placeholder="e.g. 100"
                size="small"
                required
                value={walletAmount}
                onChange={(e) => setWalletAmount(e.target.value)}
              />
            </div>

            {/* Reason */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1 uppercase tracking-wider">
                Reason / Memo
              </label>
              <TextField
                fullWidth
                placeholder="e.g. Promotional Starter Credit / Contest Resolution"
                size="small"
                value={walletReason}
                onChange={(e) => setWalletReason(e.target.value)}
              />
            </div>
          </DialogContent>

          <DialogActions sx={{ p: 2.5, pt: 1, gap: 1 }}>
            <Button
              onClick={() => setWalletModalCustomer(null)}
              variant="outlined"
              disabled={adjustingWallet}
              sx={{ borderColor: '#334155', color: '#94a3b8', fontSize: '0.8rem', textTransform: 'none' }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              color={walletActionType === 'credit' ? 'primary' : 'error'}
              disabled={adjustingWallet}
              sx={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'none', px: 2.5 }}
            >
              {adjustingWallet ? <CircularProgress size={18} color="inherit" /> : 'Confirm Adjustment'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* 5. CUSTOMER DETAILS DIALOG */}
      <Dialog
        open={Boolean(detailsCustomer)}
        onClose={() => setDetailsCustomer(null)}
        maxWidth="xs"
        fullWidth
        slotProps={{
          paper: {
            sx: {
              backgroundColor: '#0f172a',
              border: '1px solid rgba(148, 163, 184, 0.3)',
              borderRadius: '20px',
              p: 1,
            },
          },
        }}
      >
        <DialogTitle sx={{ p: 2.5, pb: 1 }}>
          <div className="flex items-center space-x-3">
            <Avatar
              src={detailsCustomer?.avatar}
              sx={{ width: 40, height: 40, bgcolor: '#6366f1', fontWeight: 'bold' }}
            >
              {detailsCustomer?.name?.charAt(0) || 'S'}
            </Avatar>
            <div>
              <h4 className="text-base font-extrabold text-white">{detailsCustomer?.name}</h4>
              <p className="text-xs text-slate-400 font-mono">{detailsCustomer?.email}</p>
            </div>
          </div>
        </DialogTitle>

        <DialogContent sx={{ p: 2.5, pt: 1 }} className="space-y-3 text-xs">
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
            <div className="flex justify-between">
              <span className="text-slate-400">Account ID:</span>
              <span className="font-mono text-slate-200">{detailsCustomer?.id}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Auth Method:</span>
              <span className="font-bold text-indigo-400">{detailsCustomer?.authProvider}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Account Status:</span>
              <span className={detailsCustomer?.isActive ? 'text-emerald-400 font-bold' : 'text-red-400 font-bold'}>
                {detailsCustomer?.status}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Registered On:</span>
              <span className="text-slate-300">
                {detailsCustomer?.createdAt ? new Date(detailsCustomer.createdAt).toLocaleDateString() : 'N/A'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Last Active Device:</span>
              <span className="text-slate-300">{detailsCustomer?.lastLoginDevice}</span>
            </div>
          </div>
        </DialogContent>

        <DialogActions sx={{ p: 2.5, pt: 1 }}>
          <Button
            onClick={() => setDetailsCustomer(null)}
            variant="contained"
            sx={{ fontSize: '0.8rem', textTransform: 'none', px: 2.5 }}
          >
            Close
          </Button>
        </DialogActions>
      </Dialog>
    </div>
  );
};

export default CustomerManagement;
