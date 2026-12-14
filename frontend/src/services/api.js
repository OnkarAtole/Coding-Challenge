import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !error.config?.url?.includes('/auth/login')) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    }
    return Promise.reject(error);
  }
);

export const authService = {
  register: (payload) => api.post('/auth/register', payload).then((res) => res.data),
  login: (payload) => api.post('/auth/login', payload).then((res) => res.data),
  getMe: () => api.get('/auth/me').then((res) => res.data),
  updatePassword: (payload) => api.put('/auth/password', payload).then((res) => res.data),
};

export const adminService = {
  getStats: () => api.get('/admin/stats').then((res) => res.data),
  getUsers: (params) => api.get('/admin/users', { params }).then((res) => res.data),
  getUserDetails: (id) => api.get(`/admin/users/${id}`).then((res) => res.data),
  createUser: (payload) => api.post('/admin/users', payload).then((res) => res.data),
  getStoreOwners: () => api.get('/admin/store-owners').then((res) => res.data),
  getStores: (params) => api.get('/admin/stores', { params }).then((res) => res.data),
  createStore: (payload) => api.post('/admin/stores', payload).then((res) => res.data),
};

export const userService = {
  getStores: (params) => api.get('/user/stores', { params }).then((res) => res.data),
  submitRating: (storeId, rating) =>
    api.post(`/user/stores/${storeId}/rating`, { rating }).then((res) => res.data),
  updateRating: (storeId, rating) =>
    api.put(`/user/stores/${storeId}/rating`, { rating }).then((res) => res.data),
};

export const ownerService = {
  getDashboard: (params) => api.get('/owner/dashboard', { params }).then((res) => res.data),
};

export function extractApiError(err, fallback = 'Something went wrong. Please try again.') {
  if (!err?.response) {
    return 'Cannot connect to the backend server. Please ensure the backend is running on port 5000 and connected to PostgreSQL.';
  }
  return err.response.data?.message || fallback;
}

export function extractFieldErrors(err) {
  return err?.response?.data?.errors || {};
}

export default api;
