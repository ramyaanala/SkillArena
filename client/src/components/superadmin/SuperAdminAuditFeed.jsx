import React from 'react';
import { Card, CardContent, Chip, Button } from '@mui/material';
import HistoryIcon from '@mui/icons-material/History';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import ReplayIcon from '@mui/icons-material/Replay';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { useNavigate } from 'react-router-dom';

const SuperAdminAuditFeed = ({ logs = [] }) => {
  const navigate = useNavigate();

  const getLogIcon = (type) => {
    switch (type) {
      case 'trophy':
        return (
          <div className="w-8 h-8 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center flex-shrink-0 text-emerald-400">
            <EmojiEventsIcon sx={{ fontSize: 16 }} />
          </div>
        );
      case 'refund':
        return (
          <div className="w-8 h-8 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center flex-shrink-0 text-amber-400">
            <ReplayIcon sx={{ fontSize: 16 }} />
          </div>
        );
      case 'entry':
        return (
          <div className="w-8 h-8 rounded-xl bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center flex-shrink-0 text-indigo-400">
            <ArrowDownwardIcon sx={{ fontSize: 16 }} />
          </div>
        );
      case 'wallet':
      default:
        return (
          <div className="w-8 h-8 rounded-xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center flex-shrink-0 text-purple-400">
            <ArrowUpwardIcon sx={{ fontSize: 16 }} />
          </div>
        );
    }
  };

  return (
    <Card className="bg-[#090d16] border border-slate-800 rounded-2xl shadow-xl flex flex-col justify-between">
      <CardContent className="p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-extrabold text-white flex items-center gap-2">
              <HistoryIcon className="text-indigo-400" />
              Live Platform Audit Stream
            </h3>
            <p className="text-xs text-slate-400">
              Real-time audit log of student registrations, prize payouts, and direct refunds.
            </p>
          </div>
          <Chip label="Live Stream" size="small" color="primary" sx={{ height: 20, fontSize: '0.65rem', fontWeight: 800 }} />
        </div>

        {/* Feed List */}
        {logs.length > 0 ? (
          <div className="space-y-2.5 max-h-[360px] overflow-y-auto pr-1">
            {logs.map((log) => (
              <div
                key={log.id}
                className="p-3 rounded-xl bg-slate-950/70 border border-slate-800/80 flex items-start space-x-3 transition-colors hover:border-slate-700"
              >
                {getLogIcon(log.iconType)}

                <div className="flex-1 min-w-0 space-y-0.5">
                  <div className="flex items-center justify-between gap-1">
                    <p className="text-xs font-bold text-white leading-tight truncate">
                      {log.action}
                    </p>
                    <span className="text-[10px] text-slate-500 font-mono flex-shrink-0">
                      {log.createdAt ? new Date(log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-400 pt-0.5">
                    <span className="font-mono text-slate-300">
                      Channel: <strong className="text-indigo-300 uppercase">{log.channel || 'RAZORPAY'}</strong>
                    </span>
                    <span className="font-mono text-[10px] text-slate-500 truncate max-w-[120px]">
                      Ref: {log.ref}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-8 rounded-xl bg-slate-950/60 border border-slate-800 text-center space-y-2">
            <HistoryIcon sx={{ fontSize: 36, color: '#64748b' }} />
            <p className="text-sm font-semibold text-slate-300">No activity recorded yet</p>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Platform transactions and participant actions will appear here live.
            </p>
          </div>
        )}
      </CardContent>

      <div className="p-4 pt-0 border-t border-slate-800/60 mt-auto">
        <Button
          fullWidth
          size="small"
          variant="text"
          endIcon={<ArrowForwardIcon />}
          onClick={() => navigate('/super-admin/transactions')}
          sx={{ textTransform: 'none', color: '#818cf8', fontWeight: 700, fontSize: '0.8rem' }}
        >
          View Complete Financial Audit Logs
        </Button>
      </div>
    </Card>
  );
};

export default SuperAdminAuditFeed;
