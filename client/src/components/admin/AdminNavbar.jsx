import React, { useState } from 'react';
import {
  AppBar,
  Toolbar,
  IconButton,
  TextField,
  InputAdornment,
  Chip,
  Badge,
  Avatar,
  Menu,
  MenuItem,
  Divider,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import SearchIcon from '@mui/icons-material/Search';
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNone';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import LogoutIcon from '@mui/icons-material/Logout';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import VisibilityIcon from '@mui/icons-material/Visibility';
import CircleIcon from '@mui/icons-material/Circle';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useSnackbar } from '../../context/SnackbarContext';

const AdminNavbar = ({ onToggleMobileSidebar, notifications = [] }) => {
  const { user, logout } = useAuth();
  const { showInfo } = useSnackbar();
  const navigate = useNavigate();

  const [anchorEl, setAnchorEl] = useState(null);
  const [notifAnchorEl, setNotifAnchorEl] = useState(null);

  const handleProfileMenuOpen = (event) => setAnchorEl(event.currentTarget);
  const handleProfileMenuClose = () => setAnchorEl(null);

  const handleNotifOpen = (event) => setNotifAnchorEl(event.currentTarget);
  const handleNotifClose = () => setNotifAnchorEl(null);

  const handleLogout = async () => {
    handleProfileMenuClose();
    await logout();
    showInfo('Host Admin logged out successfully.');
    navigate('/login');
  };

  const userInitials = user?.name
    ? user.name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : 'HA';

  return (
    <AppBar
      position="sticky"
      sx={{
        backgroundColor: '#090d16',
        borderBottom: '1px solid rgba(30, 41, 59, 0.8)',
        boxShadow: 'none',
        zIndex: 1100,
      }}
    >
      <Toolbar className="flex justify-between items-center px-4 sm:px-6 py-2.5 min-h-[64px]">
        {/* Left: Mobile Sidebar Toggle + Brand Title */}
        <div className="flex items-center space-x-3 sm:space-x-4">
          <IconButton
            color="inherit"
            edge="start"
            onClick={onToggleMobileSidebar}
            sx={{ display: { lg: 'none' }, color: '#94a3b8' }}
          >
            <MenuIcon />
          </IconButton>

          <Link to="/dashboard" className="flex items-center space-x-2.5 no-underline">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-600 via-orange-500 to-amber-400 flex items-center justify-center shadow-lg shadow-amber-500/20">
              <AdminPanelSettingsIcon sx={{ color: '#ffffff', fontSize: 20 }} />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-extrabold text-base sm:text-lg text-white tracking-tight">
                  SkillArena
                </span>
                <Chip
                  label="HOST ADMIN"
                  size="small"
                  sx={{
                    height: 18,
                    fontSize: '0.65rem',
                    fontWeight: 800,
                    backgroundColor: 'rgba(245, 158, 11, 0.15)',
                    color: '#fbbf24',
                    border: '1px solid rgba(245, 158, 11, 0.35)',
                    letterSpacing: '0.5px',
                  }}
                />
              </div>
              <p className="text-[10px] text-slate-400 font-mono tracking-wider hidden sm:block">
                ADMINISTRATOR WORKSPACE
              </p>
            </div>
          </Link>
        </div>

        {/* Center: Global Search Bar */}
        <div className="hidden md:flex items-center flex-1 max-w-md mx-6">
          <TextField
            fullWidth
            placeholder="Search assigned competitions, students, submissions..."
            size="small"
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon sx={{ color: '#64748b', fontSize: 18 }} />
                  </InputAdornment>
                ),
                sx: {
                  backgroundColor: '#020617',
                  borderRadius: '12px',
                  fontSize: '0.8rem',
                  color: '#e2e8f0',
                  border: '1px solid #1e293b',
                  '& fieldset': { border: 'none' },
                  '&:hover': { border: '1px solid #334155' },
                },
              },
            }}
          />
        </div>

        {/* Right: Quick Status, Notifications & Profile Menu */}
        <div className="flex items-center space-x-2 sm:space-x-4">
          {/* Live System Status */}
          <div className="hidden xl:flex items-center space-x-2 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs">
            <CircleIcon sx={{ fontSize: 10, color: '#10b981' }} className="animate-pulse" />
            <span className="text-slate-400">Status:</span>
            <span className="text-emerald-400 font-semibold">Live Operational</span>
          </div>

          {/* Assigned Tournaments Escrow */}
          <div className="hidden sm:flex items-center space-x-2 px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-950/40 to-slate-900 border border-amber-500/30 text-xs">
            <AccountBalanceWalletIcon sx={{ fontSize: 16, color: '#fbbf24' }} />
            <span className="text-slate-400">Assigned Prize Escrow:</span>
            <span className="text-amber-400 font-bold font-mono">
              ₹{user?.wallet?.balance ? (user.wallet.balance * 10).toLocaleString('en-IN') : 'Active'}
            </span>
          </div>

          {/* Notifications Dropdown */}
          <IconButton
            onClick={handleNotifOpen}
            sx={{
              color: '#94a3b8',
              backgroundColor: '#0f172a',
              border: '1px solid #1e293b',
              p: 1,
              '&:hover': { color: '#ffffff', backgroundColor: '#1e293b' },
            }}
          >
            <Badge badgeContent={notifications.length} color="warning" variant={notifications.length > 0 ? 'standard' : 'dot'}>
              <NotificationsNoneIcon sx={{ fontSize: 20 }} />
            </Badge>
          </IconButton>

          <Menu
            anchorEl={notifAnchorEl}
            open={Boolean(notifAnchorEl)}
            onClose={handleNotifClose}
            slotProps={{
              paper: {
                sx: {
                  backgroundColor: '#0f172a',
                  border: '1px solid #334155',
                  borderRadius: '16px',
                  width: 320,
                  mt: 1.5,
                  boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.5)',
                },
              },
            }}
          >
            <div className="p-3 border-b border-slate-800 flex justify-between items-center">
              <span className="text-xs font-bold text-white uppercase tracking-wider">Workspace Alerts</span>
              {notifications.length > 0 && (
                <Chip label={`${notifications.length} New`} size="small" color="warning" sx={{ height: 18, fontSize: '0.65rem' }} />
              )}
            </div>

            {notifications.length > 0 ? (
              notifications.map((n) => (
                <MenuItem key={n.id} onClick={handleNotifClose} className="border-b border-slate-800/50 py-2.5 px-3">
                  <div className="space-y-1 w-full">
                    <div className="flex justify-between items-center">
                      <p className="text-xs font-bold text-slate-200">{n.title}</p>
                      <span className="text-[10px] text-slate-500">{n.time}</span>
                    </div>
                    <p className="text-[11px] text-slate-400 line-clamp-2">{n.desc}</p>
                  </div>
                </MenuItem>
              ))
            ) : (
              <div className="p-6 text-center text-xs text-slate-400">
                No unread workspace alerts
              </div>
            )}
          </Menu>

          {/* Profile Menu Avatar */}
          <div className="flex items-center space-x-2">
            <IconButton
              onClick={handleProfileMenuOpen}
              sx={{ p: 0.5, border: '2px solid rgba(245, 158, 11, 0.4)' }}
            >
              <Avatar
                src={user?.avatar}
                alt={user?.name || 'Host Admin'}
                sx={{ width: 34, height: 34, bgcolor: '#d97706', fontSize: '0.85rem', fontWeight: 'bold' }}
              >
                {userInitials}
              </Avatar>
            </IconButton>
          </div>

          <Menu
            anchorEl={anchorEl}
            open={Boolean(anchorEl)}
            onClose={handleProfileMenuClose}
            slotProps={{
              paper: {
                sx: {
                  backgroundColor: '#0f172a',
                  border: '1px solid #334155',
                  borderRadius: '16px',
                  minWidth: 220,
                  mt: 1.5,
                  boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.5)',
                },
              },
            }}
          >
            <div className="p-3 border-b border-slate-800 space-y-1">
              <p className="text-xs font-bold text-white truncate">{user?.name || 'Host Administrator'}</p>
              <p className="text-[11px] text-slate-400 font-mono truncate">{user?.email || 'admin@contest.com'}</p>
              <Chip
                label="HOST_ADMIN ROLE 🛡️"
                size="small"
                color="warning"
                sx={{ height: 18, fontSize: '0.65rem', fontWeight: 700, mt: 0.5 }}
              />
            </div>

            <MenuItem component={Link} to="/dashboard" onClick={handleProfileMenuClose} sx={{ fontSize: '0.8rem', py: 1.25 }}>
              <VisibilityIcon sx={{ fontSize: 16, mr: 1.5, color: '#f59e0b' }} />
              Admin Workspace Home
            </MenuItem>

            <Divider sx={{ borderColor: '#1e293b' }} />

            <MenuItem onClick={handleLogout} sx={{ fontSize: '0.8rem', color: '#f87171', py: 1.25 }}>
              <LogoutIcon sx={{ fontSize: 16, mr: 1.5 }} />
              Sign Out Workspace
            </MenuItem>
          </Menu>
        </div>
      </Toolbar>
    </AppBar>
  );
};

export default AdminNavbar;
