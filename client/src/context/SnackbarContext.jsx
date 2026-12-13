import React, { createContext, useContext, useState, useCallback } from 'react';

const SnackbarContext = createContext(null);

export const SnackbarProvider = ({ children }) => {
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'info', // 'success' | 'error' | 'warning' | 'info'
    duration: 5000,   // milliseconds before auto-closing
  });

  // Base trigger function
  const showSnackbar = useCallback((message, severity = 'info', duration = 5000) => {
    setSnackbar({
      open: true,
      message,
      severity,
      duration,
    });
  }, []);

  const showSuccess = useCallback((message, duration = 4500) => {
    showSnackbar(message, 'success', duration);
  }, [showSnackbar]);

  const showError = useCallback((message, duration = 5500) => {
    showSnackbar(message, 'error', duration);
  }, [showSnackbar]);

  const showInfo = useCallback((message, duration = 4500) => {
    showSnackbar(message, 'info', duration);
  }, [showSnackbar]);

  const showWarning = useCallback((message, duration = 5000) => {
    showSnackbar(message, 'warning', duration);
  }, [showSnackbar]);

  const hideSnackbar = useCallback((event, reason) => {
    if (reason === 'clickaway') return; // Don't close if user clicks elsewhere
    setSnackbar((prev) => ({ ...prev, open: false }));
  }, []);

  return (
    <SnackbarContext.Provider
      value={{
        snackbar,
        showSnackbar,
        showSuccess,
        showError,
        showInfo,
        showWarning,
        hideSnackbar,
      }}
    >
      {children}
    </SnackbarContext.Provider>
  );
};

export const useSnackbar = () => {
  const context = useContext(SnackbarContext);
  if (!context) {
    throw new Error('useSnackbar must be used within a SnackbarProvider');
  }
  return context;
};
