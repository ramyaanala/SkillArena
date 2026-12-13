import React from 'react';
import { Avatar } from '@mui/material';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import TimerIcon from '@mui/icons-material/Timer';
import MonetizationOnIcon from '@mui/icons-material/MonetizationOn';
import FlashOnIcon from '@mui/icons-material/FlashOn';

// Helper to format seconds into "Xm Ys" (e.g. 4m 32s)
const formatDuration = (totalSeconds) => {
  if (totalSeconds === undefined || totalSeconds === null || isNaN(totalSeconds)) return '--';
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  if (mins === 0) return `${secs}s`;
  return `${mins}m ${secs.toString().padStart(2, '0')}s`;
};

const ContestTopRankersPodium = ({
  top3 = [],
  myRank = null,
  prizePool = 0,
  contestStatus = 'RUNNING',
  winner = null,
  isWinner = false,
  title = null,
}) => {
  const rank1 = top3[0] || null;
  const rank2 = top3[1] || null;
  const rank3 = top3[2] || null;

  const isContestSettled = contestStatus === 'SETTLED' && Boolean(winner);
  const isUserConfirmedWinner =
    Boolean(isWinner) ||
    (isContestSettled && winner && (myRank?.user?.id === winner._id || myRank?.user?.id === winner.id));

  const isUserCurrentlyFirst = myRank && Number(myRank.rank) === 1;

  const getRankBadgeStyle = (rank) => {
    switch (rank) {
      case 1:
        return {
          title: isContestSettled ? '1st Place Champion 👑' : '1st Place (Current Leader)',
          borderColor: isContestSettled ? 'border-amber-400/70' : 'border-indigo-500/50',
          shadow: isContestSettled
            ? 'shadow-[0_0_25px_rgba(245,158,11,0.25)]'
            : 'shadow-[0_0_20px_rgba(99,102,241,0.2)]',
          bgGradient: isContestSettled
            ? 'bg-gradient-to-b from-amber-500/20 via-slate-950 to-slate-950'
            : 'bg-gradient-to-b from-indigo-500/15 via-slate-950 to-slate-950',
          badgeBg: isContestSettled ? 'bg-amber-400 text-slate-950' : 'bg-indigo-500 text-white',
          avatarRing: isContestSettled
            ? 'ring-2 ring-amber-400 ring-offset-2 ring-offset-slate-950'
            : 'ring-2 ring-indigo-400 ring-offset-2 ring-offset-slate-950',
          scoreColor: isContestSettled ? 'text-amber-400' : 'text-indigo-300',
          iconColor: isContestSettled ? '#f59e0b' : '#818cf8',
        };
      case 2:
        return {
          title: '2nd Place',
          borderColor: 'border-slate-300/40',
          shadow: 'shadow-[0_0_20px_rgba(203,213,225,0.15)]',
          bgGradient: 'bg-gradient-to-b from-slate-400/15 via-slate-950 to-slate-950',
          badgeBg: 'bg-slate-300 text-slate-950',
          avatarRing: 'ring-2 ring-slate-300 ring-offset-2 ring-offset-slate-950',
          scoreColor: 'text-slate-200',
          iconColor: '#cbd5e1',
        };
      case 3:
      default:
        return {
          title: '3rd Place',
          borderColor: 'border-amber-700/40',
          shadow: 'shadow-[0_0_20px_rgba(180,83,9,0.15)]',
          bgGradient: 'bg-gradient-to-b from-amber-700/15 via-slate-950 to-slate-950',
          badgeBg: 'bg-amber-600 text-white',
          avatarRing: 'ring-2 ring-amber-600 ring-offset-2 ring-offset-slate-950',
          scoreColor: 'text-amber-500',
          iconColor: '#d97706',
        };
    }
  };

  const renderPodiumCard = (entry, rankNumber, isCenter = false) => {
    const style = getRankBadgeStyle(rankNumber);

    if (!entry) {
      return (
        <div
          className={`flex flex-col items-center justify-center p-4 rounded-2xl border border-dashed border-slate-800/80 bg-slate-950/40 text-center ${
            isCenter ? 'order-1 sm:order-2 py-6' : rankNumber === 2 ? 'order-2 sm:order-1' : 'order-3'
          }`}
        >
          <div className="w-10 h-10 rounded-full bg-slate-900 flex items-center justify-center text-slate-600 text-sm font-bold mb-2">
            #{rankNumber}
          </div>
          <span className="text-xs text-slate-500 font-semibold">{style.title}</span>
          <span className="text-[10px] text-slate-600 mt-1">Awaiting competitor</span>
        </div>
      );
    }

    const userName = entry.user?.name || 'Anonymous Competitor';
    const initials = userName
      .split(' ')
      .map((n) => n[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();

    return (
      <div
        className={`flex flex-col items-center p-4 rounded-2xl border ${style.borderColor} ${style.bgGradient} ${style.shadow} transition-all duration-300 relative ${
          isCenter ? 'order-1 sm:order-2 sm:-translate-y-2 py-6' : rankNumber === 2 ? 'order-2 sm:order-1' : 'order-3'
        }`}
      >
        {/* Crown / Top Badge for Rank 1 */}
        {rankNumber === 1 && (
          <div
            className={`absolute -top-3.5 text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full flex items-center gap-1 shadow-md ${
              isContestSettled
                ? 'bg-gradient-to-r from-amber-400 to-amber-600 text-slate-950'
                : 'bg-gradient-to-r from-indigo-500 to-purple-600 text-white'
            }`}
          >
            {isContestSettled ? (
              <>
                <EmojiEventsIcon sx={{ fontSize: 13 }} />
                Official Champion
              </>
            ) : (
              <>
                <FlashOnIcon sx={{ fontSize: 13 }} />
                Current Leader
              </>
            )}
          </div>
        )}

        {/* Avatar & Rank Ribbon */}
        <div className="relative mt-1 mb-2">
          <Avatar
            src={entry.user?.avatar}
            sx={{
              width: isCenter ? 54 : 44,
              height: isCenter ? 54 : 44,
              bgcolor:
                rankNumber === 1
                  ? isContestSettled
                    ? '#b45309'
                    : '#4338ca'
                  : rankNumber === 2
                  ? '#475569'
                  : '#78350f',
              fontSize: isCenter ? '1.1rem' : '0.9rem',
              fontWeight: 800,
            }}
            className={style.avatarRing}
          >
            {initials}
          </Avatar>
          <span
            className={`absolute -bottom-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-extrabold shadow-md ${style.badgeBg}`}
          >
            {rankNumber}
          </span>
        </div>

        {/* Student Name */}
        <p className="text-xs font-bold text-white max-w-[130px] truncate text-center mt-1">
          {userName}
        </p>

        {/* Score */}
        <div className="mt-2 text-center">
          <span className="text-[10px] uppercase font-bold text-slate-400 block">Score</span>
          <span className={`text-base font-extrabold font-mono ${style.scoreColor}`}>
            {entry.score !== undefined && entry.score !== null ? `${entry.score} pts` : '--'}
          </span>
        </div>

        {/* Time Taken */}
        <div className="mt-1 flex items-center gap-1 text-[11px] text-amber-400/90 font-mono font-semibold">
          <TimerIcon sx={{ fontSize: 13 }} />
          {formatDuration(entry.timeTakenSeconds)}
        </div>

        {/* Prize Pool Tag on Rank 1 */}
        {rankNumber === 1 && prizePool > 0 && (
          <div
            className={`mt-2.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold font-mono flex items-center gap-1 border ${
              isContestSettled
                ? 'bg-emerald-950/80 border-emerald-500/40 text-emerald-300'
                : 'bg-indigo-950/80 border-indigo-500/40 text-indigo-300'
            }`}
          >
            <MonetizationOnIcon sx={{ fontSize: 12, color: isContestSettled ? '#34d399' : '#818cf8' }} />
            {isContestSettled ? `Prize Awarded: ₹${prizePool.toLocaleString('en-IN')}` : `Prize Pool: ₹${prizePool.toLocaleString('en-IN')}`}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="p-5 rounded-2xl bg-[#090d16] border border-slate-800 space-y-4 shadow-xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
        <div className="flex items-center space-x-2.5">
          <div
            className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 border ${
              isContestSettled
                ? 'bg-amber-500/10 border-amber-500/30'
                : 'bg-indigo-500/10 border-indigo-500/30'
            }`}
          >
            {isContestSettled ? (
              <EmojiEventsIcon sx={{ color: '#f59e0b', fontSize: 18 }} />
            ) : (
              <FlashOnIcon sx={{ color: '#818cf8', fontSize: 18 }} />
            )}
          </div>
          <div>
            <h4 className="text-sm font-extrabold text-white leading-tight flex items-center gap-1.5">
              {title || (isContestSettled ? '🏆 Official Competition Results & Winners Podium' : '🏆 Live Competition Standings & Top Performers')}
            </h4>
            <p className="text-[11px] text-slate-400">
              {isContestSettled
                ? 'Competition concluded. The official winner has been declared and prize distributed.'
                : 'Live rankings based on submissions. Winners will be officially announced upon contest conclusion.'}
            </p>
          </div>
        </div>

        {prizePool > 0 && (
          <div className="flex items-center gap-1 text-xs font-extrabold text-emerald-400 bg-emerald-950/40 border border-emerald-500/30 px-3 py-1 rounded-xl self-start sm:self-auto font-mono">
            <span>Prize Pool:</span>
            <span>₹{prizePool.toLocaleString('en-IN')}</span>
          </div>
        )}
      </div>

      {/* 🏆 CASE A: CONTEST IS OFFICIALLY SETTLED AND THIS STUDENT WON */}
      {isUserConfirmedWinner && prizePool > 0 && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/25 via-emerald-500/20 to-amber-500/25 border border-amber-400/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-[0_0_25px_rgba(245,158,11,0.25)]">
          <div className="flex items-center space-x-3">
            <div className="w-11 h-11 rounded-2xl bg-amber-500/30 border border-amber-400 flex items-center justify-center text-2xl flex-shrink-0 shadow-md">
              👑
            </div>
            <div>
              <span className="text-[10px] uppercase font-extrabold text-amber-400 tracking-wider block">
                OFFICIAL COMPETITION WINNER
              </span>
              <h4 className="text-sm font-extrabold text-white">
                🎉 Congratulations! You Won 1st Place!
              </h4>
              <p className="text-xs text-slate-200">
                You took 1st place in this challenge! Your prize of{' '}
                <strong className="text-emerald-300 font-mono">₹{prizePool.toLocaleString('en-IN')}</strong> has been
                sent directly to your original payment method in Razorpay (UPI / Card).
              </p>
            </div>
          </div>

          <div className="px-4 py-2 rounded-xl bg-emerald-950/80 border border-emerald-400 text-emerald-300 font-extrabold font-mono text-sm self-end sm:self-auto shadow-lg flex items-center gap-1.5">
            <EmojiEventsIcon sx={{ fontSize: 18, color: '#34d399' }} />
            <span>+ ₹{prizePool.toLocaleString('en-IN')} Sent to Razorpay</span>
          </div>
        </div>
      )}

      {/* ⚡ CASE B: CONTEST IS STILL ONGOING / NOT SETTLED, BUT STUDENT IS CURRENTLY RANK 1 */}
      {!isContestSettled && isUserCurrentlyFirst && (
        <div className="p-3.5 rounded-2xl bg-gradient-to-r from-indigo-950/60 via-slate-900 to-indigo-950/60 border border-indigo-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs shadow-md">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-xl bg-indigo-500/20 border border-indigo-400/40 flex items-center justify-center text-base flex-shrink-0">
              ⚡
            </div>
            <div>
              <span className="text-[10px] uppercase font-extrabold text-indigo-300 tracking-wider block">
                LIVE STANDINGS LEADER
              </span>
              <h4 className="text-xs font-bold text-white">
                You are currently in 1st Place!
              </h4>
              <p className="text-[11px] text-slate-400">
                Rankings remain live. Official winner & prize distribution will be announced once the competition closes.
              </p>
            </div>
          </div>

          {prizePool > 0 && (
            <div className="px-3 py-1 rounded-lg bg-indigo-950/80 border border-indigo-500/40 text-indigo-300 font-mono font-bold text-xs self-end sm:self-auto">
              Prize Pool: ₹{prizePool.toLocaleString('en-IN')}
            </div>
          )}
        </div>
      )}

      {/* 3-Column Podium Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 pt-2">
        {renderPodiumCard(rank2, 2, false)}
        {renderPodiumCard(rank1, 1, true)}
        {renderPodiumCard(rank3, 3, false)}
      </div>

      {/* Current Student's Rank Callout Banner */}
      {myRank && (
        <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-center space-x-2">
            <span
              className={`w-6 h-6 rounded-full flex items-center justify-center font-extrabold text-xs ${
                isUserConfirmedWinner
                  ? 'bg-amber-500 text-slate-950'
                  : myRank.rank === 1
                  ? 'bg-indigo-500 text-white'
                  : myRank.rank === 2
                  ? 'bg-slate-300 text-slate-950'
                  : myRank.rank === 3
                  ? 'bg-amber-700 text-white'
                  : 'bg-slate-800 text-slate-300'
              }`}
            >
              #{myRank.rank}
            </span>
            <span className="text-slate-300">
              Your Position:{' '}
              <strong className="text-white font-extrabold">
                Rank #{myRank.rank} {isUserConfirmedWinner ? '(Declared Winner 👑)' : myRank.rank === 1 ? '(Current Leader ⚡)' : ''}
              </strong>{' '}
              of <strong className="text-white font-extrabold">{myRank.totalParticipants} competitors</strong>
            </span>
          </div>

          <div className="flex items-center gap-3 self-end sm:self-auto text-[11px] font-mono">
            <span className="text-emerald-400 font-bold">Score: {myRank.score} pts</span>
            <span className="text-amber-400 font-bold flex items-center gap-0.5">
              <TimerIcon sx={{ fontSize: 12 }} />
              {formatDuration(myRank.timeTakenSeconds)}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default ContestTopRankersPodium;
