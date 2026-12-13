import React, { useState, useEffect, useCallback } from 'react';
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
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Tooltip,
} from '@mui/material';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import MonetizationOnIcon from '@mui/icons-material/MonetizationOn';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import RefreshIcon from '@mui/icons-material/Refresh';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import CloseIcon from '@mui/icons-material/Close';
import CurrencyRupeeIcon from '@mui/icons-material/CurrencyRupee';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import ReplayIcon from '@mui/icons-material/Replay';
import { StudentLayout } from '../components/student';
import { paymentAPI } from '../services/api';
import { useSnackbar } from '../context/SnackbarContext';

const StudentTransactionsPage = () => {
  const { showError, showInfo } = useSnackbar();

  const [transactions, setTransactions] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState('ALL');
  const [selectedReceipt, setSelectedReceipt] = useState(null);

  const fetchTransactions = useCallback(async () => {
    try {
      setLoading(true);
      const res = await paymentAPI.getMyTransactions();
      if (res.data && res.data.success) {
        setTransactions(res.data.transactions || []);
        setSummary(res.data.summary || null);
      }
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to fetch transaction history');
    } finally {
      setLoading(false);
    }
  }, [showError]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await paymentAPI.getMyTransactions();
        if (!cancelled && res.data && res.data.success) {
          setTransactions(res.data.transactions || []);
          setSummary(res.data.summary || null);
        }
      } catch (err) {
        if (!cancelled) {
          showError(err.response?.data?.message || 'Failed to fetch transaction history');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [showError]);

  const copyToClipboard = (text, label) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    showInfo(`${label} copied to clipboard!`);
  };

  const filteredTransactions = transactions.filter((t) => {
    if (activeFilter === 'ALL') return true;
    return t.type === activeFilter;
  });

  const getTypeBadge = (type) => {
    switch (type) {
      case 'PRIZE_PAYOUT':
        return (
          <span className="px-2.5 py-1 rounded-full text-xs font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 flex items-center gap-1 w-max">
            <EmojiEventsIcon sx={{ fontSize: 13 }} />
            Prize Won 👑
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
    <StudentLayout>
      <div className="space-y-6">
        {/* Header Strip */}
        <div className="p-5 sm:p-6 rounded-3xl bg-[#090d16] border border-slate-800 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center flex-shrink-0">
              <ReceiptLongIcon sx={{ color: '#818cf8', fontSize: 26 }} />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-white">
                Transaction History & Billing
              </h2>
              <p className="text-xs sm:text-sm text-slate-400">
                Complete audit trail of all contest entry fees, prize payouts, and direct Razorpay refunds.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <Button
              variant="outlined"
              startIcon={<RefreshIcon />}
              onClick={fetchTransactions}
              sx={{
                borderColor: '#334155',
                color: '#cbd5e1',
                fontSize: '0.8rem',
                textTransform: 'none',
                borderRadius: '10px',
              }}
            >
              Refresh Logs
            </Button>
          </div>
        </div>

        {/* 4 Metrics Summary Strip */}
        {summary && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            <Card className="bg-[#090d16] border border-slate-800 rounded-2xl p-4 space-y-1 shadow-lg">
              <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
                <span>Deposit Balance</span>
                <AccountBalanceWalletIcon sx={{ fontSize: 18, color: '#818cf8' }} />
              </div>
              <p className="text-xl sm:text-2xl font-extrabold text-white font-mono">
                ₹{summary.walletBalance || 0}
              </p>
              <span className="text-[10px] text-indigo-400 block">Active wallet credits</span>
            </Card>

            <Card className="bg-[#090d16] border border-emerald-500/30 rounded-2xl p-4 space-y-1 shadow-lg">
              <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
                <span>Winning Balance</span>
                <MonetizationOnIcon sx={{ fontSize: 18, color: '#34d399' }} />
              </div>
              <p className="text-xl sm:text-2xl font-extrabold text-emerald-400 font-mono">
                ₹{summary.winningBalance || 0}
              </p>
              <span className="text-[10px] text-emerald-400/80 block">Eligible for instant withdrawal</span>
            </Card>

            <Card className="bg-[#090d16] border border-slate-800 rounded-2xl p-4 space-y-1 shadow-lg">
              <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
                <span>Total Prize Winnings</span>
                <EmojiEventsIcon sx={{ fontSize: 18, color: '#f59e0b' }} />
              </div>
              <p className="text-xl sm:text-2xl font-extrabold text-amber-400 font-mono">
                ₹{summary.totalPrizeMoneyWon || 0}
              </p>
              <span className="text-[10px] text-amber-400/80 block">All-time competition prizes</span>
            </Card>

            <Card className="bg-[#090d16] border border-slate-800 rounded-2xl p-4 space-y-1 shadow-lg">
              <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
                <span>Direct Refunds Received</span>
                <ReplayIcon sx={{ fontSize: 18, color: '#38bdf8' }} />
              </div>
              <p className="text-xl sm:text-2xl font-extrabold text-sky-400 font-mono">
                ₹{summary.totalRefunds || 0}
              </p>
              <span className="text-[10px] text-sky-400/80 block">Returned directly to your account</span>
            </Card>
          </div>
        )}

        {/* Filter Tabs & Transactions Table */}
        <Card className="bg-[#090d16] border border-slate-800 rounded-2xl shadow-xl">
          <CardContent className="p-5 sm:p-6 space-y-4">
            {/* Filter Tabs */}
            <div className="flex flex-wrap items-center gap-1.5 pb-2 border-b border-slate-800">
              {[
                { id: 'ALL', label: 'All Transactions' },
                { id: 'PRIZE_PAYOUT', label: 'Prize Payouts 👑' },
                { id: 'CONTEST_ENTRY', label: 'Contest Entries 🎯' },
                { id: 'REFUND', label: 'Direct Refunds 💸' },
                { id: 'WALLET_TOPUP', label: 'Wallet Topups 💳' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer border-0 ${
                    activeFilter === tab.id
                      ? 'bg-indigo-600 text-white shadow-md'
                      : 'bg-slate-900/80 text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {loading ? (
              <div className="p-16 flex flex-col items-center justify-center space-y-3">
                <CircularProgress size={36} sx={{ color: '#6366f1' }} />
                <p className="text-sm text-slate-400">Loading your transactions...</p>
              </div>
            ) : filteredTransactions.length > 0 ? (
              <TableContainer className="rounded-2xl border border-slate-800/80 overflow-x-auto bg-slate-950/60">
                <Table size="small">
                  <TableHead sx={{ backgroundColor: '#020617' }}>
                    <TableRow>
                      <TableCell sx={{ color: '#94a3b8', fontSize: '0.75rem', fontWeight: 700, borderColor: '#1e293b' }}>
                        DATE & TIME
                      </TableCell>
                      <TableCell sx={{ color: '#94a3b8', fontSize: '0.75rem', fontWeight: 700, borderColor: '#1e293b' }}>
                        TYPE
                      </TableCell>
                      <TableCell sx={{ color: '#94a3b8', fontSize: '0.75rem', fontWeight: 700, borderColor: '#1e293b' }}>
                        DESCRIPTION / CONTEST
                      </TableCell>
                      <TableCell sx={{ color: '#94a3b8', fontSize: '0.75rem', fontWeight: 700, borderColor: '#1e293b' }}>
                        AMOUNT
                      </TableCell>
                      <TableCell sx={{ color: '#94a3b8', fontSize: '0.75rem', fontWeight: 700, borderColor: '#1e293b' }}>
                        METHOD
                      </TableCell>
                      <TableCell sx={{ color: '#94a3b8', fontSize: '0.75rem', fontWeight: 700, borderColor: '#1e293b' }}>
                        REFERENCE / UTR
                      </TableCell>
                      <TableCell sx={{ color: '#94a3b8', fontSize: '0.75rem', fontWeight: 700, borderColor: '#1e293b' }}>
                        STATUS
                      </TableCell>
                      <TableCell align="right" sx={{ color: '#94a3b8', fontSize: '0.75rem', fontWeight: 700, borderColor: '#1e293b' }}>
                        RECEIPT
                      </TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {filteredTransactions.map((t) => {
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

                          {/* TYPE */}
                          <TableCell sx={{ borderColor: '#1e293b' }}>
                            {getTypeBadge(t.type)}
                          </TableCell>

                          {/* DESCRIPTION */}
                          <TableCell sx={{ borderColor: '#1e293b', maxWidth: 260 }}>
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

                          {/* PAYMENT METHOD */}
                          <TableCell sx={{ borderColor: '#1e293b' }}>
                            <Chip
                              label={t.paymentMethod || 'RAZORPAY'}
                              size="small"
                              color={t.paymentMethod === 'RAZORPAY' ? 'primary' : 'default'}
                              sx={{ height: 20, fontSize: '0.65rem', fontWeight: 800 }}
                            />
                          </TableCell>

                          {/* REFERENCE ID */}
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

                          {/* ACTION / RECEIPT */}
                          <TableCell align="right" sx={{ borderColor: '#1e293b' }}>
                            <Button
                              size="small"
                              variant="outlined"
                              onClick={() => setSelectedReceipt(t)}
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
                              Receipt 🧾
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
                <p className="text-sm font-semibold text-slate-300">No transactions recorded yet</p>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  When you join competitions, receive prize payouts, or get refunds, your full transaction records and Razorpay receipts will appear here.
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* 🧾 OFFICIAL TRANSACTION RECEIPT MODAL */}
        {selectedReceipt && (
          <Dialog
            open={Boolean(selectedReceipt)}
            onClose={() => setSelectedReceipt(null)}
            maxWidth="xs"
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
                  <h4 className="text-sm font-bold text-white">Payment Receipt</h4>
                  <span className="text-[10px] text-slate-400 font-mono">SkillArena Portal</span>
                </div>
              </div>
              <IconButton onClick={() => setSelectedReceipt(null)} sx={{ color: '#94a3b8' }}>
                <CloseIcon fontSize="small" />
              </IconButton>
            </DialogTitle>

            <DialogContent sx={{ p: 2.5, pt: 1 }} className="space-y-4 text-xs">
              {/* Receipt Amount Strip */}
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 text-center space-y-1">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Transaction Amount</span>
                <p className="text-2xl font-extrabold text-white font-mono flex items-center justify-center">
                  <CurrencyRupeeIcon sx={{ fontSize: 22 }} />
                  {selectedReceipt.amount}
                </p>
                <Chip
                  label={selectedReceipt.status || 'SUCCESS'}
                  size="small"
                  color={selectedReceipt.status === 'SUCCESS' ? 'success' : 'default'}
                  sx={{ height: 20, fontSize: '0.65rem', fontWeight: 800 }}
                />
              </div>

              {/* Receipt Details Breakdown */}
              <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800/80 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Transaction Type:</span>
                  <span className="font-bold text-white">{selectedReceipt.type}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Payment Channel:</span>
                  <span className="font-bold text-indigo-400 uppercase">{selectedReceipt.paymentMethod}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Date & Time:</span>
                  <span className="font-mono text-slate-200">{new Date(selectedReceipt.createdAt).toLocaleString()}</span>
                </div>
                {selectedReceipt.contest && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Contest:</span>
                    <span className="font-bold text-slate-200 truncate max-w-[180px]">{selectedReceipt.contest.title}</span>
                  </div>
                )}
                {selectedReceipt.razorpayPaymentId && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Razorpay Payment ID:</span>
                    <span className="font-mono text-slate-300">{selectedReceipt.razorpayPaymentId}</span>
                  </div>
                )}
                {selectedReceipt.metadata?.utr && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Bank UTR Ref:</span>
                    <span className="font-mono text-emerald-400 font-bold">{selectedReceipt.metadata.utr}</span>
                  </div>
                )}
                {selectedReceipt.metadata?.destination && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Destination:</span>
                    <span className="font-mono text-amber-300 font-bold">{selectedReceipt.metadata.destination}</span>
                  </div>
                )}
              </div>

              <p className="text-[10px] text-slate-500 text-center leading-relaxed">
                Official electronic transaction audit record generated by SkillArena Platform.
              </p>
            </DialogContent>

            <DialogActions sx={{ p: 2.5, pt: 1 }}>
              <Button
                fullWidth
                variant="contained"
                onClick={() => setSelectedReceipt(null)}
                sx={{ textTransform: 'none', fontSize: '0.8rem', fontWeight: 700 }}
              >
                Close Receipt
              </Button>
            </DialogActions>
          </Dialog>
        )}
      </div>
    </StudentLayout>
  );
};

export default StudentTransactionsPage;
