import axios from 'axios';

const AUTH_STORAGE_KEY = 'sannhanh_user';

const api = axios.create({
  baseURL: '/api',
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (raw) {
      const user = JSON.parse(raw);
      if (user?._id) {
        config.headers['x-user-id'] = user._id;
      }
    }
  } catch {
    // Bỏ qua nếu localStorage lỗi JSON
  }
  return config;
});

export function getErrorMessage(err, fallback = 'Đã xảy ra lỗi, vui lòng thử lại') {
  return err?.response?.data?.message || err?.message || fallback;
}

export { AUTH_STORAGE_KEY };
export default api;
