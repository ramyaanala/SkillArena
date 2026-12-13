import React, { useState } from 'react';
import ContestCard from './ContestCard';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';

const ContestsGrid = ({
  contests = [],
  isAuthenticated = false,
  onJoinClick,
  title = 'Live & Released Competitions',
  subtitle = 'Choose a task format, compete with other students, and win prizes.',
}) => {
  const [filterType, setFilterType] = useState('ALL');

  const filteredContests = contests.filter((c) => {
    if (filterType === 'ALL') return true;
    return c.taskType === filterType;
  });

  return (
    <div className="space-y-6">
      {/* Header & Filter Controls */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h3 className="text-xl sm:text-2xl font-extrabold text-white flex items-center gap-2">
            <EmojiEventsIcon className="text-amber-400" />
            {title}
          </h3>
          <p className="text-xs text-slate-400 mt-1">{subtitle}</p>
        </div>

        {/* Task Format Filter Pills */}
        <div className="flex bg-slate-950 p-1.5 rounded-2xl border border-slate-800 text-xs self-start sm:self-auto">
          {[
            { id: 'ALL', label: 'All Tasks' },
            { id: 'QUIZ', label: 'MCQ Quizzes' },
            { id: 'CODING', label: 'Coding IDE' },
            { id: 'TEMPLATE', label: 'Templates' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilterType(tab.id)}
              className={`px-3 py-1.5 rounded-xl font-bold text-xs transition-colors cursor-pointer border-0 ${
                filterType === tab.id
                  ? 'bg-indigo-600 text-white'
                  : 'bg-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Contests Grid */}
      {filteredContests.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {filteredContests.map((contest) => (
            <ContestCard
              key={contest.id}
              contest={contest}
              isAuthenticated={isAuthenticated}
              onJoinClick={onJoinClick}
            />
          ))}
        </div>
      ) : (
        <div className="p-12 rounded-2xl bg-slate-900/60 border border-slate-800 text-center space-y-3">
          <EmojiEventsIcon sx={{ fontSize: 44, color: '#64748b' }} />
          <p className="text-base font-bold text-slate-300">No active competitions in this category</p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Super Admin and Host Admins can create and release new Quiz, Coding, or Template challenges. Check back shortly!
          </p>
        </div>
      )}
    </div>
  );
};

export default ContestsGrid;
