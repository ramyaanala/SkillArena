import React, { useState } from 'react';
import SuperAdminNavbar from './SuperAdminNavbar';
import SuperAdminSidebar from './SuperAdminSidebar';

const SuperAdminLayout = ({
  children,
  activeTab,
  onSelectTab,
  adminCount = 0,
  contestCount = 0,
}) => {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#050811] text-slate-100 flex flex-col font-sans">
      {/* 1. Super Admin Top Navbar */}
      <SuperAdminNavbar
        onToggleMobileSidebar={() => setMobileSidebarOpen((prev) => !prev)}
      />

      {/* 2. Body Container (Sidebar + Main View) */}
      <div className="flex flex-1 relative">
        {/* Responsive Sidebar */}
        <SuperAdminSidebar
          activeTab={activeTab}
          onSelectTab={onSelectTab}
          mobileOpen={mobileSidebarOpen}
          onCloseMobile={() => setMobileSidebarOpen(false)}
          adminCount={adminCount}
          contestCount={contestCount}
        />

        {/* Main Content Area */}
        <main className="flex-1 min-w-0 overflow-y-auto p-4 sm:p-6 lg:p-8 space-y-6">
          {children}
        </main>
      </div>
    </div>
  );
};

export default SuperAdminLayout;
