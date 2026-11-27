import axios from 'axios';

export const API_BASE = import.meta.env.VITE_API_URL || '';
const TOKEN_KEY = 'bsa_token';

export const getToken = () => {
  try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
};
export const setToken = (t) => {
  try { t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY); } catch { /* ignore */ }
};

const api = axios.create({ baseURL: `${API_BASE}/api`, timeout: 30000 });

api.interceptors.request.use((cfg) => {
  const t = getToken();
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  return cfg;
});

api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err.response?.status === 401 && getToken()) {
      setToken(null);
      window.dispatchEvent(new Event('bsa:logout'));
    }
    err.message = err.response?.data?.message || (err.code === 'ECONNABORTED' ? 'Request timed out' : 'Network error, please try again');
    return Promise.reject(err);
  }
);

export async function uploadImages(files, onProgress) {
  const fd = new FormData();
  [...files].forEach((f) => fd.append('images', f));
  const { data } = await api.post('/uploads', fd, {
    onUploadProgress: (e) => onProgress?.(Math.round((e.loaded / (e.total || 1)) * 100)),
  });
  return data.urls;
}

export default api;
