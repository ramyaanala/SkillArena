import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Card,
  CardContent,
  Button,
  IconButton,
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
  Tooltip,
  TextField,
  MenuItem,
} from '@mui/material';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import MonetizationOnIcon from '@mui/icons-material/MonetizationOn';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import RefreshIcon from '@mui/icons-material/Refresh';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import CloseIcon from '@mui/icons-material/Close';
import ReplayIcon from '@mui/icons-material/Replay';
import SearchIcon from '@mui/icons-material/Search';
import VisibilityIcon from '@mui/icons-material/Visibility';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import { SuperAdminLayout } from '../components/superadmin';
import { paymentAPI } from '../services/api';
import { useSnackbar } from '../context/SnackbarContext';

const SuperAdminTransactionsPage = () => {
  const navigate = useNavigate();
  const { showError, showInfo } = useSnackbar();

  const [transactions, setTransactions] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('ALL');
  const [filterMethod, setFilterMethod] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');

  // Inspector Modal
  const [selectedTxForInspect, setSelectedTxForInspect] = useState(null);

  const fetchTransactions = useCallback(async () => {
    try {
      setLoading(true);
      const params = {
        type: filterType,
        paymentMethod: filterMethod,
        status: filterStatus,
        search: searchTerm,
      };
      const res = await paymentAPI.getAllAdminTransactions(params);
      if (res.data && res.data.success) {
        setTransactions(res.data.transactions || []);
        setSummary(res.data.summary || null);
      }
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to fetch platform transactions');
    } finally {
      setLoading(false);
    }
  }, [filterType, filterMethod, filterStatus, searchTerm, showError]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchTransactions();
    }, 250);
    return () => clearTimeout(timer);
  }, [fetchTransactions]);

  const copyToClipboard = (text, label) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    showInfo(`${label} copied to clipboard!`);
  };

  const getTypeBadge = (type) => {
    switch (type) {
      case 'PRIZE_PAYOUT':
        return (
          <span className="px-2.5 py-1 rounded-full text-xs font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 flex items-center gap-1 w-max">
            <EmojiEventsIcon sx={{ fontSize: 13 }} />
            Prize Payout 👑
          </span>
        );
      case 'CONTEST_ENTRY':
        return (
          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30 flex items-center gap-1 w-max">
            <ArrowDownwardIcon sx={{ fontSize: 13 }} />
            Contest Entry
          </span>
        );
      case 'REFUND':
        return (
          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-sky-500/20 text-sky-300 border border-sky-500/40 flex items-center gap-1 w-max">
            <ReplayIcon sx={{ fontSize: 13 }} />
            Direct Refund 💸
          </span>
        );
      case 'WALLET_TOPUP':
      default:
        return (
          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-purple-500/20 text-purple-300 border border-purple-500/40 flex items-center gap-1 w-max">
            <ArrowUpwardIcon sx={{ fontSize: 13 }} />
            Wallet Topup
          </span>
        );
    }
  };

  return (
    <SuperAdminLayout
      activeTab="transactions"
      onSelectTab={(tab) => {
        if (tab === 'dashboard') navigate('/super-admin');
        else if (tab === 'contests') navigate('/super-admin/contests');
        else if (tab === 'admins') navigate('/super-admin/admins');
        else if (tab === 'customers') navigate('/super-admin/customers');
        else if (tab === 'transactions') navigate('/super-admin/transactions');
      }}
    >
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Top Header Strip */}
        <div className="p-5 sm:p-6 rounded-2xl bg-[#090d16] border border-slate-800 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center flex-shrink-0">
              <ReceiptLongIcon sx={{ color: '#818cf8', fontSize: 26 }} />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-[11px] font-bold text-indigo-400 uppercase tracking-wider">
                  Super Admin Console
                </span>
                <span className="text-slate-600">/</span>
                <span className="text-[11px] text-slate-400 font-mono">Financial Audit Logs</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-white">
                Platform Transactions & Razorpay Payouts
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outlined"
              startIcon={<RefreshIcon />}
              onClick={fetchTransactions}
              sx={{
                borderColor: '#334155',
                color: '#cbd5e1',
                fontSize: '0.8rem',
                textTransform: 'none',
              }}
            >
              Refresh Data
            </Button>
          </div>
        </div>

        {/* 4 Platform Metrics Strip */}
        {summary && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            <Card className="bg-[#090d16] border border-slate-800 rounded-2xl p-4 space-y-1 shadow-lg">
              <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
                <span>Total Collected Revenue</span>
                <MonetizationOnIcon sx={{ fontSize: 18, color: '#38bdf8' }} />
              </div>
              <p className="text-xl sm:text-2xl font-extrabold text-sky-400 font-mono">
                ₹{summary.totalCollectedRevenue || 0}
              </p>
              <span className="text-[10px] text-sky-400/80 block">All contest entries & topups</span>
            </Card>

            <Card className="bg-[#090d16] border border-emerald-500/30 rounded-2xl p-4 space-y-1 shadow-lg">
              <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
                <span>Total Prize Money Distributed</span>
                <EmojiEventsIcon sx={{ fontSize: 18, color: '#34d399' }} />
              </div>
              <p className="text-xl sm:text-2xl font-extrabold text-emerald-400 font-mono">
                ₹{summary.totalPrizeDistributed || 0}
              </p>
              <span className="text-[10px] text-emerald-400/80 block">Paid out directly to winners</span>
            </Card>

            <Card className="bg-[#090d16] border border-slate-800 rounded-2xl p-4 space-y-1 shadow-lg">
              <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
                <span>Direct Refunds Issued</span>
                <ReplayIcon sx={{ fontSize: 18, color: '#f59e0b' }} />
              </div>
              <p className="text-xl sm:text-2xl font-extrabold text-amber-400 font-mono">
                ₹{summary.totalRefunded || 0}
              </p>
              <span className="text-[10px] text-slate-500 block">Direct source Razorpay / wallet refunds</span>
            </Card>

            <Card className="bg-[#090d16] border border-slate-800 rounded-2xl p-4 space-y-1 shadow-lg">
              <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
                <span>Total Platform Logs</span>
                <ReceiptLongIcon sx={{ fontSize: 18, color: '#a78bfa' }} />
              </div>
              <p className="text-xl sm:text-2xl font-extrabold text-purple-400 font-mono">
                {summary.totalTransactionsCount || 0}
              </p>
              <span className="text-[10px] text-slate-500 block">
                {summary.razorpayCount || 0} Razorpay • {summary.walletCount || 0} Wallet
              </span>
            </Card>
          </div>
        )}

        {/* Filter Controls Bar */}
        <Card className="bg-[#090d16] border border-slate-800 rounded-2xl shadow-xl">
          <CardContent className="p-4 sm:p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              {/* Search Box */}
              <div className="sm:col-span-1">
                <TextField
                  fullWidth
                  size="small"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search student, email, payment ID, UTR..."
                  InputProps={{
                    startAdornment: <SearchIcon sx={{ color: '#64748b', mr: 1, fontSize: 18 }} />,
                    sx: { backgroundColor: '#020617', color: '#fff', borderRadius: '10px', fontSize: '0.8rem' },
                  }}
                />
              </div>

              {/* Type Filter */}
              <div>
                <TextField
                  select
                  fullWidth
                  size="small"
                  label="Transaction Type"
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value)}
                  InputProps={{
                    sx: { backgroundColor: '#020617', color: '#fff', borderRadius: '10px', fontSize: '0.8rem' },
                  }}
                  InputLabelProps={{ sx: { color: '#94a3b8', fontSize: '0.8rem' } }}
                >
                  <MenuItem value="ALL">All Types</MenuItem>
                  <MenuItem value="PRIZE_PAYOUT">Prize Payouts (Winners)</MenuItem>
                  <MenuItem value="CONTEST_ENTRY">Contest Entries</MenuItem>
                  <MenuItem value="REFUND">Direct Refunds</MenuItem>
                  <MenuItem value="WALLET_TOPUP">Wallet Topups</MenuItem>
                </TextField>
              </div>

              {/* Payment Method Filter */}
              <div>
                <TextField
                  select
                  fullWidth
                  size="small"
                  label="Payment Channel"
                  value={filterMethod}
                  onChange={(e) => setFilterMethod(e.target.value)}
                  InputProps={{
                    sx: { backgroundColor: '#020617', color: '#fff', borderRadius: '10px', fontSize: '0.8rem' },
                  }}
                  InputLabelProps={{ sx: { color: '#94a3b8', fontSize: '0.8rem' } }}
                >
                  <MenuItem value="ALL">All Channels</MenuItem>
                  <MenuItem value="RAZORPAY">Razorpay (Direct UPI/Card)</MenuItem>
                  <MenuItem value="WALLET">Internal Wallet</MenuItem>
                </TextField>
              </div>

              {/* Status Filter */}
              <div>
                <TextField
                  select
                  fullWidth
                  size="small"
                  label="Status"
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  InputProps={{
                    sx: { backgroundColor: '#020617', color: '#fff', borderRadius: '10px', fontSize: '0.8rem' },
                  }}
                  InputLabelProps={{ sx: { color: '#94a3b8', fontSize: '0.8rem' } }}
                >
                  <MenuItem value="ALL">All Statuses</MenuItem>
                  <MenuItem value="SUCCESS">Success / Processed</MenuItem>
                  <MenuItem value="REFUNDED">Refunded</MenuItem>
                  <MenuItem value="PENDING">Pending</MenuItem>
                  <MenuItem value="FAILED">Failed</MenuItem>
                </TextField>
              </div>
            </div>

            {/* Platform Transactions Table */}
            {loading ? (
              <div className="p-16 flex flex-col items-center justify-center space-y-3">
                <CircularProgress size={36} sx={{ color: '#6366f1' }} />
                <p className="text-sm text-slate-400">Loading audit records...</p>
              </div>
            ) : transactions.length > 0 ? (
              <TableContainer className="rounded-2xl border border-slate-800/80 overflow-x-auto bg-slate-950/60">
                <Table size="small">
                  <TableHead sx={{ backgroundColor: '#020617' }}>
                    <TableRow>
                      <TableCell sx={{ color: '#94a3b8', fontSize: '0.75rem', fontWeight: 700, borderColor: '#1e293b' }}>
                        DATE & TIME
                      </TableCell>
                      <TableCell sx={{ color: '#94a3b8', fontSize: '0.75rem', fontWeight: 700, borderColor: '#1e293b' }}>
                        STUDENT USER
                      </TableCell>
                      <TableCell sx={{ color: '#94a3b8', fontSize: '0.75rem', fontWeight: 700, borderColor: '#1e293b' }}>
                        TYPE
                      </TableCell>
                      <TableCell sx={{ color: '#94a3b8', fontSize: '0.75rem', fontWeight: 700, borderColor: '#1e293b' }}>
                        CONTEST / EVENT
                      </TableCell>
                      <TableCell sx={{ color: '#94a3b8', fontSize: '0.75rem', fontWeight: 700, borderColor: '#1e293b' }}>
                        AMOUNT
                      </TableCell>
                      <TableCell sx={{ color: '#94a3b8', fontSize: '0.75rem', fontWeight: 700, borderColor: '#1e293b' }}>
                        CHANNEL
                      </TableCell>
                      <TableCell sx={{ color: '#94a3b8', fontSize: '0.75rem', fontWeight: 700, borderColor: '#1e293b' }}>
                        RAZORPAY / UTR REF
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
                    {transactions.map((t) => {
                      const isCredit = t.type === 'PRIZE_PAYOUT' || t.type === 'REFUND' || t.type === 'WALLET_TOPUP';
                      const refId =
                        t.metadata?.utr ||
                        t.metadata?.payoutId ||
                        t.metadata?.refundId ||
                        t.razorpayPaymentId ||
                        t.razorpayOrderId ||
                        t._id;

                      return (
                        <TableRow
                          key={t._id}
                          sx={{
                            borderColor: '#1e293b',
                            '&:hover': { backgroundColor: 'rgba(30, 41, 59, 0.4)' },
                          }}
                        >
                          {/* DATE */}
                          <TableCell sx={{ borderColor: '#1e293b', fontSize: '0.75rem', color: '#cbd5e1', whiteSpace: 'nowrap' }}>
                            <div>
                              <span className="font-mono text-slate-200 block">
                                {new Date(t.createdAt).toLocaleDateString()}
                              </span>
                              <span className="text-[10px] text-slate-500 font-mono">
                                {new Date(t.createdAt).toLocaleTimeString()}
                              </span>
                            </div>
                          </TableCell>

                          {/* USER */}
                          <TableCell sx={{ borderColor: '#1e293b', py: 1.5 }}>
                            <div className="flex items-center space-x-2.5">
                              <Avatar
                                src={t.user?.avatar}
                                sx={{ width: 28, height: 28, bgcolor: '#6366f1', fontSize: '0.75rem', fontWeight: 'bold' }}
                              >
                                {t.user?.name?.charAt(0) || 'U'}
                              </Avatar>
                              <div>
                                <p className="text-xs font-bold text-white leading-tight">
                                  {t.user?.name || 'Customer'}
                                </p>
                                <p className="text-[10px] text-slate-400 font-mono leading-tight">
                                  {t.user?.email || 'N/A'}
                                </p>
                              </div>
                            </div>
                          </TableCell>

                          {/* TYPE */}
                          <TableCell sx={{ borderColor: '#1e293b' }}>
                            {getTypeBadge(t.type)}
                          </TableCell>

                          {/* CONTEST */}
                          <TableCell sx={{ borderColor: '#1e293b', maxWidth: 220 }}>
                            <p className="text-xs font-bold text-white truncate">
                              {t.contest?.title || t.description || 'Transaction'}
                            </p>
                            <p className="text-[10px] text-slate-400 truncate">
                              {t.description}
                            </p>
                          </TableCell>

                          {/* AMOUNT */}
                          <TableCell sx={{ borderColor: '#1e293b' }}>
                            <span
                              className={`text-sm font-extrabold font-mono ${
                                isCredit ? 'text-emerald-400' : 'text-slate-200'
                              }`}
                            >
                              {isCredit ? `+ ₹${t.amount}` : `- ₹${t.amount}`}
                            </span>
                          </TableCell>

                          {/* METHOD */}
                          <TableCell sx={{ borderColor: '#1e293b' }}>
                            <Chip
                              label={t.paymentMethod || 'RAZORPAY'}
                              size="small"
                              color={t.paymentMethod === 'RAZORPAY' ? 'primary' : 'default'}
                              sx={{ height: 20, fontSize: '0.65rem', fontWeight: 800 }}
                            />
                          </TableCell>

                          {/* REFERENCE */}
                          <TableCell sx={{ borderColor: '#1e293b' }}>
                            <div className="flex items-center gap-1 max-w-[140px]">
                              <span className="font-mono text-[11px] text-slate-400 truncate block">
                                {refId}
                              </span>
                              <Tooltip title="Copy Reference ID">
                                <IconButton
                                  size="small"
                                  onClick={() => copyToClipboard(refId, 'Transaction Reference')}
                                  sx={{ color: '#64748b', p: 0.25, '&:hover': { color: '#818cf8' } }}
                                >
                                  <ContentCopyIcon sx={{ fontSize: 12 }} />
                                </IconButton>
                              </Tooltip>
                            </div>
                          </TableCell>

                          {/* STATUS */}
                          <TableCell sx={{ borderColor: '#1e293b' }}>
                            <Chip
                              label={t.status || 'SUCCESS'}
                              size="small"
                              color={t.status === 'SUCCESS' ? 'success' : t.status === 'REFUNDED' ? 'info' : 'default'}
                              sx={{ height: 20, fontSize: '0.65rem', fontWeight: 800 }}
                            />
                          </TableCell>

                          {/* ACTIONS */}
                          <TableCell align="right" sx={{ borderColor: '#1e293b' }}>
                            <Button
                              size="small"
                              variant="outlined"
                              startIcon={<VisibilityIcon sx={{ fontSize: 12 }} />}
                              onClick={() => setSelectedTxForInspect(t)}
                              sx={{
                                fontSize: '0.68rem',
                                fontWeight: 700,
                                textTransform: 'none',
                                py: 0.3,
                                px: 1,
                                borderRadius: '8px',
                                borderColor: '#334155',
                                color: '#94a3b8',
                                '&:hover': { backgroundColor: 'rgba(99, 102, 241, 0.1)', borderColor: '#6366f1', color: '#fff' },
                              }}
                            >
                              Inspect
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>
            ) : (
              <div className="p-12 rounded-2xl bg-slate-950/60 border border-slate-800 text-center space-y-2">
                <ReceiptLongIcon sx={{ fontSize: 40, color: '#64748b' }} />
                <p className="text-sm font-semibold text-slate-300">No transactions matched your filters</p>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  Try adjusting your search query, transaction type, or payment channel filters.
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* 🔍 DETAILED TRANSACTION AUDIT INSPECTOR MODAL */}
        {selectedTxForInspect && (
          <Dialog
            open={Boolean(selectedTxForInspect)}
            onClose={() => setSelectedTxForInspect(null)}
            maxWidth="sm"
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
            <DialogTitle sx={{ p: 2.5, pb: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 rounded-xl bg-indigo-500/20 border border-indigo-500/40 flex items-center justify-center">
                  <ReceiptLongIcon sx={{ color: '#818cf8', fontSize: 18 }} />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">Financial Audit Record</h4>
                  <span className="text-[10px] text-slate-400 font-mono">ID: {selectedTxForInspect._id}</span>
                </div>
              </div>
              <IconButton onClick={() => setSelectedTxForInspect(null)} sx={{ color: '#94a3b8' }}>
                <CloseIcon fontSize="small" />
              </IconButton>
            </DialogTitle>

            <DialogContent sx={{ p: 2.5, pt: 1 }} className="space-y-4 text-xs">
              {/* Summary Card */}
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Amount</span>
                  <span className="text-base font-extrabold text-emerald-400 font-mono">
                    ₹{selectedTxForInspect.amount}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Type</span>
                  <span className="font-bold text-white font-mono">{selectedTxForInspect.type}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Channel</span>
                  <span className="font-bold text-indigo-400 font-mono">{selectedTxForInspect.paymentMethod}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Status</span>
                  <Chip
                    label={selectedTxForInspect.status || 'SUCCESS'}
                    size="small"
                    color={selectedTxForInspect.status === 'SUCCESS' ? 'success' : 'default'}
                    sx={{ height: 20, fontSize: '0.65rem', fontWeight: 800, mt: 0.5 }}
                  />
                </div>
              </div>

              {/* Student & Contest Reference */}
              <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800/80 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Student Name:</span>
                  <span className="font-bold text-white">{selectedTxForInspect.user?.name || 'N/A'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Student Email:</span>
                  <span className="font-mono text-slate-300">{selectedTxForInspect.user?.email || 'N/A'}</span>
                </div>
                {selectedTxForInspect.contest && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Related Contest:</span>
                    <span className="font-bold text-indigo-300">{selectedTxForInspect.contest.title}</span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Created Timestamp:</span>
                  <span className="font-mono text-slate-200">{new Date(selectedTxForInspect.createdAt).toLocaleString()}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Audit Description:</span>
                  <span className="text-slate-300 italic">{selectedTxForInspect.description}</span>
                </div>
              </div>

              {/* Gateway & Payout Metadata */}
              {selectedTxForInspect.metadata && (
                <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800/80 space-y-2 text-xs">
                  <h5 className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Gateway & Payout Metadata</h5>
                  {selectedTxForInspect.razorpayPaymentId && (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Razorpay Payment ID:</span>
                      <span className="font-mono text-slate-200">{selectedTxForInspect.razorpayPaymentId}</span>
                    </div>
                  )}
                  {selectedTxForInspect.razorpayOrderId && (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Razorpay Order ID:</span>
                      <span className="font-mono text-slate-200">{selectedTxForInspect.razorpayOrderId}</span>
                    </div>
                  )}
                  {selectedTxForInspect.metadata?.payoutId && (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Payout ID:</span>
                      <span className="font-mono text-emerald-400">{selectedTxForInspect.metadata.payoutId}</span>
                    </div>
                  )}
                  {selectedTxForInspect.metadata?.utr && (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Bank UTR Reference:</span>
                      <span className="font-mono text-emerald-400 font-bold">{selectedTxForInspect.metadata.utr}</span>
                    </div>
                  )}
                  {selectedTxForInspect.metadata?.destination && (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Transfer Destination:</span>
                      <span className="font-mono text-amber-300 font-bold">{selectedTxForInspect.metadata.destination}</span>
                    </div>
                  )}
                </div>
              )}
            </DialogContent>

            <DialogActions sx={{ p: 2.5, pt: 1 }}>
              <Button
                fullWidth
                variant="contained"
                onClick={() => setSelectedTxForInspect(null)}
                sx={{ textTransform: 'none', fontSize: '0.8rem', fontWeight: 700 }}
              >
                Close Audit Inspector
              </Button>
            </DialogActions>
          </Dialog>
        )}
      </div>
    </SuperAdminLayout>
  );
};

export default SuperAdminTransactionsPage;
