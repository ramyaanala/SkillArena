import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { ThemeProvider, CssBaseline } from '@mui/material';
import { GoogleOAuthProvider } from '@react-oauth/google';
import theme from './theme';
import { AuthProvider } from './context/AuthContext';
import { SnackbarProvider } from './context/SnackbarContext';
import { AppSnackbar } from './components/common';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import StudentContestArenaPage from './pages/StudentContestArenaPage';
import StudentMyContestsPage from './pages/StudentMyContestsPage';
import StudentTransactionsPage from './pages/StudentTransactionsPage';
import SuperAdminDashboardPage from './pages/SuperAdminDashboardPage';
import SuperAdminContestManagementPage from './pages/SuperAdminContestManagementPage';
import SuperAdminContestSubmissionsPage from './pages/SuperAdminContestSubmissionsPage';
import SuperAdminTransactionsPage from './pages/SuperAdminTransactionsPage';
import ProtectedRoute from './components/ProtectedRoute';

// Shell to conditionally show public Navbar/Footer outside of authenticated portals
const AppLayout = () => {
  const location = useLocation();
  const isPortalRoute = location.pathname.startsWith('/super-admin') || location.pathname.startsWith('/dashboard');

  return (
    <div className="flex flex-col min-h-screen bg-slate-950 text-slate-100 selection:bg-indigo-500 selection:text-white">
      {!isPortalRoute && <Navbar />}
      <main className="flex-grow">
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Authenticated Student/Admin Dashboard Routes */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/contests"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/my-contests"
            element={
              <ProtectedRoute>
                <StudentMyContestsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/transactions"
            element={
              <ProtectedRoute>
                <StudentTransactionsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/contests/:id"
            element={
              <ProtectedRoute>
                <StudentContestArenaPage />
              </ProtectedRoute>
            }
          />

          {/* Dedicated Super Admin Console Routes */}
          <Route
            path="/super-admin"
            element={
              <ProtectedRoute requiredRole="super_admin">
                <SuperAdminDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/super-admin/dashboard"
            element={
              <ProtectedRoute requiredRole="super_admin">
                <SuperAdminDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/super-admin/contests"
            element={
              <ProtectedRoute requiredRole="super_admin">
                <SuperAdminDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/super-admin/admins"
            element={
              <ProtectedRoute requiredRole="super_admin">
                <SuperAdminDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/super-admin/access-control"
            element={
              <ProtectedRoute requiredRole="super_admin">
                <SuperAdminDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/super-admin/customers"
            element={
              <ProtectedRoute requiredRole="super_admin">
                <SuperAdminDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/super-admin/transactions"
            element={
              <ProtectedRoute requiredRole="super_admin">
                <SuperAdminTransactionsPage />
              </ProtectedRoute>
            }
          />

          {/* Contest Management Route with ID (Admin & Super Admin) */}
          <Route
            path="/super-admin/contests/:id"
            element={
              <ProtectedRoute adminOnly>
                <SuperAdminContestManagementPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/contests/:id"
            element={
              <ProtectedRoute adminOnly>
                <SuperAdminContestManagementPage />
              </ProtectedRoute>
            }
          />

          {/* Contest Submissions Management Route with ID (Admin & Super Admin) */}
          <Route
            path="/super-admin/contests/:id/submissions"
            element={
              <ProtectedRoute adminOnly>
                <SuperAdminContestSubmissionsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/contests/:id/submissions"
            element={
              <ProtectedRoute adminOnly>
                <SuperAdminContestSubmissionsPage />
              </ProtectedRoute>
            }
          />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      {!isPortalRoute && <Footer />}
      {/* Global Bottom-Right Snackbar with Close Button & Timer */}
      <AppSnackbar />
    </div>
  );
};

function App() {
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || 'dummy-google-client-id.apps.googleusercontent.com';

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <GoogleOAuthProvider clientId={googleClientId}>
        <SnackbarProvider>
          <AuthProvider>
            <Router>
              <AppLayout />
            </Router>
          </AuthProvider>
        </SnackbarProvider>
      </GoogleOAuthProvider>
    </ThemeProvider>
  );
}

export default App;
