import axios from 'axios';

const KEY = 'bsa_admin_token';
export const getToken = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
export const setToken = (t) => { try { if (t) localStorage.setItem(KEY, t); else localStorage.removeItem(KEY); } catch { /* ignore */ } };

const API_BASE = import.meta.env.VITE_API_URL || '';
const api = axios.create({ baseURL: `${API_BASE}/api`, timeout: 30000 });
api.interceptors.request.use((c) => {
  const t = getToken();
  if (t) c.headers.Authorization = `Bearer ${t}`;
  return c;
});
api.interceptors.response.use((r) => r, (err) => {
  if ([401, 403].includes(err.response?.status) && getToken()) {
    setToken(null);
    window.location.href = `${import.meta.env.BASE_URL}login`;
  }
  err.message = err.response?.data?.message || 'Network error, please try again';
  return Promise.reject(err);
});

export const imgUrl = (u) => (!u ? `${import.meta.env.BASE_URL}placeholder.svg` : /^https?:/.test(u) ? u : `${API_BASE}${u}`);
export const money = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
export const date = (d) => new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

export async function upload(file) {
  const fd = new FormData();
  fd.append('images', file);
  const { data } = await api.post('/uploads', fd);
  return data.urls[0];
}

export default api;
