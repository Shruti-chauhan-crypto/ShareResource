import axios from 'axios';

const baseURL = import.meta.env.VITE_API_URL;
if (!baseURL) throw new Error('Set VITE_API_URL in frontend/.env');

export const tokenKey = 'borrowhub.token:' + baseURL;
const api = axios.create({ baseURL, timeout: 15000 });

api.interceptors.request.use(config => {
  const token = sessionStorage.getItem(tokenKey);
  const isPublic = ['/health', '/auth/login', '/auth/register'].includes(config.url);
  if (token && !isPublic) config.headers.Authorization = 'Bearer ' + token;
  return config;
});

api.interceptors.response.use(response => response, error => {
  const token = sessionStorage.getItem(tokenKey);
  if (error.response?.status === 401 && token &&
      error.config?.headers?.Authorization === 'Bearer ' + token) {
    sessionStorage.removeItem(tokenKey);
    window.dispatchEvent(new Event('borrowhub:session-expired'));
  }
  return Promise.reject(error);
});

export default api;
