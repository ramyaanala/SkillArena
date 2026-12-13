import React from 'react';
import { Card, CardContent, Chip } from '@mui/material';
import MonetizationOnIcon from '@mui/icons-material/MonetizationOn';
import ReplayIcon from '@mui/icons-material/Replay';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import SchoolIcon from '@mui/icons-material/School';

const SuperAdminStats = ({ stats = null }) => {
  const financial = stats?.financial || {};
  const contests = stats?.contests || {};
  const users = stats?.users || {};

  const totalEarned = financial.totalRevenue || 0;
  const netEarned = financial.netRevenueEarned !== undefined ? financial.netRevenueEarned : Math.max(0, totalEarned - (financial.totalRefunded || 0));
  const refundAmount = financial.totalRefunded || 0;
  const totalPrizeAmounts = financial.totalPrizeAmounts || ((financial.totalPrizesPaid || 0) + (financial.activePrizeEscrow || 0));
  const prizesPaid = financial.totalPrizesPaid || 0;
  const activeEscrow = financial.activePrizeEscrow || 0;

  const cards = [
    {
      title: 'Amount We Earned',
      value: `₹${totalEarned.toLocaleString('en-IN')}`,
      tag: `+₹${netEarned.toLocaleString('en-IN')} Net Margin`,
      tagColor: 'success',
      subtitle: 'Total entry fees & deposits collected from students',
      icon: <MonetizationOnIcon sx={{ fontSize: 24, color: '#34d399' }} />,
      glowColor: 'emerald',
      bgGradient: 'from-emerald-950/30 via-slate-900 to-slate-900',
      borderColor: 'rgba(52, 211, 153, 0.35)',
      valueColor: 'text-emerald-400',
    },
    {
      title: 'Refund Amount',
      value: `₹${refundAmount.toLocaleString('en-IN')}`,
      tag: 'Direct Razorpay / UPI',
      tagColor: 'warning',
      subtitle: 'Dispatched back to student original payment methods',
      icon: <ReplayIcon sx={{ fontSize: 24, color: '#fbbf24' }} />,
      glowColor: 'amber',
      bgGradient: 'from-amber-950/30 via-slate-900 to-slate-900',
      borderColor: 'rgba(251, 191, 36, 0.35)',
      valueColor: 'text-amber-400',
    },
    {
      title: 'Total Prize Amounts',
      value: `₹${totalPrizeAmounts.toLocaleString('en-IN')}`,
      tag: `₹${prizesPaid.toLocaleString('en-IN')} Dispatched 👑`,
      tagColor: 'primary',
      subtitle: `₹${activeEscrow.toLocaleString('en-IN')} locked in active tournaments`,
      icon: <EmojiEventsIcon sx={{ fontSize: 24, color: '#818cf8' }} />,
      glowColor: 'indigo',
      bgGradient: 'from-indigo-950/30 via-slate-900 to-slate-900',
      borderColor: 'rgba(99, 102, 241, 0.35)',
      valueColor: 'text-indigo-400',
    },
    {
      title: 'Active Tournaments',
      value: `${contests.activeContests || 0} Live`,
      tag: `${contests.totalSubmissions || 0} Submissions`,
      tagColor: 'info',
      subtitle: `${users.totalStudents || 0} registered students • ${contests.settledContests || 0} settled`,
      icon: <SchoolIcon sx={{ fontSize: 24, color: '#38bdf8' }} />,
      glowColor: 'sky',
      bgGradient: 'from-sky-950/30 via-slate-900 to-slate-900',
      borderColor: 'rgba(56, 189, 248, 0.35)',
      valueColor: 'text-sky-400',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
      {cards.map((stat, idx) => (
        <Card
          key={idx}
          className={`bg-gradient-to-b ${stat.bgGradient} rounded-3xl shadow-2xl transition-all duration-200 hover:-translate-y-1`}
          sx={{
            border: `1px solid ${stat.borderColor}`,
            backgroundColor: '#090d16',
          }}
        >
          <CardContent className="p-5 sm:p-6 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-300">
                {stat.title}
              </span>
              <div className="w-10 h-10 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-center shadow-inner">
                {stat.icon}
              </div>
            </div>

            <div>
              <div className="flex items-baseline justify-between gap-2">
                <span className={`text-2xl sm:text-3xl font-black font-mono tracking-tight ${stat.valueColor}`}>
                  {stat.value}
                </span>
                <Chip
                  label={stat.tag}
                  size="small"
                  color={stat.tagColor}
                  sx={{ height: 20, fontSize: '0.65rem', fontWeight: 800 }}
                />
              </div>
              <p className="text-[11px] text-slate-400 mt-2.5 pt-2 border-t border-slate-800/80 leading-tight">
                {stat.subtitle}
              </p>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

export default SuperAdminStats;
