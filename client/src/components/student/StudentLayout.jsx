import React, { useState } from 'react';
import StudentNavbar from './StudentNavbar';
import StudentSidebar from './StudentSidebar';

const StudentLayout = ({ children, contestCount = 0 }) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleToggleMobileSidebar = () => {
    setMobileOpen((prev) => !prev);
  };

  return (
    <div className="min-h-screen bg-[#020617] text-slate-100 flex flex-col selection:bg-indigo-500 selection:text-white">
      {/* Top Student Navbar */}
      <StudentNavbar onToggleMobileSidebar={handleToggleMobileSidebar} />

      {/* Main Area: Sidebar + Dynamic Content */}
      <div className="flex flex-1">
        <StudentSidebar
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
          contestCount={contestCount}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
          {children}
        </main>
      </div>
    </div>
  );
};

export default StudentLayout;
