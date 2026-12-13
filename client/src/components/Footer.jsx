import React from 'react';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import SecurityIcon from '@mui/icons-material/Security';
import GroupsIcon from '@mui/icons-material/Groups';

const CURRENT_YEAR = new Date().getFullYear();

const Footer = () => {
  return (
    <footer className="bg-slate-950 border-t border-slate-800/80 text-slate-400 text-sm mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-12">
          {/* Col 1 */}
          <div className="space-y-4 md:col-span-1">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-indigo-600 to-emerald-400 flex items-center justify-center">
                <EmojiEventsIcon className="text-white text-lg" />
              </div>
              <span className="font-extrabold text-lg bg-gradient-to-r from-white via-indigo-200 to-emerald-300 bg-clip-text text-transparent">
                SkillArena
              </span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              The fair, skill-based monetary task and competition platform for students and developers. Solve problems, learn, and win cash prizes.
            </p>
          </div>

          {/* Col 2 */}
          <div>
            <h4 className="text-white font-semibold text-xs tracking-wider uppercase mb-3">
              Task Formats
            </h4>
            <ul className="space-y-2 text-xs">
              <li className="hover:text-indigo-400 transition-colors">Timed MCQ Quizzes</li>
              <li className="hover:text-indigo-400 transition-colors">Online Coding Challenges</li>
              <li className="hover:text-indigo-400 transition-colors">Project & Template Reviews</li>
              <li className="hover:text-indigo-400 transition-colors">DSA Speed Arenas</li>
            </ul>
          </div>

          {/* Col 3 */}
          <div>
            <h4 className="text-white font-semibold text-xs tracking-wider uppercase mb-3">
              Platform Features
            </h4>
            <ul className="space-y-2 text-xs">
              <li className="hover:text-indigo-400 transition-colors">Minimum Participant Guarantee</li>
              <li className="hover:text-indigo-400 transition-colors">100% Automatic Refund Policy</li>
              <li className="hover:text-indigo-400 transition-colors">Automated Instant Evaluation</li>
              <li className="hover:text-indigo-400 transition-colors">Direct Wallet Cashouts</li>
            </ul>
          </div>

          {/* Col 4 - Guarantees */}
          <div className="space-y-3">
            <h4 className="text-white font-semibold text-xs tracking-wider uppercase mb-3">
              Guarantees
            </h4>
            <div className="flex items-start space-x-2 text-xs text-slate-300">
              <SecurityIcon className="text-emerald-400 text-base flex-shrink-0 mt-0.5" />
              <span>Secure Session Auth & Encrypted Wallets</span>
            </div>
            <div className="flex items-start space-x-2 text-xs text-slate-300">
              <GroupsIcon className="text-indigo-400 text-base flex-shrink-0 mt-0.5" />
              <span>Min-Entries validation before prize resolution</span>
            </div>
          </div>
        </div>

        <div className="border-t border-slate-800/80 pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500">
          <p>© {CURRENT_YEAR} SkillArena Inc. All rights reserved.</p>
          <p className="mt-2 sm:mt-0">Built with MERN Stack • Material-UI • Tailwind CSS</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
