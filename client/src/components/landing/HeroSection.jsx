import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@mui/material';
import StarsIcon from '@mui/icons-material/Stars';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';

const HeroSection = ({ isAuthenticated, isAdmin }) => {
  return (
    <section className="relative overflow-hidden pt-12 pb-20 lg:pt-20 lg:pb-28">
      {/* Background glow effects */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[350px] bg-gradient-to-tr from-indigo-600/20 via-purple-600/15 to-emerald-500/10 blur-[130px] rounded-full pointer-events-none -z-10" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto space-y-6">
          {/* Top pill badge */}
          <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-indigo-950/70 border border-indigo-500/30 text-indigo-300 text-xs font-semibold shadow-inner">
            <StarsIcon sx={{ fontSize: 16 }} className="text-indigo-400" />
            <span>Skill-Based Contests with Guaranteed Prize Money</span>
          </div>

          {/* Headline */}
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-white tracking-tight leading-tight sm:leading-none">
            Solve Real Tasks.{' '}
            <span className="bg-gradient-to-r from-indigo-400 via-purple-300 to-emerald-400 bg-clip-text text-transparent">
              Outperform Peers.
            </span>{' '}
            Win Cash Rewards.
          </h1>

          {/* Subtitle */}
          <p className="text-base sm:text-lg text-slate-300 max-w-2xl mx-auto leading-relaxed">
            Admin-curated competitive tasks ranging from timed Quizzes, Coding challenges, to Project templates.
            Compete fairly, reach minimum entry thresholds, and claim your prize pool.
          </p>

          {/* Action CTAs */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
            {isAuthenticated ? (
              <Button
                component={Link}
                to="/dashboard"
                variant="contained"
                color="primary"
                size="large"
                endIcon={<ArrowForwardIcon />}
                sx={{
                  px: 4,
                  py: 1.5,
                  fontSize: '1rem',
                  boxShadow: '0 8px 24px -4px rgba(99, 102, 241, 0.5)',
                }}
              >
                Go to {isAdmin ? 'Admin Panel' : 'Student Dashboard'}
              </Button>
            ) : (
              <>
                <Button
                  component={Link}
                  to="/register"
                  variant="contained"
                  color="primary"
                  size="large"
                  endIcon={<ArrowForwardIcon />}
                  sx={{
                    px: 4,
                    py: 1.5,
                    fontSize: '1rem',
                    boxShadow: '0 8px 24px -4px rgba(99, 102, 241, 0.5)',
                  }}
                >
                  Join as Student & Get ₹100
                </Button>
                <Button
                  component={Link}
                  to="/login"
                  variant="outlined"
                  size="large"
                  sx={{
                    px: 3.5,
                    py: 1.5,
                    fontSize: '1rem',
                    borderColor: '#475569',
                    color: '#e2e8f0',
                    '&:hover': {
                      borderColor: '#818cf8',
                      bgcolor: 'rgba(99, 102, 241, 0.08)',
                    },
                  }}
                >
                  Sign In
                </Button>
              </>
            )}
          </div>

          {/* Guarantee points */}
          <div className="pt-8 flex flex-wrap items-center justify-center gap-6 text-xs text-slate-400">
            <span className="flex items-center gap-1.5">
              <CheckCircleIcon sx={{ fontSize: 16, color: '#34d399' }} />
              100% Minimum-Entry Refund Protection
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircleIcon sx={{ fontSize: 16, color: '#34d399' }} />
              Instant Wallet Distribution
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircleIcon sx={{ fontSize: 16, color: '#34d399' }} />
              Automated & Transparent Scoring
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
