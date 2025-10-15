import axios from 'axios';

const api = axios.create({
  baseURL: import.meta?.env?.VITE_API_BASE_URL || 'http://localhost:5000/api',
  withCredentials: true,
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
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
      // Only redirect to login if it's not the /auth/me endpoint
      // The /auth/me endpoint is expected to return 401 when not logged in
      if (!error.config?.url?.includes('/auth/me')) {
        localStorage.removeItem('user');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;


