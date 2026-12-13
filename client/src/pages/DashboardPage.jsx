import React, { useState, useEffect, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Chip,
  Button,
} from '@mui/material';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import AddCircleIcon from '@mui/icons-material/AddCircle';
import RefreshIcon from '@mui/icons-material/Refresh';
import SecurityIcon from '@mui/icons-material/Security';
import { useAuth } from '../context/AuthContext';
import { CustomerManagement } from '../components/common';
import { ContestsGrid, CreateContestModal } from '../components/contests';
import { StudentLayout, StudentDashboardHome, StudentAllContests } from '../components/student';
import {
  SuperAdminStats,
  SuperAdminContestsTable,
  SuperAdminEscrowCard,
} from '../components/superadmin';
import { AdminLayout } from '../components/admin';
import { contestAPI } from '../services/api';

const DashboardPage = () => {
  const { user, isSuperAdmin } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  // If Super Admin accesses /dashboard, redirect to /super-admin console
  useEffect(() => {
    if (isSuperAdmin) {
      navigate('/super-admin', { replace: true });
    }
  }, [isSuperAdmin, navigate]);

  const [activeAdminTab, setActiveAdminTab] = useState('dashboard');
  const [contests, setContests] = useState([]);
  const [loadingContests, setLoadingContests] = useState(false);
  const [adminStats, setAdminStats] = useState(null);
  const [createContestModalOpen, setCreateContestModalOpen] = useState(false);

  // Fetch only contests assigned to this Host Admin by Super Admin
  const fetchAssignedContests = useCallback(async () => {
    try {
      setLoadingContests(true);
      const res = await contestAPI.getContests({ scope: 'managed', forAdminDashboard: 'true' });
      if (res.data && res.data.success) {
        setContests(res.data.contests || []);
      }
    } catch (err) {
      console.warn('Could not fetch assigned contests:', err.message);
    } finally {
      setLoadingContests(false);
    }
  }, []);

  // Fetch Host Admin financial and operational analytics (strictly for assigned contests)
  const fetchAdminStats = useCallback(async () => {
    try {
      const res = await contestAPI.getAdminStats();
      if (res.data && res.data.success) {
        setAdminStats(res.data.stats || null);
      }
    } catch (err) {
      console.warn('Could not fetch admin dashboard stats:', err.message);
    }
  }, []);

  const reloadAll = useCallback(() => {
    fetchAssignedContests();
    fetchAdminStats();
  }, [fetchAssignedContests, fetchAdminStats]);

  useEffect(() => {
    if (user?.role !== 'admin') return;
    let cancelled = false;
    (async () => {
      try {
        const [contestsRes, statsRes] = await Promise.all([
          contestAPI.getContests({ scope: 'managed', forAdminDashboard: 'true' }),
          contestAPI.getAdminStats(),
        ]);
        if (!cancelled) {
          if (contestsRes.data?.success) {
            setContests(contestsRes.data.contests || []);
          }
          if (statsRes.data?.success) {
            setAdminStats(statsRes.data.stats || null);
          }
        }
      } catch (err) {
        console.warn('Could not fetch admin dashboard data:', err.message);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user?.role]);

  // 1. STUDENT COMPETITOR PORTAL VIEW (role: customer)
  if (user?.role === 'customer' || !user?.role) {
    const isAllContestsRoute = location.pathname === '/dashboard/contests';

    return (
      <StudentLayout contestCount={contests.length}>
        {isAllContestsRoute ? <StudentAllContests /> : <StudentDashboardHome />}
      </StudentLayout>
    );
  }

  // 2. HOST ADMINISTRATOR WORKSPACE WITH FULL NAVBAR & LEFT SIDEBAR (role: admin)
  return (
    <AdminLayout
      activeTab={activeAdminTab}
      onSelectTab={(tabId) => setActiveAdminTab(tabId)}
      contestCount={contests.length}
    >
      <div className="space-y-6 max-w-7xl mx-auto">
        {/* Welcome Header Banner */}
        <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-amber-950/40 via-slate-900 to-slate-900 border border-amber-500/20 shadow-2xl flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
                Host Administrator Workspace 🛡️
              </h1>
              <Chip
                icon={<AdminPanelSettingsIcon sx={{ fontSize: 16 }} />}
                label="HOST ADMIN"
                color="warning"
                size="small"
                sx={{ fontWeight: 800, fontSize: '0.7rem' }}
              />
            </div>
            <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl">
              Super Admin-delegated management console: govern your assigned competitions, review student quiz & coding submissions, and settle prize payouts.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {user?.adminPermissions?.canCreateContests ? (
              <Button
                variant="contained"
                color="warning"
                startIcon={<AddCircleIcon />}
                onClick={() => setCreateContestModalOpen(true)}
                sx={{
                  py: 1,
                  px: 2.5,
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  textTransform: 'none',
                  boxShadow: '0 4px 14px rgba(245, 158, 11, 0.3)',
                }}
              >
                + Create New Contest
              </Button>
            ) : (
              <Chip
                icon={<SecurityIcon sx={{ fontSize: 13 }} />}
                label="Contest Creation Locked by Super Admin"
                size="small"
                sx={{
                  backgroundColor: 'rgba(51, 65, 85, 0.6)',
                  color: '#94a3b8',
                  fontSize: '0.7rem',
                  fontWeight: 600,
                  border: '1px solid #334155',
                }}
              />
            )}

            <Button
              variant="outlined"
              startIcon={<RefreshIcon />}
              onClick={reloadAll}
              sx={{
                py: 1,
                px: 2,
                borderColor: '#334155',
                color: '#cbd5e1',
                fontSize: '0.8rem',
                fontWeight: 700,
                textTransform: 'none',
              }}
            >
              Refresh
            </Button>
          </div>
        </div>

        {/* Zero-Trust Notice if no contests are delegated */}
        {contests.length === 0 && (
          <div className="p-4 rounded-2xl bg-slate-900/90 border border-amber-500/30 flex items-start space-x-3 shadow-lg">
            <SecurityIcon sx={{ color: '#f59e0b', fontSize: 24, mt: 0.5 }} />
            <div>
              <p className="text-xs sm:text-sm font-bold text-amber-300">
                Zero Default Trust Active • No Competitions Delegated Yet
              </p>
              <p className="text-xs text-slate-300 mt-0.5">
                Host Administrators have zero default access to platform data. Once the Chief Super Administrator assigns specific tournaments or module capabilities (Student Directory, Contest Creation, or Winner Settlement) to your account, they will automatically appear here.
              </p>
            </div>
          </div>
        )}

        {/* TAB 1: EXECUTIVE DASHBOARD OVERVIEW (Matching Super Admin Console for Assigned Contests) */}
        {activeAdminTab === 'dashboard' && (
          <div className="space-y-6">
            {/* Real-time KPI Stats (Scoped strictly to Assigned Contests) */}
            <SuperAdminStats stats={adminStats} />

            {/* Assigned Competitions Table */}
            <SuperAdminContestsTable
              contests={contests}
              onRefresh={reloadAll}
            />

            {/* Assigned Tournaments Escrow Card */}
            <SuperAdminEscrowCard
              financial={adminStats?.financial}
              contests={adminStats?.contests}
            />
          </div>
        )}

        {/* TAB 2: CONTESTS MANAGEMENT */}
        {activeAdminTab === 'contests' && (
          <div className="space-y-6">
            <SuperAdminContestsTable
              contests={contests}
              onRefresh={reloadAll}
            />
          </div>
        )}

        {/* TAB 3: STUDENT DIRECTORY */}
        {activeAdminTab === 'customers' && (
          <div className="space-y-6">
            <CustomerManagement title="Student Accounts Directory (Host Admin Console)" />
          </div>
        )}

        {/* TAB 4: STUDENT ARENA PREVIEW */}
        {activeAdminTab === 'arena-preview' && (
          <div className="space-y-6">
            <ContestsGrid
              contests={contests}
              loading={loadingContests}
              onRefresh={fetchAssignedContests}
              title="Student Arena Preview (Assigned Arenas)"
              subtitle="This is exactly how contestants view your assigned challenges, starting dates, entry fees, and status badges."
            />
          </div>
        )}

        {/* Create Contest Modal */}
        <CreateContestModal
          open={createContestModalOpen}
          onClose={() => setCreateContestModalOpen(false)}
          onContestCreated={() => reloadAll()}
        />
      </div>
    </AdminLayout>
  );
};

export default DashboardPage;
