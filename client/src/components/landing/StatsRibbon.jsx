import React from 'react';

const StatsRibbon = () => {
  return (
    <section className="bg-slate-900/60 border-y border-slate-800/80 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          <div className="p-4 rounded-xl bg-slate-950/40 border border-slate-800">
            <p className="text-2xl sm:text-3xl font-extrabold text-emerald-400">₹50,000+</p>
            <p className="text-xs text-slate-400 mt-1 uppercase tracking-wider font-medium">
              Prizes Awarded
            </p>
          </div>
          <div className="p-4 rounded-xl bg-slate-950/40 border border-slate-800">
            <p className="text-2xl sm:text-3xl font-extrabold text-indigo-400">100%</p>
            <p className="text-xs text-slate-400 mt-1 uppercase tracking-wider font-medium">
              Refund if Min Unmet
            </p>
          </div>
          <div className="p-4 rounded-xl bg-slate-950/40 border border-slate-800">
            <p className="text-2xl sm:text-3xl font-extrabold text-purple-400">3 Types</p>
            <p className="text-xs text-slate-400 mt-1 uppercase tracking-wider font-medium">
              Quiz, Code & Project
            </p>
          </div>
          <div className="p-4 rounded-xl bg-slate-950/40 border border-slate-800">
            <p className="text-2xl sm:text-3xl font-extrabold text-amber-400">&lt; 10 min</p>
            <p className="text-xs text-slate-400 mt-1 uppercase tracking-wider font-medium">
              Instant Settlement
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};

export default StatsRibbon;
