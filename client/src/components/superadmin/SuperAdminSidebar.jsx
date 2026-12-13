import React from 'react';
import {
  Drawer,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Chip,
  Button,
} from '@mui/material';
import DashboardIcon from '@mui/icons-material/Dashboard';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import PeopleAltIcon from '@mui/icons-material/PeopleAlt';
import LogoutIcon from '@mui/icons-material/Logout';
import SecurityIcon from '@mui/icons-material/Security';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const SuperAdminSidebar = ({
  mobileOpen,
  onCloseMobile,
  adminCount = 0,
  contestCount = 0,
}) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const navItems = [
    {
      id: 'dashboard',
      path: '/super-admin',
      label: 'Dashboard',
      icon: <DashboardIcon sx={{ fontSize: 20 }} />,
      badge: null,
      isActive: location.pathname === '/super-admin' || location.pathname === '/super-admin/dashboard',
    },
    {
      id: 'contests',
      path: '/super-admin/contests',
      label: 'Contests Management',
      icon: <EmojiEventsIcon sx={{ fontSize: 20 }} />,
      badge: contestCount > 0 ? `${contestCount} Contests` : null,
      isActive: location.pathname.startsWith('/super-admin/contests'),
    },
    {
      id: 'transactions',
      path: '/super-admin/transactions',
      label: 'Financial Transactions',
      icon: <ReceiptLongIcon sx={{ fontSize: 20 }} />,
      badge: null,
      isActive: location.pathname === '/super-admin/transactions',
    },
    {
      id: 'access-control',
      path: '/super-admin/access-control',
      label: 'Access & Delegations',
      icon: <AdminPanelSettingsIcon sx={{ fontSize: 20 }} />,
      badge: 'Zero Trust',
      isActive: location.pathname === '/super-admin/access-control',
    },
    {
      id: 'admins',
      path: '/super-admin/admins',
      label: 'Add New Admin',
      icon: <PersonAddIcon sx={{ fontSize: 20 }} />,
      badge: adminCount > 0 ? `${adminCount} Admins` : null,
      isActive: location.pathname === '/super-admin/admins',
    },
    {
      id: 'customers',
      path: '/super-admin/customers',
      label: 'Customers Management',
      icon: <PeopleAltIcon sx={{ fontSize: 20 }} />,
      badge: null,
      isActive: location.pathname === '/super-admin/customers',
    },
  ];

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#090d16] text-slate-300 border-r border-slate-800/80">
      {/* Super Admin Status Header */}
      <div className="p-4 border-b border-slate-800/80 flex items-center space-x-3 bg-gradient-to-r from-red-950/20 via-slate-900 to-transparent">
        <div className="w-10 h-10 rounded-xl bg-red-600/10 border border-red-500/30 flex items-center justify-center flex-shrink-0">
          <SecurityIcon sx={{ color: '#f87171', fontSize: 22 }} />
        </div>
        <div className="overflow-hidden">
          <p className="text-xs font-bold text-white truncate">{user?.name || 'Chief Super Admin'}</p>
          <p className="text-[11px] text-emerald-400 flex items-center gap-1 font-mono">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Super Admin
          </p>
        </div>
      </div>

      {/* Nav List with Direct URL Routing */}
      <div className="flex-1 overflow-y-auto py-4 px-3 space-y-3">
        <p className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400 px-3">
          SUPER ADMIN CONSOLE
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
                  backgroundColor: item.isActive ? 'rgba(239, 68, 68, 0.15)' : 'transparent',
                  border: item.isActive ? '1px solid rgba(239, 68, 68, 0.35)' : '1px solid transparent',
                  color: item.isActive ? '#ffffff' : '#94a3b8',
                  '&:hover': {
                    backgroundColor: item.isActive ? 'rgba(239, 68, 68, 0.2)' : '#0f172a',
                    color: '#f8fafc',
                  },
                }}
              >
                <ListItemIcon
                  sx={{
                    minWidth: 34,
                    color: item.isActive ? '#f87171' : '#64748b',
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
                      backgroundColor: 'rgba(239, 68, 68, 0.2)',
                      color: '#fca5a5',
                      border: '1px solid rgba(239, 68, 68, 0.3)',
                    }}
                  />
                )}
              </ListItemButton>
            );
          })}
        </List>
      </div>

      {/* Sidebar Footer */}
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
          Sign Out Super Admin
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

export default SuperAdminSidebar;
