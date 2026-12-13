import React, { useState, useEffect, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  SuperAdminLayout,
  SuperAdminStats,
  SuperAdminAdminsTable,
  SuperAdminContestsTable,
  SuperAdminContestsManagement,
  SuperAdminEscrowCard,
  SuperAdminAuditFeed,
  SuperAdminCreateAdminModal,
  SuperAdminAccessControl,
} from '../components/superadmin';
import { CustomerManagement } from '../components/common';
import { CreateContestModal } from '../components/contests';
import { Chip, Button } from '@mui/material';
import ShieldIcon from '@mui/icons-material/Shield';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import SupervisorAccountIcon from '@mui/icons-material/SupervisorAccount';
import AddCircleIcon from '@mui/icons-material/AddCircle';
import RefreshIcon from '@mui/icons-material/Refresh';
import { useSnackbar } from '../context/SnackbarContext';
import { superAdminAPI, contestAPI } from '../services/api';

const SuperAdminDashboardPage = () => {
  const { showSuccess, showError } = useSnackbar();
  const location = useLocation();
  const navigate = useNavigate();

  // Determine active view from URL route
  const getActiveTabFromPath = () => {
    const path = location.pathname;
    if (path.startsWith('/super-admin/contests')) return 'contests';
    if (path === '/super-admin/access-control') return 'access-control';
    if (path === '/super-admin/admins') return 'add-admin';
    if (path === '/super-admin/customers') return 'customers';
    if (path === '/super-admin/transactions') return 'transactions';
    return 'dashboard';
  };

  const activeTab = getActiveTabFromPath();

  const [createAdminModalOpen, setCreateAdminModalOpen] = useState(false);
  const [createContestModalOpen, setCreateContestModalOpen] = useState(false);

  // Live Admins State from Database
  const [adminsList, setAdminsList] = useState([]);
  const [loadingAdmins, setLoadingAdmins] = useState(false);

  // Live Contests State from Database
  const [contestsList, setContestsList] = useState([]);

  // Live Comprehensive Dashboard Stats
  const [dashboardStats, setDashboardStats] = useState(null);

  // Fetch real host administrators from MongoDB
  const fetchAdmins = useCallback(async () => {
    try {
      setLoadingAdmins(true);
      const res = await superAdminAPI.getAdmins();
      if (res.data && res.data.success) {
        setAdminsList(res.data.admins || []);
      }
    } catch (err) {
      console.warn('Could not fetch host admins:', err.response?.data?.message || err.message);
    } finally {
      setLoadingAdmins(false);
    }
  }, []);

  // Fetch real contests from MongoDB
  const fetchContests = useCallback(async () => {
    try {
      const res = await contestAPI.getContests();
      if (res.data && res.data.success) {
        setContestsList(res.data.contests || []);
      }
    } catch (err) {
      console.warn('Could not fetch contests:', err.response?.data?.message || err.message);
    }
  }, []);

  // Fetch real-time dashboard analytics
  const fetchStats = useCallback(async () => {
    try {
      const res = await superAdminAPI.getDashboardStats();
      if (res.data && res.data.success) {
        setDashboardStats(res.data.stats || null);
      }
    } catch (err) {
      console.warn('Could not fetch dashboard stats:', err.response?.data?.message || err.message);
    }
  }, []);

  const reloadAll = useCallback(() => {
    fetchAdmins();
    fetchContests();
    fetchStats();
  }, [fetchAdmins, fetchContests, fetchStats]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [adminsRes, contestsRes, statsRes] = await Promise.all([
          superAdminAPI.getAdmins(),
          contestAPI.getContests(),
          superAdminAPI.getDashboardStats(),
        ]);
        if (!cancelled) {
          if (adminsRes.data?.success) setAdminsList(adminsRes.data.admins || []);
          if (contestsRes.data?.success) setContestsList(contestsRes.data.contests || []);
          if (statsRes.data?.success) setDashboardStats(statsRes.data.stats || null);
        }
      } catch (err) {
        console.warn('Could not fetch super admin dashboard data:', err.response?.data?.message || err.message);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Callback when a new Admin is provisioned by Super Admin
  const handleAdminCreated = (newAdmin) => {
    setAdminsList((prev) => [newAdmin, ...prev]);
    fetchStats();
  };

  // Callback when a new Contest is created
  const handleContestCreated = () => {
    fetchContests();
    fetchStats();
  };

  // Toggle Admin status (Active / Suspended)
  const handleToggleAdminStatus = async (adminId) => {
    try {
      const res = await superAdminAPI.toggleAdminStatus(adminId);
      if (res.data && res.data.success) {
        showSuccess(res.data.message);
        setAdminsList((prev) =>
          prev.map((adm) => (adm.id === adminId ? { ...adm, isActive: res.data.admin.isActive } : adm))
        );
        fetchStats();
      }
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to update administrator status');
    }
  };

  return (
    <SuperAdminLayout
      adminCount={adminsList.length}
      contestCount={contestsList.length}
      activeTab={activeTab}
      onSelectTab={(tab) => {
        if (tab === 'dashboard') navigate('/super-admin');
        else if (tab === 'contests') navigate('/super-admin/contests');
        else if (tab === 'admins') navigate('/super-admin/admins');
        else if (tab === 'customers') navigate('/super-admin/customers');
        else if (tab === 'transactions') navigate('/super-admin/transactions');
      }}
    >
      <div className="space-y-6 max-w-7xl mx-auto">
        {/* TAB 1: DASHBOARD (Executive Overview) - Route: /super-admin */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            {/* Welcome Banner */}
            <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-red-950/40 via-slate-900 to-slate-900 border border-red-500/20 relative overflow-hidden shadow-2xl">
              <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-2">
                  <div className="flex items-center space-x-3">
                    <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
                      Chief Super Admin Command Console 👑
                    </h1>
                    <Chip
                      icon={<ShieldIcon sx={{ fontSize: 16 }} />}
                      label="SUPER ADMIN"
                      color="error"
                      size="small"
                      sx={{ fontWeight: 800, fontSize: '0.7rem' }}
                    />
                  </div>
                  <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
                    Live platform overview: monitor contest submissions, crown tournament champions, audit direct Razorpay prize payouts, and manage host administrators.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <Button
                    variant="contained"
                    color="primary"
                    startIcon={<AddCircleIcon />}
                    onClick={() => setCreateContestModalOpen(true)}
                    sx={{
                      py: 1,
                      px: 2.5,
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      textTransform: 'none',
                      boxShadow: '0 4px 14px rgba(99, 102, 241, 0.4)',
                    }}
                  >
                    + Create New Contest
                  </Button>

                  <Button
                    variant="contained"
                    color="error"
                    startIcon={<PersonAddIcon />}
                    onClick={() => navigate('/super-admin/admins')}
                    sx={{
                      py: 1,
                      px: 2.5,
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      textTransform: 'none',
                      boxShadow: '0 4px 14px rgba(239, 68, 68, 0.4)',
                    }}
                  >
                    + Register Host Admin
                  </Button>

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
            </div>

            {/* Top Metrics Cards with LIVE REAL-TIME DATA */}
            <SuperAdminStats stats={dashboardStats} />

            {/* Live Competitions Oversight */}
            <SuperAdminContestsTable contests={contestsList} />

            {/* Platform Escrow Vault with LIVE REAL-TIME METRICS */}
            <SuperAdminEscrowCard
              financial={dashboardStats?.financial}
              contests={dashboardStats?.contests}
            />

            {/* Side-by-side: Admins Preview + Live Audit Feed */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              <SuperAdminAdminsTable
                admins={adminsList}
                loading={loadingAdmins}
                onToggleStatus={handleToggleAdminStatus}
                onOpenCreateModal={() => setCreateAdminModalOpen(true)}
              />
              <SuperAdminAuditFeed logs={dashboardStats?.auditFeed || []} />
            </div>
          </div>
        )}

        {/* TAB 2: CONTESTS MANAGEMENT - Route: /super-admin/contests */}
        {activeTab === 'contests' && (
          <div className="space-y-6">
            <SuperAdminContestsManagement
              onContestsUpdated={(updated) => {
                setContestsList(updated);
                fetchStats();
              }}
            />
          </div>
        )}

        {/* TAB 2.5: ACCESS DELEGATIONS & PERMISSIONS HUB - Route: /super-admin/access-control */}
        {activeTab === 'access-control' && (
          <SuperAdminAccessControl />
        )}

        {/* TAB 3: ADD NEW ADMIN - Route: /super-admin/admins */}
        {activeTab === 'add-admin' && (
          <div className="space-y-6">
            {/* Header Card */}
            <div className="p-6 rounded-3xl bg-gradient-to-r from-red-950/40 via-slate-900 to-slate-900 border border-red-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl">
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 rounded-2xl bg-red-500/10 border border-red-500/30 flex items-center justify-center flex-shrink-0">
                  <SupervisorAccountIcon sx={{ color: '#f87171', fontSize: 26 }} />
                </div>
                <div>
                  <h2 className="text-xl font-extrabold text-white">
                    Host Administrator Registration & Governance
                  </h2>
                  <p className="text-xs text-slate-300">
                    Only Super Admin has authority to provision internal Host Administrator credentials.
                  </p>
                </div>
              </div>

              <Button
                variant="contained"
                color="error"
                startIcon={<PersonAddIcon />}
                onClick={() => setCreateAdminModalOpen(true)}
                sx={{
                  py: 1,
                  px: 2.5,
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  textTransform: 'none',
                  boxShadow: '0 4px 14px rgba(239, 68, 68, 0.4)',
                }}
              >
                + Register New Admin
              </Button>
            </div>

            {/* Full Admins Management Table */}
            <SuperAdminAdminsTable
              admins={adminsList}
              loading={loadingAdmins}
              onToggleStatus={handleToggleAdminStatus}
              onOpenCreateModal={() => setCreateAdminModalOpen(true)}
            />
          </div>
        )}

        {/* TAB 4: CUSTOMERS MANAGEMENT - Route: /super-admin/customers */}
        {activeTab === 'customers' && (
          <div className="space-y-6">
            <CustomerManagement title="Student & Customer Directory (Super Admin Console)" />
          </div>
        )}
      </div>

      {/* Register Host Admin Modal */}
      <SuperAdminCreateAdminModal
        open={createAdminModalOpen}
        onClose={() => setCreateAdminModalOpen(false)}
        onAdminCreated={handleAdminCreated}
      />

      {/* Create Contest Modal */}
      <CreateContestModal
        open={createContestModalOpen}
        onClose={() => setCreateContestModalOpen(false)}
        onContestCreated={handleContestCreated}
      />
    </SuperAdminLayout>
  );
};

export default SuperAdminDashboardPage;
