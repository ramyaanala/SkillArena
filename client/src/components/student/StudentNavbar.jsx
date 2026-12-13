import React from 'react';
import {
  AppBar,
  Toolbar,
  Typography,
  IconButton,
  Avatar,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import LogoutIcon from '@mui/icons-material/Logout';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const StudentNavbar = ({ onToggleMobileSidebar }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [anchorEl, setAnchorEl] = React.useState(null);

  const handleOpenMenu = (event) => setAnchorEl(event.currentTarget);
  const handleCloseMenu = () => setAnchorEl(null);

  const handleLogout = async () => {
    handleCloseMenu();
    await logout();
    navigate('/login');
  };

  const totalBalance = (user?.wallet?.balance || 0) + (user?.wallet?.winningBalance || 0);

  return (
    <AppBar
      position="sticky"
      sx={{
        backgroundColor: '#090d16',
        borderBottom: '1px solid rgba(30, 41, 59, 0.8)',
        boxShadow: 'none',
        zIndex: 40,
      }}
    >
      <Toolbar className="px-4 sm:px-6 flex items-center justify-between min-h-[64px]">
        {/* Left: Mobile Hamburger & Branding */}
        <div className="flex items-center space-x-3">
          <IconButton
            onClick={onToggleMobileSidebar}
            sx={{
              display: { xs: 'flex', lg: 'none' },
              color: '#94a3b8',
              p: 1,
            }}
          >
            <MenuIcon />
          </IconButton>

          <div
            onClick={() => navigate('/dashboard')}
            className="flex items-center space-x-2.5 cursor-pointer"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-emerald-400 flex items-center justify-center shadow-lg shadow-indigo-500/20 flex-shrink-0">
              <EmojiEventsIcon sx={{ color: '#ffffff', fontSize: 20 }} />
            </div>
            <div>
              <Typography
                variant="h6"
                className="font-extrabold text-white text-base tracking-tight flex items-center gap-1.5"
              >
                SkillArena
                <span className="text-[10px] uppercase font-bold tracking-widest text-indigo-400 px-1.5 py-0.5 rounded bg-indigo-500/10 border border-indigo-500/30">
                  STUDENT
                </span>
              </Typography>
            </div>
          </div>
        </div>

        {/* Right: Wallet Balance Chip & User Avatar */}
        <div className="flex items-center space-x-3">
          {/* Student Wallet Chip */}
          <div className="flex items-center space-x-2 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800">
            <AccountBalanceWalletIcon sx={{ color: '#34d399', fontSize: 16 }} />
            <div className="text-right">
              <span className="text-[10px] text-slate-400 block font-medium leading-none">Wallet</span>
              <span className="text-xs font-extrabold text-emerald-400 font-mono leading-tight">
                ₹{totalBalance}
              </span>
            </div>
          </div>

          {/* User Profile Avatar */}
          <IconButton onClick={handleOpenMenu} sx={{ p: 0.5 }}>
            <Avatar
              src={user?.avatar}
              sx={{
                width: 34,
                height: 34,
                bgcolor: '#6366f1',
                fontSize: '0.85rem',
                fontWeight: 'bold',
                border: '2px solid rgba(99, 102, 241, 0.4)',
              }}
            >
              {user?.name?.charAt(0)?.toUpperCase() || 'S'}
            </Avatar>
          </IconButton>

          <Menu
            anchorEl={anchorEl}
            open={Boolean(anchorEl)}
            onClose={handleCloseMenu}
            slotProps={{
              paper: {
                sx: {
                  backgroundColor: '#0f172a',
                  border: '1px solid #334155',
                  borderRadius: '16px',
                  minWidth: 200,
                  boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.5)',
                  mt: 1,
                  p: 0.5,
                },
              },
            }}
          >
            <div className="px-3 py-2 border-b border-slate-800">
              <p className="text-xs font-bold text-white truncate">{user?.name || 'Student'}</p>
              <p className="text-[11px] text-slate-400 font-mono truncate">{user?.email}</p>
            </div>

            <MenuItem onClick={handleLogout} sx={{ py: 1, color: '#f87171' }}>
              <ListItemIcon sx={{ color: '#f87171', minWidth: 30 }}>
                <LogoutIcon sx={{ fontSize: 16 }} />
              </ListItemIcon>
              <ListItemText
                primary="Sign Out"
                primaryTypographyProps={{ fontSize: '0.8rem', fontWeight: 600 }}
              />
            </MenuItem>
          </Menu>
        </div>
      </Toolbar>
    </AppBar>
  );
};

export default StudentNavbar;
