import React from 'react';
import {
  Drawer,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Chip,
  Button,
  Avatar,
} from '@mui/material';
import DashboardIcon from '@mui/icons-material/Dashboard';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import AssignmentTurnedInIcon from '@mui/icons-material/AssignmentTurnedIn';
import LogoutIcon from '@mui/icons-material/Logout';
import SchoolIcon from '@mui/icons-material/School';
import CardGiftcardIcon from '@mui/icons-material/CardGiftcard';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const StudentSidebar = ({
  mobileOpen,
  onCloseMobile,
  contestCount = 0,
}) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const navItems = [
    {
      id: 'dashboard',
      path: '/dashboard',
      label: 'Dashboard',
      icon: <DashboardIcon sx={{ fontSize: 20 }} />,
      badge: null,
      isActive: location.pathname === '/dashboard',
    },
    {
      id: 'contests',
      path: '/dashboard/contests',
      label: 'All Contests',
      icon: <EmojiEventsIcon sx={{ fontSize: 20 }} />,
      badge: contestCount > 0 ? `${contestCount} Live` : null,
      isActive: location.pathname === '/dashboard/contests',
    },
    {
      id: 'my-contests',
      path: '/dashboard/my-contests',
      label: 'My Contests & Scores',
      icon: <AssignmentTurnedInIcon sx={{ fontSize: 20 }} />,
      badge: null,
      isActive: location.pathname === '/dashboard/my-contests',
    },
    {
      id: 'transactions',
      path: '/dashboard/transactions',
      label: 'Transaction History',
      icon: <ReceiptLongIcon sx={{ fontSize: 20 }} />,
      badge: null,
      isActive: location.pathname === '/dashboard/transactions',
    },
  ];

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#090d16] text-slate-300 border-r border-slate-800/80">
      {/* Student Status Header */}
      <div className="p-4 border-b border-slate-800/80 flex items-center space-x-3 bg-gradient-to-r from-indigo-950/30 via-slate-900 to-transparent">
        <Avatar
          src={user?.avatar}
          sx={{
            width: 40,
            height: 40,
            bgcolor: '#6366f1',
            fontSize: '0.9rem',
            fontWeight: 'bold',
            border: '2px solid rgba(99, 102, 241, 0.4)',
          }}
        >
          {user?.name?.charAt(0)?.toUpperCase() || 'S'}
        </Avatar>
        <div className="overflow-hidden">
          <p className="text-xs font-bold text-white truncate">{user?.name || 'Student Competitor'}</p>
          <p className="text-[11px] text-indigo-400 flex items-center gap-1 font-mono">
            <SchoolIcon sx={{ fontSize: 13 }} />
            Student Portal
          </p>
        </div>
      </div>

      {/* Starter Bonus Status Strip */}
      <div className="mx-3 mt-3 p-3 rounded-xl bg-gradient-to-r from-indigo-950/50 to-purple-950/40 border border-indigo-500/20 space-y-1">
        <div className="flex items-center justify-between text-[11px] font-bold text-indigo-300">
          <span className="flex items-center gap-1">
            <CardGiftcardIcon sx={{ fontSize: 14, color: '#a78bfa' }} />
            Starter Bonus
          </span>
          <span className="text-emerald-400 font-mono">₹100 Active</span>
        </div>
        <p className="text-[10px] text-slate-400">
          Use bonus funds to register for live competitions and win real cash!
        </p>
      </div>

      {/* Nav List */}
      <div className="flex-1 overflow-y-auto py-4 px-3 space-y-2">
        <p className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400 px-3">
          STUDENT NAVIGATION
        </p>

        <List disablePadding className="space-y-1.5">
          {navItems.map((item) => {
            return (
              <ListItemButton
                key={item.id}
                onClick={() => {
                  navigate(item.path);
                  if (onCloseMobile) onCloseMobile();
                }}
                sx={{
                  borderRadius: '12px',
                  py: 1.25,
                  px: 2,
                  backgroundColor: item.isActive ? 'rgba(99, 102, 241, 0.15)' : 'transparent',
                  border: item.isActive ? '1px solid rgba(99, 102, 241, 0.35)' : '1px solid transparent',
                  color: item.isActive ? '#ffffff' : '#94a3b8',
                  '&:hover': {
                    backgroundColor: item.isActive ? 'rgba(99, 102, 241, 0.2)' : '#0f172a',
                    color: '#f8fafc',
                  },
                }}
              >
                <ListItemIcon
                  sx={{
                    minWidth: 34,
                    color: item.isActive ? '#818cf8' : '#64748b',
                  }}
                >
                  {item.icon}
                </ListItemIcon>
                <ListItemText
                  primary={item.label}
                  primaryTypographyProps={{
                    fontSize: '0.85rem',
                    fontWeight: item.isActive ? 700 : 500,
                  }}
                />
                {item.badge && (
                  <Chip
                    label={item.badge}
                    size="small"
                    sx={{
                      height: 20,
                      fontSize: '0.65rem',
                      fontWeight: 700,
                      backgroundColor: 'rgba(16, 185, 129, 0.2)',
                      color: '#6ee7b7',
                      border: '1px solid rgba(16, 185, 129, 0.3)',
                    }}
                  />
                )}
              </ListItemButton>
            );
          })}
        </List>
      </div>

      {/* Sidebar Footer: Sign Out */}
      <div className="p-3 border-t border-slate-800 bg-slate-950/60">
        <Button
          fullWidth
          variant="outlined"
          color="inherit"
          startIcon={<LogoutIcon sx={{ fontSize: 16 }} />}
          onClick={async () => {
            await logout();
            navigate('/login');
          }}
          sx={{
            borderColor: '#1e293b',
            color: '#94a3b8',
            fontSize: '0.75rem',
            py: 0.75,
            textTransform: 'none',
            '&:hover': {
              borderColor: '#ef4444',
              color: '#ef4444',
              backgroundColor: 'rgba(239, 68, 68, 0.05)',
            },
          }}
        >
          Sign Out
        </Button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Static Sidebar */}
      <div className="hidden lg:block w-64 h-[calc(100vh-64px)] sticky top-[64px] flex-shrink-0 z-30">
        {sidebarContent}
      </div>

      {/* Mobile Drawer Sidebar */}
      <Drawer
        anchor="left"
        open={mobileOpen}
        onClose={onCloseMobile}
        sx={{
          display: { xs: 'block', lg: 'none' },
          '& .MuiDrawer-paper': {
            width: 280,
            backgroundColor: '#090d16',
            boxSizing: 'border-box',
          },
        }}
      >
        {sidebarContent}
      </Drawer>
    </>
  );
};

export default StudentSidebar;
