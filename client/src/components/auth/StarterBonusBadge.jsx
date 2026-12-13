import React from 'react';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';

const StarterBonusBadge = ({ amount = '100' }) => {
  return (
    <div className="p-3.5 rounded-xl bg-gradient-to-r from-indigo-950/70 to-emerald-950/70 border border-emerald-500/30 flex items-center justify-between">
      <div className="flex items-center space-x-2.5">
        <AccountBalanceWalletIcon className="text-emerald-400 text-xl" />
        <div>
          <p className="text-xs font-bold text-white">Starter Bonus Included</p>
          <p className="text-[11px] text-slate-400">₹{amount} credits auto-credited upon verification</p>
        </div>
      </div>
      <span className="text-sm font-extrabold text-emerald-400 bg-emerald-950/90 px-2.5 py-1 rounded-lg border border-emerald-500/40">
        +₹{amount}
      </span>
    </div>
  );
};

export default StarterBonusBadge;
