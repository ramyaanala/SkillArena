import React from 'react';
import { Link } from 'react-router-dom';
import { Chip } from '@mui/material';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';

const AuthHeader = ({ title, subtitle, badgeIcon, badgeLabel }) => {
  return (
    <div className="text-center space-y-2">
      <Link
        to="/"
        className="inline-flex items-center space-x-2 text-white no-underline group"
      >
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-600 to-emerald-400 flex items-center justify-center shadow-lg shadow-indigo-500/25 group-hover:scale-105 transition-transform duration-200">
          <EmojiEventsIcon className="text-white text-3xl" />
        </div>
      </Link>

      <div className="flex items-center justify-center gap-2">
        <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
          {title}
        </h2>
        {badgeLabel && (
          <Chip
            icon={badgeIcon}
            label={badgeLabel}
            color="primary"
            size="small"
            sx={{ fontWeight: 600 }}
          />
        )}
      </div>

      {subtitle && <p className="text-sm text-slate-400">{subtitle}</p>}
    </div>
  );
};

export default AuthHeader;
