import React, { useState, useEffect, useCallback } from 'react';
import {
  Card,
  CardContent,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Radio,
  RadioGroup,
  FormControlLabel,
} from '@mui/material';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import MonetizationOnIcon from '@mui/icons-material/MonetizationOn';
import SportsScoreIcon from '@mui/icons-material/SportsScore';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import ShieldIcon from '@mui/icons-material/Shield';
import CardGiftcardIcon from '@mui/icons-material/CardGiftcard';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { contestAPI, paymentAPI } from '../../services/api';
import { useSnackbar } from '../../context/SnackbarContext';
import { ContestCard } from '../contests';
import JoinContestModal from './JoinContestModal';

const StudentDashboardHome = () => {
  const { user, updateUser } = useAuth();
  const navigate = useNavigate();
  const { showSuccess, showError } = useSnackbar();

  const [contests, setContests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedContestForJoin, setSelectedContestForJoin] = useState(null);

  // Payout / Withdrawal modal state
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [payoutMethod, setPayoutMethod] = useState('UPI'); // 'UPI' | 'BANK'
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [upiId, setUpiId] = useState('');
  const [bankAccountNumber, setBankAccountNumber] = useState('');
  const [ifscCode, setIfscCode] = useState('');
  const [accountHolderName, setAccountHolderName] = useState(user?.name || '');
  const [withdrawing, setWithdrawing] = useState(false);

  const fetchRecentContests = useCallback(async () => {
    try {
      setLoading(true);
      const res = await contestAPI.getContests();
      if (res.data && res.data.success) {
        const sorted = (res.data.contests || []).sort((a, b) => {
          if (a.isRegistered && !b.isRegistered) return -1;
          if (!a.isRegistered && b.isRegistered) return 1;
          return 0;
        });
        setContests(sorted.slice(0, 3));
      }
    } catch (err) {
      console.warn('Could not fetch contests:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await contestAPI.getContests();
        if (!cancelled && res.data && res.data.success) {
          const sorted = (res.data.contests || []).sort((a, b) => {
            if (a.isRegistered && !b.isRegistered) return -1;
            if (!a.isRegistered && b.isRegistered) return 1;
            return 0;
          });
          setContests(sorted.slice(0, 3));
        }
      } catch (err) {
        console.warn('Could not fetch contests:', err);
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const depositBalance = user?.wallet?.balance || 0;
  const winningBalance = user?.wallet?.winningBalance || 0;
  const contestsEntered = user?.stats?.contestsEntered || 0;
  const contestsWon = user?.stats?.contestsWon || 0;

  const handleWithdrawSubmit = async (e) => {
    e.preventDefault();
    const amountNum = Number(withdrawAmount);

    if (!amountNum || amountNum <= 0) {
      showError('Please enter a valid withdrawal amount.');
      return;
    }

    if (amountNum > winningBalance) {
      showError(`Amount exceeds available winning balance of ₹${winningBalance}.`);
      return;
    }

    if (payoutMethod === 'UPI' && !upiId.trim()) {
      showError('Please enter your UPI ID (e.g. mobile@upi).');
      return;
    }

    if (payoutMethod === 'BANK' && (!bankAccountNumber.trim() || !ifscCode.trim())) {
      showError('Please enter your Bank Account Number and IFSC Code.');
      return;
    }

    try {
      setWithdrawing(true);
      const res = await paymentAPI.withdrawWinnings({
        amount: amountNum,
        upiId: payoutMethod === 'UPI' ? upiId.trim() : undefined,
        bankAccountNumber: payoutMethod === 'BANK' ? bankAccountNumber.trim() : undefined,
        ifscCode: payoutMethod === 'BANK' ? ifscCode.trim() : undefined,
        accountHolderName: accountHolderName.trim(),
      });

      if (res.data && res.data.success) {
        showSuccess(res.data.message);
        setWithdrawOpen(false);
        setWithdrawAmount('');
        if (updateUser) {
          updateUser({
            ...user,
            wallet: {
              ...user.wallet,
              winningBalance: res.data.remainingWinningBalance,
            },
          });
        }
      }
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to process prize payout withdrawal');
    } finally {
      setWithdrawing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. STUDENT WELCOME HERO */}
      <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-indigo-950/60 via-slate-900 to-slate-900 border border-indigo-500/20 shadow-2xl relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center space-x-3">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
                Welcome back, {user?.name || 'Competitor'}! 🚀
              </h1>
              <Chip
                icon={<CardGiftcardIcon sx={{ fontSize: 15 }} />}
                label="₹100 STARTER BONUS"
                color="success"
                size="small"
                sx={{ fontWeight: 800, fontSize: '0.7rem' }}
              />
            </div>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
              Ready to test your skills? Compete against peers in live Quiz, Coding, and Project challenges, and earn cash prizes straight to your wallet.
            </p>
          </div>

          <div>
            <Button
              variant="contained"
              color="primary"
              endIcon={<ArrowForwardIcon />}
              onClick={() => navigate('/dashboard/contests')}
              sx={{
                py: 1.2,
                px: 3,
                fontSize: '0.85rem',
                fontWeight: 700,
                textTransform: 'none',
                boxShadow: '0 4px 14px rgba(99, 102, 241, 0.4)',
              }}
            >
              Explore All Contests
            </Button>
          </div>
        </div>
      </div>

      {/* 2. FOUR METRICS STRIP */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        {/* Deposit Balance */}
        <Card className="bg-[#090d16] border border-slate-800 rounded-2xl p-4 space-y-1 shadow-lg">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
            <span>Deposit Balance</span>
            <AccountBalanceWalletIcon sx={{ fontSize: 18, color: '#818cf8' }} />
          </div>
          <p className="text-xl sm:text-2xl font-extrabold text-white font-mono">
            ₹{depositBalance}
          </p>
          <span className="text-[10px] text-indigo-400 block">Includes ₹100 Welcome Bonus</span>
        </Card>

        {/* Winning Balance & Instant Payout */}
        <Card className="bg-[#090d16] border border-emerald-500/30 rounded-2xl p-4 space-y-2 shadow-lg flex flex-col justify-between">
          <div className="space-y-1">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
              <span>Winning Balance</span>
              <MonetizationOnIcon sx={{ fontSize: 18, color: '#34d399' }} />
            </div>
            <p className="text-xl sm:text-2xl font-extrabold text-emerald-400 font-mono">
              ₹{winningBalance}
            </p>
          </div>

          <div>
            {winningBalance > 0 ? (
              <Button
                fullWidth
                size="small"
                variant="contained"
                color="success"
                onClick={() => {
                  setWithdrawAmount(winningBalance.toString());
                  setWithdrawOpen(true);
                }}
                sx={{
                  py: 0.4,
                  fontSize: '0.7rem',
                  fontWeight: 800,
                  textTransform: 'none',
                  borderRadius: '8px',
                  backgroundColor: '#059669',
                  '&:hover': { backgroundColor: '#047857' },
                }}
              >
                Withdraw Winnings 💸
              </Button>
            ) : (
              <span className="text-[10px] text-emerald-400/80 block">Eligible for Instant Payout</span>
            )}
          </div>
        </Card>

        {/* Contests Entered */}
        <Card className="bg-[#090d16] border border-slate-800 rounded-2xl p-4 space-y-1 shadow-lg">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
            <span>Contests Entered</span>
            <SportsScoreIcon sx={{ fontSize: 18, color: '#38bdf8' }} />
          </div>
          <p className="text-xl sm:text-2xl font-extrabold text-sky-400 font-mono">
            {contestsEntered}
          </p>
          <span className="text-[10px] text-slate-500 block">Total competitions joined</span>
        </Card>

        {/* Contests Won */}
        <Card className="bg-[#090d16] border border-slate-800 rounded-2xl p-4 space-y-1 shadow-lg">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
            <span>Contests Won</span>
            <EmojiEventsIcon sx={{ fontSize: 18, color: '#f59e0b' }} />
          </div>
          <p className="text-xl sm:text-2xl font-extrabold text-amber-400 font-mono">
            {contestsWon}
          </p>
          <span className="text-[10px] text-slate-500 block">Podium finishes & payouts</span>
        </Card>
      </div>

      {/* 3. 100% REFUND ESCROW PROTECTION BANNER */}
      <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-emerald-950/40 via-slate-900 to-slate-900 border border-emerald-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center flex-shrink-0">
            <ShieldIcon sx={{ color: '#34d399', fontSize: 20 }} />
          </div>
          <div>
            <h4 className="text-sm font-bold text-white">100% Direct Razorpay Refund Guarantee</h4>
            <p className="text-xs text-slate-400">
              If a competition is cancelled or does not meet its minimum participant threshold, your entry fee is automatically refunded 100% directly from the owner account back to your original payment method (UPI / Card) in Razorpay.
            </p>
          </div>
        </div>
        <Chip
          label="DIRECT RAZORPAY REFUND"
          size="small"
          color="success"
          sx={{ fontWeight: 800, fontSize: '0.65rem', alignSelf: 'flex-start' }}
        />
      </div>

      {/* 4. FEATURED LIVE COMPETITIONS */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-extrabold text-white flex items-center gap-2">
              <EmojiEventsIcon className="text-amber-400" />
              Featured Challenges & Tournaments
            </h3>
            <p className="text-xs text-slate-400">
              Select an arena to register, solve problems within the time limit, and earn real prizes!
            </p>
          </div>
          <Button
            variant="text"
            color="primary"
            endIcon={<ArrowForwardIcon />}
            onClick={() => navigate('/dashboard/contests')}
            sx={{ textTransform: 'none', fontWeight: 700, fontSize: '0.8rem' }}
          >
            View All
          </Button>
        </div>

        {loading ? (
          <div className="p-12 flex flex-col items-center justify-center space-y-3">
            <CircularProgress size={36} sx={{ color: '#6366f1' }} />
            <p className="text-sm text-slate-400">Loading contests...</p>
          </div>
        ) : contests.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {contests.map((c) => (
              <ContestCard
                key={c.id}
                contest={c}
                onJoin={(contest) => setSelectedContestForJoin(contest)}
              />
            ))}
          </div>
        ) : (
          <Card className="bg-[#090d16] border border-slate-800 rounded-3xl p-12 text-center shadow-xl">
            <CardContent className="space-y-3 max-w-md mx-auto">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center">
                <EmojiEventsIcon sx={{ fontSize: 30, color: '#64748b' }} />
              </div>
              <h3 className="text-base font-bold text-white">No active competitions available</h3>
              <p className="text-xs text-slate-400">
                New challenges are being prepared. Check back soon or explore your registered contests!
              </p>
            </CardContent>
          </Card>
        )}
      </div>

      {/* JOIN CONTEST MODAL */}
      <JoinContestModal
        open={Boolean(selectedContestForJoin)}
        onClose={() => setSelectedContestForJoin(null)}
        contest={selectedContestForJoin}
        onSuccess={() => {
          fetchRecentContests();
        }}
      />

      {/* 💸 WITHDRAW PRIZE MONEY MODAL */}
      <Dialog
        open={withdrawOpen}
        onClose={withdrawing ? undefined : () => setWithdrawOpen(false)}
        maxWidth="xs"
        fullWidth
        slotProps={{
          paper: {
            sx: {
              backgroundColor: '#090d16',
              border: '1px solid rgba(16, 185, 129, 0.4)',
              borderRadius: '24px',
              p: 1,
              color: '#f8fafc',
            },
          },
        }}
      >
        <DialogTitle sx={{ p: 2.5, pb: 1, color: '#34d399', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 1 }}>
          <MonetizationOnIcon />
          Withdraw Contest Prize Winnings
        </DialogTitle>

        <form onSubmit={handleWithdrawSubmit}>
          <DialogContent sx={{ p: 2.5, pt: 1 }} className="space-y-4 text-xs">
            <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/30 flex items-center justify-between">
              <span className="text-slate-300">Available Winning Balance:</span>
              <span className="font-extrabold text-emerald-300 font-mono text-base">₹{winningBalance}</span>
            </div>

            <div>
              <label className="text-slate-400 block font-bold mb-1">Withdrawal Amount (₹)</label>
              <TextField
                fullWidth
                size="small"
                type="number"
                value={withdrawAmount}
                onChange={(e) => setWithdrawAmount(e.target.value)}
                placeholder="Enter amount (e.g. 300)"
                InputProps={{
                  sx: { backgroundColor: '#020617', color: '#fff', borderRadius: '10px' },
                }}
              />
            </div>

            <div>
              <label className="text-slate-400 block font-bold mb-1">Transfer Destination</label>
              <RadioGroup
                row
                value={payoutMethod}
                onChange={(e) => setPayoutMethod(e.target.value)}
              >
                <FormControlLabel
                  value="UPI"
                  control={<Radio size="small" sx={{ color: '#10b981', '&.Mui-checked': { color: '#10b981' } }} />}
                  label={<span className="text-xs font-bold text-slate-200">UPI (Instant)</span>}
                />
                <FormControlLabel
                  value="BANK"
                  control={<Radio size="small" sx={{ color: '#10b981', '&.Mui-checked': { color: '#10b981' } }} />}
                  label={<span className="text-xs font-bold text-slate-200">Bank Transfer</span>}
                />
              </RadioGroup>
            </div>

            {payoutMethod === 'UPI' ? (
              <div>
                <label className="text-slate-400 block font-bold mb-1">UPI ID (VPA)</label>
                <TextField
                  fullWidth
                  size="small"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="e.g. yourname@oksbi or phone@upi"
                  InputProps={{
                    sx: { backgroundColor: '#020617', color: '#fff', borderRadius: '10px' },
                  }}
                />
              </div>
            ) : (
              <div className="space-y-2.5">
                <div>
                  <label className="text-slate-400 block font-bold mb-1">Account Holder Name</label>
                  <TextField
                    fullWidth
                    size="small"
                    value={accountHolderName}
                    onChange={(e) => setAccountHolderName(e.target.value)}
                    placeholder="Full name as per bank records"
                    InputProps={{
                      sx: { backgroundColor: '#020617', color: '#fff', borderRadius: '10px' },
                    }}
                  />
                </div>
                <div>
                  <label className="text-slate-400 block font-bold mb-1">Bank Account Number</label>
                  <TextField
                    fullWidth
                    size="small"
                    value={bankAccountNumber}
                    onChange={(e) => setBankAccountNumber(e.target.value)}
                    placeholder="Account number"
                    InputProps={{
                      sx: { backgroundColor: '#020617', color: '#fff', borderRadius: '10px' },
                    }}
                  />
                </div>
                <div>
                  <label className="text-slate-400 block font-bold mb-1">IFSC Code</label>
                  <TextField
                    fullWidth
                    size="small"
                    value={ifscCode}
                    onChange={(e) => setIfscCode(e.target.value.toUpperCase())}
                    placeholder="e.g. SBIN0001234"
                    InputProps={{
                      sx: { backgroundColor: '#020617', color: '#fff', borderRadius: '10px' },
                    }}
                  />
                </div>
              </div>
            )}

            <p className="text-[10px] text-slate-400 leading-relaxed pt-1">
              💡 Payouts are transferred directly to your payment method via Razorpay Payouts / IMPS.
            </p>
          </DialogContent>

          <DialogActions sx={{ p: 2.5, pt: 1, gap: 1 }}>
            <Button
              onClick={() => setWithdrawOpen(false)}
              variant="outlined"
              disabled={withdrawing}
              sx={{ borderColor: '#334155', color: '#94a3b8', fontSize: '0.8rem', textTransform: 'none' }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              color="success"
              disabled={withdrawing}
              sx={{
                fontSize: '0.8rem',
                fontWeight: 800,
                textTransform: 'none',
                px: 2.5,
                backgroundColor: '#059669',
                '&:hover': { backgroundColor: '#047857' },
              }}
            >
              {withdrawing ? <CircularProgress size={16} color="inherit" /> : 'Confirm & Withdraw 💸'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </div>
  );
};

export default StudentDashboardHome;
