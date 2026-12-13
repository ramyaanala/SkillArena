import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  CircularProgress,
  Typography,
  IconButton,
  Alert,
} from '@mui/material';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import CreditCardIcon from '@mui/icons-material/CreditCard';
import ShieldIcon from '@mui/icons-material/Shield';
import CloseIcon from '@mui/icons-material/Close';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import QuizIcon from '@mui/icons-material/Quiz';
import CodeIcon from '@mui/icons-material/Code';
import WebIcon from '@mui/icons-material/Web';
import { paymentAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useSnackbar } from '../../context/SnackbarContext';

// Helper to dynamically load Razorpay Checkout Script
const loadRazorpayScript = () => {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

const JoinContestModal = ({ open, onClose, contest, onJoinedSuccess }) => {
  const { user, refreshUserData } = useAuth();
  const { showSuccess } = useSnackbar();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [now] = useState(() => Date.now());

  if (!contest) return null;

  const contestId = contest.id || contest._id;
  const depositBal = user?.wallet?.balance || 0;
  const winningBal = user?.wallet?.winningBalance || 0;
  const totalWalletBal = depositBal + winningBal;
  const hasEnoughWalletBalance = totalWalletBal >= contest.entryFee;

  const startDateObj = new Date(contest.startTime || contest.createdAt);
  const durationMins = contest.durationMinutes || 60;
  const endDateObj = contest.endTime
    ? new Date(contest.endTime)
    : new Date(startDateObj.getTime() + durationMins * 60000);
  const isTimedOut = ['SETTLED', 'EVALUATING', 'REFUNDED'].includes(contest.status) || endDateObj.getTime() < now;

  const handlePostPaymentRedirect = async () => {
    if (refreshUserData) await refreshUserData();
    if (onJoinedSuccess) onJoinedSuccess(contest);
    onClose();
    // Redirect student to pre-start contest briefing & start button page
    navigate(`/dashboard/contests/${contestId}`);
  };

  // Option 1: Pay using Student Wallet Balance
  const handlePayWithWallet = async () => {
    if (isTimedOut) {
      setErrorMsg('This contest has ended / timed out. Registration is closed.');
      return;
    }
    try {
      setLoading(true);
      setErrorMsg('');

      const res = await paymentAPI.payWithWallet({ contestId });
      if (res.data && res.data.success) {
        showSuccess(res.data.message);
        setSuccessMsg(res.data.message);
        setTimeout(() => {
          handlePostPaymentRedirect();
        }, 800);
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to process wallet payment.');
      setLoading(false);
    }
  };

  // Option 2: Pay using Razorpay Gateway (UPI, Cards, NetBanking)
  const handlePayWithRazorpay = async () => {
    if (isTimedOut) {
      setErrorMsg('This contest has ended / timed out. Registration is closed.');
      return;
    }
    try {
      setLoading(true);
      setErrorMsg('');

      const isLoaded = await loadRazorpayScript();
      if (!isLoaded) {
        setErrorMsg('Razorpay payment gateway failed to initialize. Please check your internet connection.');
        setLoading(false);
        return;
      }

      // Step 1: Create Order on Backend
      const orderRes = await paymentAPI.createOrder({ contestId });
      if (!orderRes.data || !orderRes.data.success) {
        setErrorMsg(orderRes.data?.message || 'Failed to initiate payment order.');
        setLoading(false);
        return;
      }

      // If free contest, completed immediately
      if (orderRes.data.isFree) {
        showSuccess(orderRes.data.message);
        setSuccessMsg(orderRes.data.message);
        setTimeout(() => {
          handlePostPaymentRedirect();
        }, 600);
        return;
      }

      const { orderId, amount, currency, keyId } = orderRes.data;

      // Step 2: Open Razorpay Checkout Modal
      const options = {
        key: keyId,
        amount: amount,
        currency: currency || 'INR',
        name: 'SkillArena Competitions',
        description: `Contest Entry Fee: ${contest.title}`,
        image: 'https://cdn-icons-png.flaticon.com/512/3135/3135715.png',
        order_id: orderId,
        handler: async function (response) {
          try {
            setLoading(true);
            // Step 3: Cryptographic Verification on Backend
            const verifyRes = await paymentAPI.verifyPayment({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              contestId,
            });

            if (verifyRes.data && verifyRes.data.success) {
              showSuccess(verifyRes.data.message);
              setSuccessMsg(verifyRes.data.message);
              setTimeout(() => {
                handlePostPaymentRedirect();
              }, 800);
            }
          } catch (verErr) {
            setErrorMsg(verErr.response?.data?.message || 'Payment signature verification failed.');
          } finally {
            setLoading(false);
          }
        },
        prefill: {
          name: user?.name || '',
          email: user?.email || '',
        },
        theme: {
          color: '#6366f1',
        },
        modal: {
          ondismiss: function () {
            setLoading(false);
          },
        },
      };

      const razorpayInstance = new window.Razorpay(options);
      razorpayInstance.on('payment.failed', function (resp) {
        setErrorMsg(`Payment Failed: ${resp.error?.description || 'Transaction canceled'}`);
        setLoading(false);
      });
      razorpayInstance.open();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Error processing online payment.');
      setLoading(false);
    }
  };

  const getFormatIcon = (type) => {
    switch (type) {
      case 'CODING':
        return <CodeIcon sx={{ fontSize: 16, color: '#818cf8' }} />;
      case 'QUIZ':
        return <QuizIcon sx={{ fontSize: 16, color: '#34d399' }} />;
      default:
        return <WebIcon sx={{ fontSize: 16, color: '#c084fc' }} />;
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
      <DialogTitle sx={{ p: 3, pb: 1.5 }}>
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-emerald-500 flex items-center justify-center shadow-lg shadow-indigo-500/20 flex-shrink-0">
              <EmojiEventsIcon sx={{ color: '#ffffff', fontSize: 22 }} />
            </div>
            <div>
              <Typography variant="h6" className="font-extrabold text-white text-lg">
                Join Contest Arena
              </Typography>
              <Typography variant="caption" className="text-slate-400 font-medium">
                Pay entry fee and jump straight to the contest briefing
              </Typography>
            </div>
          </div>
          <IconButton onClick={onClose} disabled={loading} sx={{ color: '#94a3b8' }}>
            <CloseIcon />
          </IconButton>
        </div>
      </DialogTitle>

      <DialogContent sx={{ p: 3, pt: 1 }} className="space-y-4">
        {isTimedOut && (
          <Alert
            severity="error"
            sx={{
              backgroundColor: 'rgba(239, 68, 68, 0.15)',
              color: '#fca5a5',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              fontSize: '0.85rem',
              borderRadius: '14px',
            }}
          >
            <strong>Contest Concluded:</strong> This competition has ended / timed out. You cannot join or pay for this contest.
          </Alert>
        )}

        {errorMsg && (
          <Alert
            severity="error"
            sx={{
              backgroundColor: 'rgba(239, 68, 68, 0.1)',
              color: '#fca5a5',
              border: '1px solid rgba(239, 68, 68, 0.2)',
              fontSize: '0.8rem',
            }}
          >
            {errorMsg}
          </Alert>
        )}

        {successMsg && (
          <Alert
            severity="success"
            icon={<CheckCircleIcon />}
            sx={{
              backgroundColor: 'rgba(16, 185, 129, 0.1)',
              color: '#a7f3d0',
              border: '1px solid rgba(16, 185, 129, 0.2)',
              fontSize: '0.85rem',
            }}
          >
            {successMsg}
          </Alert>
        )}

        {/* Contest Summary Card */}
        <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              {getFormatIcon(contest.taskType)}
              <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                {contest.taskType} Challenge
              </span>
            </div>
            <span className="text-xs text-slate-400 font-medium">
              Duration: {contest.durationMinutes || 60}m
            </span>
          </div>

          <h3 className="text-base font-extrabold text-white">{contest.title}</h3>
          <p className="text-xs text-slate-400 line-clamp-2">{contest.description}</p>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-2 border-t border-slate-800 text-xs">
            <div>
              <span className="text-slate-500 block text-[10px]">Entry Fee</span>
              <span className="font-extrabold text-white font-mono text-sm">
                {contest.entryFee === 0 ? 'FREE' : `₹${contest.entryFee}`}
              </span>
            </div>

            <div>
              <span className="text-slate-500 block text-[10px]">Prize Pool</span>
              <span className="font-extrabold text-emerald-400 font-mono text-sm">
                ₹{contest.prizePool}
              </span>
            </div>

            <div>
              <span className="text-slate-500 block text-[10px]">Min Target</span>
              <span className="font-bold text-slate-300 font-mono text-sm">
                {contest.currentEntries || 0} / {contest.minEntries} seats
              </span>
            </div>
          </div>
        </div>

        {/* Student Wallet Status Strip */}
        <div className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <AccountBalanceWalletIcon sx={{ color: '#818cf8', fontSize: 20 }} />
            <div>
              <span className="text-[10px] text-slate-400 font-semibold block uppercase">
                Your Available Balance
              </span>
              <span className="text-sm font-extrabold text-emerald-400 font-mono">
                ₹{totalWalletBal}{' '}
                <span className="text-[10px] text-slate-400 font-normal">
                  (Deposit: ₹{depositBal}, Winnings: ₹{winningBal})
                </span>
              </span>
            </div>
          </div>

          {hasEnoughWalletBalance ? (
            <span className="text-[11px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
              ✓ Funds Available
            </span>
          ) : (
            <span className="text-[11px] font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
              Top-up Needed
            </span>
          )}
        </div>

        {/* 100% Refund Escrow Notice */}
        <div className="flex items-start space-x-2.5 p-3 rounded-xl bg-emerald-950/20 border border-emerald-500/20 text-xs">
          <ShieldIcon sx={{ color: '#34d399', fontSize: 18, mt: 0.2, flexShrink: 0 }} />
          <p className="text-slate-300 text-[11px] leading-relaxed">
            <strong className="text-emerald-400">100% Refund Guarantee:</strong> If this contest does not reach its minimum entry threshold ({contest.minEntries} entries), your fee of ₹{contest.entryFee} will be instantly refunded to your wallet.
          </p>
        </div>
      </DialogContent>

      <DialogActions sx={{ p: 3, pt: 1, flexDirection: 'column', gap: 1.5 }}>
        {/* Option 1: Pay with Wallet (If sufficient funds) */}
        {hasEnoughWalletBalance && contest.entryFee > 0 && (
          <Button
            fullWidth
            variant="contained"
            color="primary"
            disabled={loading || isTimedOut}
            startIcon={<AccountBalanceWalletIcon />}
            onClick={handlePayWithWallet}
            sx={{
              py: 1.25,
              fontSize: '0.85rem',
              fontWeight: 700,
              textTransform: 'none',
              borderRadius: '12px',
              boxShadow: '0 4px 14px rgba(99, 102, 241, 0.4)',
            }}
          >
            {loading ? (
              <CircularProgress size={18} color="inherit" />
            ) : isTimedOut ? (
              '⌛ Contest Ended (Time Out)'
            ) : (
              `Pay ₹${contest.entryFee} from Wallet & Start ➔`
            )}
          </Button>
        )}

        {/* Option 2: Pay with Razorpay */}
        {contest.entryFee > 0 && (
          <Button
            fullWidth
            variant={hasEnoughWalletBalance ? 'outlined' : 'contained'}
            color={hasEnoughWalletBalance ? 'inherit' : 'primary'}
            disabled={loading || isTimedOut}
            startIcon={<CreditCardIcon />}
            onClick={handlePayWithRazorpay}
            sx={{
              py: 1.25,
              fontSize: '0.85rem',
              fontWeight: 700,
              textTransform: 'none',
              borderRadius: '12px',
              borderColor: '#334155',
              backgroundColor: !hasEnoughWalletBalance ? '#6366f1' : 'transparent',
              color: '#ffffff',
              '&:hover': {
                borderColor: '#6366f1',
                backgroundColor: !hasEnoughWalletBalance ? '#4f46e5' : 'rgba(99, 102, 241, 0.1)',
              },
            }}
          >
            {loading ? (
              <CircularProgress size={18} color="inherit" />
            ) : isTimedOut ? (
              '⌛ Registration Closed (Time Out)'
            ) : (
              `Pay ₹${contest.entryFee} with Razorpay (UPI / Cards) ➔`
            )}
          </Button>
        )}

        {/* Free Contest Button */}
        {contest.entryFee === 0 && (
          <Button
            fullWidth
            variant="contained"
            color="success"
            disabled={loading || isTimedOut}
            onClick={handlePayWithRazorpay}
            sx={{
              py: 1.25,
              fontSize: '0.85rem',
              fontWeight: 700,
              textTransform: 'none',
              borderRadius: '12px',
            }}
          >
            {loading ? (
              <CircularProgress size={18} color="inherit" />
            ) : isTimedOut ? (
              '⌛ Registration Closed (Time Out)'
            ) : (
              'Join Free Competition 🚀'
            )}
          </Button>
        )}

        <Button
          fullWidth
          onClick={onClose}
          disabled={loading}
          sx={{
            color: '#94a3b8',
            fontSize: '0.75rem',
            textTransform: 'none',
          }}
        >
          Cancel
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default JoinContestModal;
