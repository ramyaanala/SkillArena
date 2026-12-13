import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  AppBar,
  Toolbar,
  Button,
  Avatar,
  Menu,
  MenuItem,
  Chip,
  IconButton,
  Divider,
} from '@mui/material';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import PersonIcon from '@mui/icons-material/Person';
import LogoutIcon from '@mui/icons-material/Logout';
import DashboardIcon from '@mui/icons-material/Dashboard';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import SecurityIcon from '@mui/icons-material/Security';
import MenuIcon from '@mui/icons-material/Menu';
import CloseIcon from '@mui/icons-material/Close';
import { useAuth } from '../context/AuthContext';
import { useSnackbar } from '../context/SnackbarContext';

const Navbar = () => {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { showInfo } = useSnackbar();
  const navigate = useNavigate();
  const location = useLocation();

  const [anchorEl, setAnchorEl] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleMenuOpen = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleLogout = async () => {
    handleMenuClose();
    await logout();
    showInfo('You have been signed out.');
    navigate('/');
  };

  const isActive = (path) => location.pathname === path;

  return (
    <AppBar
      position="sticky"
      sx={{
        backgroundColor: 'rgba(2, 6, 23, 0.85)',
        backdropFilter: 'blur(12px)',
        borderBottom: '1px solid rgba(51, 65, 85, 0.4)',
        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.3)',
      }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <Toolbar disableGutters className="flex justify-between items-center py-2">
          {/* Logo */}
          <Link
            to="/"
            className="flex items-center space-x-2 text-white no-underline group"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-emerald-400 flex items-center justify-center shadow-lg shadow-indigo-500/20 group-hover:scale-105 transition-transform duration-200">
              <EmojiEventsIcon className="text-white text-2xl" />
            </div>
            <div className="flex flex-col">
              <span className="font-extrabold text-xl tracking-tight bg-gradient-to-r from-white via-indigo-200 to-emerald-300 bg-clip-text text-transparent">
                SkillArena
              </span>
              <span className="text-[10px] text-slate-400 font-medium -mt-1 tracking-wider uppercase">
                Task & Prize Portal
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <div className="hidden md:flex items-center space-x-1">
            <Link
              to="/"
              className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-colors no-underline ${
                isActive('/')
                  ? 'text-indigo-400 bg-slate-900/80 border border-slate-800'
                  : 'text-slate-300 hover:text-white hover:bg-slate-900/50'
              }`}
            >
              Home
            </Link>
            <a
              href="#contests"
              className="px-3.5 py-2 rounded-lg text-sm font-medium text-slate-300 hover:text-white hover:bg-slate-900/50 transition-colors no-underline"
            >
              Contests
            </a>
            <a
              href="#task-types"
              className="px-3.5 py-2 rounded-lg text-sm font-medium text-slate-300 hover:text-white hover:bg-slate-900/50 transition-colors no-underline"
            >
              Task Formats
            </a>
            <a
              href="#how-it-works"
              className="px-3.5 py-2 rounded-lg text-sm font-medium text-slate-300 hover:text-white hover:bg-slate-900/50 transition-colors no-underline"
            >
              How It Works
            </a>
          </div>

          {/* Right Action buttons */}
          <div className="hidden md:flex items-center space-x-3">
            {isAuthenticated ? (
              <>
                {/* Wallet Chip for Students */}
                {!isAdmin && (
                  <div className="flex items-center bg-gradient-to-r from-emerald-950/60 to-slate-900 border border-emerald-500/30 rounded-xl px-3 py-1.5 shadow-sm">
                    <AccountBalanceWalletIcon className="text-emerald-400 text-sm mr-1.5" />
                    <div className="flex flex-col text-right">
                      <span className="text-[10px] text-slate-400 leading-none">Wallet</span>
                      <span className="text-xs font-bold text-emerald-300">
                        ₹{(user?.wallet?.balance || 0) + (user?.wallet?.winningBalance || 0)}
                      </span>
                    </div>
                  </div>
                )}

                {/* Role Chip */}
                <Chip
                  icon={
                    user?.role === 'super_admin' ? (
                      <SecurityIcon sx={{ fontSize: 16 }} />
                    ) : user?.role === 'admin' ? (
                      <AdminPanelSettingsIcon sx={{ fontSize: 16 }} />
                    ) : (
                      <PersonIcon sx={{ fontSize: 16 }} />
                    )
                  }
                  label={
                    user?.role === 'super_admin'
                      ? 'Super Admin'
                      : user?.role === 'admin'
                      ? 'Admin'
                      : 'Student'
                  }
                  size="small"
                  color={
                    user?.role === 'super_admin'
                      ? 'error'
                      : user?.role === 'admin'
                      ? 'warning'
                      : 'primary'
                  }
                  variant="outlined"
                  sx={{
                    fontWeight: 600,
                    fontSize: '0.75rem',
                  }}
                />

                {/* User Menu trigger */}
                <Button
                  onClick={handleMenuOpen}
                  sx={{
                    color: '#f8fafc',
                    textTransform: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1,
                    p: 0.5,
                    borderRadius: '9999px',
                  }}
                >
                  <Avatar
                    sx={{
                      width: 36,
                      height: 36,
                      bgcolor:
                        user?.role === 'super_admin'
                          ? '#ef4444'
                          : user?.role === 'admin'
                          ? '#f59e0b'
                          : '#6366f1',
                      fontSize: '0.875rem',
                      fontWeight: 700,
                    }}
                  >
                    {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                  </Avatar>
                </Button>

                {/* Dropdown Menu */}
                <Menu
                  anchorEl={anchorEl}
                  open={Boolean(anchorEl)}
                  onClose={handleMenuClose}
                  PaperProps={{
                    sx: {
                      mt: 1.5,
                      minWidth: 200,
                      backgroundColor: '#0f172a',
                      border: '1px solid #334155',
                      borderRadius: '0.75rem',
                      boxShadow: '0 10px 25px rgba(0,0,0,0.5)',
                      color: '#f8fafc',
                    },
                  }}
                >
                  <div className="px-4 py-2 border-b border-slate-800">
                    <p className="text-sm font-semibold text-white truncate">{user?.name}</p>
                    <p className="text-xs text-slate-400 truncate">{user?.email}</p>
                  </div>

                  <MenuItem
                    onClick={() => {
                      handleMenuClose();
                      navigate('/dashboard');
                    }}
                    sx={{ py: 1.25, '&:hover': { bgcolor: '#1e293b' } }}
                  >
                    <DashboardIcon sx={{ fontSize: 18, mr: 1.5, color: '#818cf8' }} />
                    <span className="text-sm">Dashboard</span>
                  </MenuItem>

                  {user?.role === 'super_admin' && (
                    <MenuItem
                      onClick={() => {
                        handleMenuClose();
                        navigate('/super-admin');
                      }}
                      sx={{ py: 1.25, '&:hover': { bgcolor: '#1e293b' }, color: '#f87171' }}
                    >
                      <SecurityIcon sx={{ fontSize: 18, mr: 1.5, color: '#f87171' }} />
                      <span className="text-sm font-bold">Super Admin Console</span>
                    </MenuItem>
                  )}

                  <Divider sx={{ borderColor: '#1e293b', my: 0.5 }} />

                  <MenuItem
                    onClick={handleLogout}
                    sx={{ py: 1.25, color: '#ef4444', '&:hover': { bgcolor: '#1e293b' } }}
                  >
                    <LogoutIcon sx={{ fontSize: 18, mr: 1.5, color: '#ef4444' }} />
                    <span className="text-sm font-medium">Logout</span>
                  </MenuItem>
                </Menu>
              </>
            ) : (
              <div className="flex items-center space-x-3">
                <Button
                  component={Link}
                  to="/login"
                  variant="text"
                  sx={{
                    color: '#94a3b8',
                    '&:hover': { color: '#ffffff', bgcolor: 'rgba(255,255,255,0.05)' },
                    fontWeight: 600,
                  }}
                >
                  Sign In
                </Button>
                <Button
                  component={Link}
                  to="/register"
                  variant="contained"
                  color="primary"
                  sx={{
                    boxShadow: '0 4px 14px 0 rgba(99, 102, 241, 0.4)',
                  }}
                >
                  Get Started
                </Button>
              </div>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="md:hidden flex items-center">
            <IconButton
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              sx={{ color: '#94a3b8' }}
            >
              {mobileMenuOpen ? <CloseIcon /> : <MenuIcon />}
            </IconButton>
          </div>
        </Toolbar>

        {/* Mobile Dropdown */}
        {mobileMenuOpen && (
          <div className="md:hidden py-4 border-t border-slate-800 space-y-3 bg-slate-950/95">
            <Link
              to="/"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-md text-base font-medium text-slate-300 hover:text-white hover:bg-slate-900"
            >
              Home
            </Link>
            <a
              href="#contests"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-md text-base font-medium text-slate-300 hover:text-white hover:bg-slate-900"
            >
              Contests
            </a>
            <a
              href="#task-types"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-md text-base font-medium text-slate-300 hover:text-white hover:bg-slate-900"
            >
              Task Formats
            </a>
            <a
              href="#how-it-works"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-md text-base font-medium text-slate-300 hover:text-white hover:bg-slate-900"
            >
              How It Works
            </a>

            <div className="pt-3 border-t border-slate-800">
              {isAuthenticated ? (
                <div className="space-y-2">
                  <div className="px-3 py-1 flex items-center justify-between">
                    <span className="text-sm text-slate-400">Signed in as</span>
                    <span className="text-sm font-semibold text-white">{user?.name}</span>
                  </div>
                  <Button
                    fullWidth
                    component={Link}
                    to="/dashboard"
                    onClick={() => setMobileMenuOpen(false)}
                    variant="outlined"
                    sx={{ mb: 1 }}
                  >
                    Dashboard
                  </Button>
                  <Button
                    fullWidth
                    onClick={() => {
                      setMobileMenuOpen(false);
                      handleLogout();
                    }}
                    variant="contained"
                    color="error"
                  >
                    Logout
                  </Button>
                </div>
              ) : (
                <div className="flex flex-col space-y-2">
                  <Button
                    fullWidth
                    component={Link}
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    variant="outlined"
                  >
                    Sign In
                  </Button>
                  <Button
                    fullWidth
                    component={Link}
                    to="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    variant="contained"
                  >
                    Get Started
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </AppBar>
  );
};

export default Navbar;
