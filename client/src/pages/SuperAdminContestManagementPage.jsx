import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { SuperAdminLayout } from '../components/superadmin';
import { AdminLayout } from '../components/admin';
import { ContestDetailManagement } from '../components/contests';
import { useAuth } from '../context/AuthContext';

const SuperAdminContestManagementPage = () => {
  const { id } = useParams();
  const { isSuperAdmin } = useAuth();
  const navigate = useNavigate();

  const handleBack = () => {
    if (isSuperAdmin) {
      navigate('/super-admin/contests');
    } else {
      navigate('/dashboard');
    }
  };

  const content = (
    <div className="max-w-7xl mx-auto space-y-6">
      <ContestDetailManagement
        contestId={id}
        onBack={handleBack}
      />
    </div>
  );

  if (isSuperAdmin) {
    return (
      <SuperAdminLayout
        activeTab="contests"
        onSelectTab={(tab) => {
          if (tab === 'dashboard') navigate('/super-admin');
          else if (tab === 'contests') navigate('/super-admin/contests');
          else if (tab === 'admins') navigate('/super-admin/admins');
          else if (tab === 'customers') navigate('/super-admin/customers');
          else if (tab === 'transactions') navigate('/super-admin/transactions');
        }}
      >
        {content}
      </SuperAdminLayout>
    );
  }

  return (
    <AdminLayout
      activeTab="contests"
      onSelectTab={() => {
        navigate('/dashboard');
      }}
    >
      {content}
    </AdminLayout>
  );
};

export default SuperAdminContestManagementPage;
