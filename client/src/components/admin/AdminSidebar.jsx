import React from 'react';
import {
  Drawer,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Chip,
  Button,
  Tooltip,
} from '@mui/material';
import DashboardIcon from '@mui/icons-material/Dashboard';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import PeopleAltIcon from '@mui/icons-material/PeopleAlt';
import VisibilityIcon from '@mui/icons-material/Visibility';
import LogoutIcon from '@mui/icons-material/Logout';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import LockIcon from '@mui/icons-material/Lock';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const AdminSidebar = ({
  activeTab = 'dashboard',
  onSelectTab,
  mobileOpen,
  onCloseMobile,
  contestCount = 0,
}) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const permissions = user?.adminPermissions || {};

  const navItems = [
    {
      id: 'dashboard',
      label: 'Dashboard Overview',
      icon: <DashboardIcon sx={{ fontSize: 20 }} />,
      badge: null,
      allowed: true, // Dashboard overview is always visible
    },
    {
      id: 'contests',
      label: 'Contests Management',
      icon: <EmojiEventsIcon sx={{ fontSize: 20 }} />,
      badge: contestCount > 0 ? `${contestCount} Assigned` : '0 Assigned',
      allowed: permissions.canManageContests !== false,
      lockReason: 'Contest management access not granted by Super Admin',
    },
    {
      id: 'customers',
      label: 'Student Directory',
      icon: <PeopleAltIcon sx={{ fontSize: 20 }} />,
      badge: permissions.canViewStudents ? null : 'Locked',
      allowed: Boolean(permissions.canViewStudents),
      lockReason: 'Student Directory access not granted by Super Admin',
    },
    {
      id: 'arena-preview',
      label: 'Student Arena View',
      icon: <VisibilityIcon sx={{ fontSize: 20 }} />,
      badge: 'Live',
      allowed: true,
    },
  ];

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#090d16] text-slate-300 border-r border-slate-800/80">
      {/* Host Admin Status Header */}
      <div className="p-4 border-b border-slate-800/80 flex items-center space-x-3 bg-gradient-to-r from-amber-950/30 via-slate-900 to-transparent">
        <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center flex-shrink-0">
          <AdminPanelSettingsIcon sx={{ color: '#fbbf24', fontSize: 22 }} />
        </div>
        <div className="overflow-hidden">
          <p className="text-xs font-bold text-white truncate">{user?.name || 'Host Administrator'}</p>
          <p className="text-[11px] text-amber-400 flex items-center gap-1 font-mono">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
            Host Admin 🛡️
          </p>
        </div>
      </div>

      {/* Nav List with Tab Routing & Permission Guards */}
      <div className="flex-1 overflow-y-auto py-4 px-3 space-y-3">
        <p className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400 px-3">
          ADMINISTRATOR CONSOLE
        </p>

        <List disablePadding className="space-y-1.5">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            const isAllowed = item.allowed;

            return (
              <Tooltip key={item.id} title={!isAllowed ? item.lockReason : ''} placement="right">
                <span>
                  <ListItemButton
                    disabled={!isAllowed}
                    onClick={() => {
                      if (isAllowed) {
                        if (onSelectTab) onSelectTab(item.id);
                        if (onCloseMobile) onCloseMobile();
                      }
                    }}
                    sx={{
                      borderRadius: '12px',
                      py: 1.25,
                      px: 2,
                      backgroundColor: isActive ? 'rgba(245, 158, 11, 0.15)' : 'transparent',
                      border: isActive ? '1px solid rgba(245, 158, 11, 0.35)' : '1px solid transparent',
                      color: isActive ? '#ffffff' : isAllowed ? '#94a3b8' : '#475569',
                      opacity: isAllowed ? 1 : 0.6,
                      '&:hover': {
                        backgroundColor: isAllowed ? (isActive ? 'rgba(245, 158, 11, 0.2)' : '#0f172a') : 'transparent',
                        color: isAllowed ? '#f8fafc' : '#475569',
                      },
                    }}
                  >
                    <ListItemIcon
                      sx={{
                        minWidth: 34,
                        color: isActive ? '#fbbf24' : isAllowed ? '#64748b' : '#334155',
                      }}
                    >
                      {item.icon}
                    </ListItemIcon>
                    <ListItemText
                      primary={item.label}
                      primaryTypographyProps={{
                        fontSize: '0.85rem',
                        fontWeight: isActive ? 700 : 500,
                      }}
                    />
                    {!isAllowed ? (
                      <Chip
                        icon={<LockIcon sx={{ fontSize: 11 }} />}
                        label="Locked"
                        size="small"
                        sx={{
                          height: 18,
                          fontSize: '0.6rem',
                          fontWeight: 700,
                          backgroundColor: 'rgba(51, 65, 85, 0.5)',
                          color: '#94a3b8',
                        }}
                      />
                    ) : item.badge ? (
                      <Chip
                        label={item.badge}
                        size="small"
                        sx={{
                          height: 20,
                          fontSize: '0.65rem',
                          fontWeight: 700,
                          backgroundColor: isActive ? 'rgba(245, 158, 11, 0.25)' : 'rgba(148, 163, 184, 0.1)',
                          color: isActive ? '#fbbf24' : '#94a3b8',
                          border: `1px solid ${isActive ? 'rgba(245, 158, 11, 0.4)' : 'rgba(148, 163, 184, 0.2)'}`,
                        }}
                      />
                    ) : null}
                  </ListItemButton>
                </span>
              </Tooltip>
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
          Sign Out Host Admin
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

export default AdminSidebar;
