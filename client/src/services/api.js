import axios from 'axios';

const API = axios.create({
  baseURL: '/api',
  withCredentials: true, // Crucial for sending & receiving session cookies
  headers: {
    'Content-Type': 'application/json',
  },
});

API.interceptors.request.use((config) => {
  try {
    const demoToken = localStorage.getItem('skillarena_demo_token');
    if (demoToken) {
      config.headers.Authorization = `Bearer ${demoToken}`;
    }
  } catch {
    // ignore storage errors
  }
  return config;
});

export const authAPI = {
  sendOtp: (data) => API.post('/auth/send-otp', data),
  verifyOtpAndRegister: (data) => API.post('/auth/verify-otp-register', data),
  googleAuth: (tokenData) => API.post('/auth/google', tokenData),
  register: (userData) => API.post('/auth/register', userData),
  login: (credentials) => API.post('/auth/login', credentials),
  getMe: () => API.get('/auth/me'),
  logout: () => API.post('/auth/logout'),
};

export const superAdminAPI = {
  getDashboardStats: () => API.get('/super-admin/dashboard-stats'),
  getAdmins: () => API.get('/super-admin/admins'),
  createAdmin: (adminData) => API.post('/super-admin/admins', adminData),
  updateAdminPermissions: (id, data) => API.put(`/super-admin/admins/${id}/permissions`, data),
  toggleAdminStatus: (id) => API.patch(`/super-admin/admins/${id}/toggle-status`),
};

export const customerAPI = {
  getCustomers: (params) => API.get('/customers', { params }),
  toggleCustomerStatus: (id) => API.patch(`/customers/${id}/toggle-status`),
  adjustCustomerWallet: (id, data) => API.post(`/customers/${id}/adjust-wallet`, data),
};

export const contestAPI = {
  getContests: (params) => API.get('/contests', { params }),
  getMyContests: () => API.get('/contests/my-contests'),
  getContestById: (id, params) => API.get(`/contests/${id}`, { params }),
  getContestLeaderboard: (id) => API.get(`/contests/${id}/leaderboard`),
  getAdminStats: () => API.get('/contests/admin/stats'),
  createContest: (contestData) => API.post('/contests', contestData),
  updateContest: (id, data) => API.put(`/contests/${id}`, data),
  assignAdmin: (id, data) => API.patch(`/contests/${id}/assign-admin`, data),
  startContestTask: (id) => API.post(`/contests/${id}/start`),
  submitContestTask: (id, data) => API.post(`/contests/${id}/submit`, data),
  publishContest: (id) => API.patch(`/contests/${id}/publish`),
  declareWinner: (id, data = {}) => API.post(`/contests/${id}/declare-winner`, data),
  deleteContest: (id) => API.delete(`/contests/${id}`),
};

export const paymentAPI = {
  createOrder: (data) => API.post('/payments/create-order', data),
  verifyPayment: (data) => API.post('/payments/verify-payment', data),
  payWithWallet: (data) => API.post('/payments/pay-with-wallet', data),
  refundEnrollment: (data) => API.post('/payments/refund-enrollment', data),
  refundContest: (contestId) => API.post(`/payments/refund-contest/${contestId}`),
  withdrawWinnings: (data) => API.post('/payments/withdraw-winnings', data),
  getMyTransactions: () => API.get('/payments/my-transactions'),
  getAllAdminTransactions: (params) => API.get('/payments/admin/all-transactions', { params }),
};

export default API;
