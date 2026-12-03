import axios from 'axios';

const AUTH_STORAGE_KEY = 'sannhanh_user';
const TOKEN_STORAGE_KEY = 'sannhanh_token';

const api = axios.create({
  baseURL: '/api',
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  try {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  } catch {
    // Bỏ qua nếu trình duyệt chặn localStorage
  }
  return config;
});

export function getErrorMessage(err, fallback = 'Đã xảy ra lỗi, vui lòng thử lại') {
  return err?.response?.data?.message || err?.message || fallback;
}

export { AUTH_STORAGE_KEY, TOKEN_STORAGE_KEY };
export default api;
