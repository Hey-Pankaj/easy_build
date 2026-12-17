import axios from 'axios';

export const API_ORIGIN = (import.meta.env.VITE_API_URL || '').trim().replace(/\/$/, '');

export const resolveAssetUrl = (url) => {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('blob:') || url.startsWith('data:')) {
    return url;
  }
  return API_ORIGIN ? `${API_ORIGIN}${url.startsWith('/') ? '' : '/'}${url}` : url;
};

const api = axios.create({
  baseURL: API_ORIGIN ? `${API_ORIGIN}/api` : '/api',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('rb_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      const currentPath = window.location.pathname;
      if (currentPath.startsWith('/app')) {
        localStorage.removeItem('rb_token');
      }
    }
    return Promise.reject(err);
  }
);

export default api;
