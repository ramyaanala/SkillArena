import React from 'react';
import SecurityIcon from '@mui/icons-material/Security';

const GuaranteeBanner = () => {
  return (
    <section className="py-12 bg-gradient-to-r from-indigo-950/60 via-slate-900 to-emerald-950/60 border-y border-slate-800">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-4">
        <SecurityIcon sx={{ fontSize: 44, color: '#34d399' }} />
        <h3 className="text-2xl sm:text-3xl font-extrabold text-white">
          100% Minimum Participant Guarantee
        </h3>
        <p className="text-sm text-slate-300 max-w-2xl mx-auto leading-relaxed">
          Every contest has a mandatory minimum participant threshold set by the Admin.
          If a contest does not meet its minimum participant target by the deadline,
          all registered students receive an **instant, 100% automatic refund** back to their wallet.
        </p>
      </div>
    </section>
  );
};

export default GuaranteeBanner;
