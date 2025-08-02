import axios from 'axios';

const API_BASE_URL = '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Token management
let accessToken: string | null = null;
let refreshToken: string | null = null;

// Load tokens from localStorage on init
const loadTokens = () => {
  accessToken = localStorage.getItem('accessToken');
  refreshToken = localStorage.getItem('refreshToken');
};

loadTokens();

// Save tokens to localStorage
const saveTokens = (tokens: { accessToken: string; refreshToken: string }) => {
  accessToken = tokens.accessToken;
  refreshToken = tokens.refreshToken;
  localStorage.setItem('accessToken', tokens.accessToken);
  localStorage.setItem('refreshToken', tokens.refreshToken);
};

// Clear tokens
const clearTokens = () => {
  accessToken = null;
  refreshToken = null;
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
};

// Request interceptor to add auth header
api.interceptors.request.use(
  (config) => {
    if (accessToken && config.headers) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle token refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry && refreshToken) {
      originalRequest._retry = true;

      try {
        const response = await axios.post(`${API_BASE_URL}/auth/refresh`, {
          refreshToken,
        });

        const { tokens } = response.data;
        saveTokens(tokens);

        originalRequest.headers.Authorization = `Bearer ${tokens.accessToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        clearTokens();
        window.location.href = '/auth';
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

// Auth API
export const authApi = {
  signup: async (email: string, password: string, role: string, companyName?: string) => {
    const response = await api.post('/auth/signup', { email, password, role, companyName });
    const { user, tokens } = response.data;
    saveTokens(tokens);
    return user;
  },

  login: async (email: string, password: string) => {
    const response = await api.post('/auth/login', { email, password });
    const { user, tokens } = response.data;
    saveTokens(tokens);
    return user;
  },

  logout: async () => {
    try {
      await api.post('/auth/logout', { refreshToken });
    } finally {
      clearTokens();
    }
  },
};

// User API
export const userApi = {
  getMe: () => api.get('/users/me').then(res => res.data),
  getAllUsers: () => api.get('/users').then(res => res.data),
  getUsersByCompany: (companyId?: string) => 
    api.get(`/users/company/${companyId || ''}`).then(res => res.data),
  createMember: (email: string) => 
    api.post('/users/members', { email }).then(res => res.data),
  updateUser: (userId: string, data: any) => 
    api.patch(`/users/${userId}`, data).then(res => res.data),
};

// Company API
export const companyApi = {
  getAll: () => api.get('/companies').then(res => res.data),
  getById: (id: string) => api.get(`/companies/${id}`).then(res => res.data),
  update: (id: string, data: any) => api.patch(`/companies/${id}`, data).then(res => res.data),
};

// File API
export const fileApi = {
  upload: (name: string, content: string, mimeType: string) => 
    api.post('/files', { name, content, mimeType }).then(res => res.data),
  getById: (id: string) => api.get(`/files/${id}`).then(res => res.data),
  getByAdmin: (adminId?: string) => 
    api.get(`/files/admin/${adminId || ''}`).then(res => res.data),
  delete: (id: string) => api.delete(`/files/${id}`).then(res => res.data),
};

// Training API
export const trainingApi = {
  createModule: (data: any) => 
    api.post('/training/modules', data).then(res => res.data),
  getModule: (id: string) => 
    api.get(`/training/modules/${id}`).then(res => res.data),
  getAssignedModules: () => 
    api.get('/training/modules/assigned').then(res => res.data),
  getModulesByAdmin: (adminId?: string) => 
    api.get(`/training/modules/admin/${adminId || ''}`).then(res => res.data),
  updateModule: (id: string, data: any) => 
    api.patch(`/training/modules/${id}`, data).then(res => res.data),
  deleteModule: (id: string) => 
    api.delete(`/training/modules/${id}`).then(res => res.data),
  createAttempt: (data: any) => 
    api.post('/training/attempts', data).then(res => res.data),
  getAttempts: (params?: { moduleId?: string; userId?: string }) => 
    api.get('/training/attempts', { params }).then(res => res.data),
};

export { clearTokens };