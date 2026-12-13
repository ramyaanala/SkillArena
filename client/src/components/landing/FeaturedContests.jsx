import React from 'react';
import { Link } from 'react-router-dom';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { ContestCard } from '../contests';

const FeaturedContests = ({ contests = [], isAuthenticated = false }) => {
  return (
    <section id="contests" className="py-16 bg-slate-900/40 border-t border-slate-800/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-10">
          <div>
            <h2 className="text-xs font-bold uppercase tracking-widest text-emerald-400 mb-2">
              Live & Released Arenas
            </h2>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-white">
              Featured Skill Competitions
            </h3>
          </div>
          <Link
            to={isAuthenticated ? '/dashboard' : '/register'}
            className="mt-4 sm:mt-0 text-sm font-semibold text-indigo-400 hover:text-indigo-300 inline-flex items-center gap-1 no-underline"
          >
            <span>{isAuthenticated ? 'Go to Student Dashboard' : 'Explore all tasks & join (+₹100)'}</span>
            <ArrowForwardIcon sx={{ fontSize: 16 }} />
          </Link>
        </div>

        {contests.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {contests.slice(0, 6).map((contest) => (
              <ContestCard
                key={contest.id}
                contest={contest}
                isAuthenticated={isAuthenticated}
              />
            ))}
          </div>
        ) : (
          <div className="p-12 rounded-2xl bg-slate-950/60 border border-slate-800 text-center space-y-3">
            <p className="text-base font-bold text-white">New Competitions Are Being Prepared</p>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              Super Admin and Host Administrators release daily Quiz, Coding, and Template challenges. Register today to claim your ₹100 welcome bonus!
            </p>
          </div>
        )}
      </div>
    </section>
  );
};

export default FeaturedContests;
