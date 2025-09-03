import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// API endpoints
export const authAPI = {
  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }),
  register: (userData: any) =>
    api.post('/auth/register', userData),
  getMe: () =>
    api.get('/auth/me'),
  updateProfile: (userData: any) =>
    api.put('/auth/profile', userData),
  changePassword: (currentPassword: string, newPassword: string) =>
    api.put('/auth/change-password', { currentPassword, newPassword }),
};

export const auctionsAPI = {
  getAll: (params?: any) =>
    api.get('/auctions', { params }),
  getById: (id: number) =>
    api.get(`/auctions/${id}`),
  create: (auctionData: any) =>
    api.post('/auctions', auctionData),
  update: (id: number, auctionData: any) =>
    api.put(`/auctions/${id}`, auctionData),
  start: (id: number) =>
    api.put(`/auctions/${id}/start`),
  end: (id: number) =>
    api.put(`/auctions/${id}/end`),
  getMyAuctions: (params?: any) =>
    api.get('/auctions/farmer/my-auctions', { params }),
};

export const bidsAPI = {
  create: (bidData: any) =>
    api.post('/bids', bidData),
  getByAuction: (auctionId: number, params?: any) =>
    api.get(`/bids/auction/${auctionId}`, { params }),
  getMyBids: (params?: any) =>
    api.get('/bids/my-bids', { params }),
  getById: (id: number) =>
    api.get(`/bids/${id}`),
  cancel: (id: number) =>
    api.put(`/bids/${id}/cancel`),
};

export const paymentsAPI = {
  depositEscrow: (amount: number, method: string) =>
    api.post('/payments/escrow/deposit', { amount, method }),
  processAuctionPayment: (auctionId: number) =>
    api.post(`/payments/auction/${auctionId}`),
  updatePaymentStage: (auctionId: number, stage: string) =>
    api.put(`/payments/auction/${auctionId}/stage`, { stage }),
  getHistory: (params?: any) =>
    api.get('/payments/history', { params }),
  getEscrowBalance: () =>
    api.get('/payments/escrow/balance'),
};

export const transportAPI = {
  book: (bookingData: any) =>
    api.post('/transport/book', bookingData),
  getBookings: (params?: any) =>
    api.get('/transport/bookings', { params }),
  getBookingById: (id: number) =>
    api.get(`/transport/bookings/${id}`),
  updateBooking: (id: number, bookingData: any) =>
    api.put(`/transport/bookings/${id}`, bookingData),
  cancelBooking: (id: number) =>
    api.put(`/transport/bookings/${id}/cancel`),
  getTypes: () =>
    api.get('/transport/types'),
};

export const usersAPI = {
  getAll: (params?: any) =>
    api.get('/users', { params }),
  getById: (id: number) =>
    api.get(`/users/${id}`),
  updateStatus: (id: number, isActive: boolean) =>
    api.put(`/users/${id}/status`, { isActive }),
  approveProfile: (id: number) =>
    api.put(`/users/${id}/approve`),
  getStats: () =>
    api.get('/users/stats/overview'),
};

export const adminAPI = {
  getDashboard: () =>
    api.get('/admin/dashboard'),
  getPendingApprovals: (params?: any) =>
    api.get('/admin/pending-approvals', { params }),
  getAuctions: (params?: any) =>
    api.get('/admin/auctions', { params }),
  getTransportBookings: (params?: any) =>
    api.get('/admin/transport-bookings', { params }),
  getPaymentAnalytics: (params?: any) =>
    api.get('/admin/payments/analytics', { params }),
  getNotifications: (params?: any) =>
    api.get('/admin/notifications', { params }),
};

export const superAdminAPI = {
  getDashboard: () =>
    api.get('/super-admin/dashboard'),
  createAdmin: (adminData: any) =>
    api.post('/super-admin/admins', adminData),
  getAdmins: (params?: any) =>
    api.get('/super-admin/admins', { params }),
  getFinancials: (params?: any) =>
    api.get('/super-admin/financials', { params }),
  getLogs: (params?: any) =>
    api.get('/super-admin/logs', { params }),
  updateAdminStatus: (id: number, isActive: boolean) =>
    api.put(`/super-admin/admins/${id}/status`, { isActive }),
  getUserAnalytics: () =>
    api.get('/super-admin/users/analytics'),
};

export default api;
