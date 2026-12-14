import axios, { type InternalAxiosRequestConfig } from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

const apiClient = axios.create({
  baseURL: API_URL,
  timeout: 10000,
});

// Request interceptor to add JWT token and mill scope
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    if (
      config.url?.startsWith('/api/v1/inventory-production/') ||
      config.url?.startsWith('/api/v1/quality-finished-goods/')
    ) {
      const selectedMillId = localStorage.getItem('selected_mill_id');
      if (selectedMillId) {
        config.params = { ...config.params, mill_id: config.params?.mill_id ?? selectedMillId };
      }
    }
    return config;
  },
  (error) => Promise.reject(error),
);

function clearSessionAndRedirect() {
  localStorage.removeItem('access_token');
  localStorage.removeItem('refresh_token');
  localStorage.removeItem('user');
  localStorage.removeItem('selected_mill_id');
  if (window.location.pathname !== '/login') {
    window.location.href = '/login';
  }
}

// Response interceptor to handle 401 refresh safely with _retry guard
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config as RetryableRequestConfig | undefined;
    const url = originalRequest?.url ?? '';

    const isAuthEndpoint =
      url.includes('/auth/login') ||
      url.includes('/auth/register') ||
      url.includes('/auth/refresh-token');

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !isAuthEndpoint
    ) {
      originalRequest._retry = true;
      const refreshToken = localStorage.getItem('refresh_token');

      if (refreshToken) {
        try {
          const response = await axios.post(`${API_URL}/auth/refresh-token`, {
            refresh_token: refreshToken,
          });
          localStorage.setItem('access_token', response.data.access_token);
          originalRequest.headers.Authorization = `Bearer ${response.data.access_token}`;
          return apiClient(originalRequest);
        } catch {
          clearSessionAndRedirect();
        }
      } else {
        clearSessionAndRedirect();
      }
    }
    return Promise.reject(error);
  },
);

export default apiClient;
