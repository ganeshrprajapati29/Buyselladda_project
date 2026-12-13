import { lazy, Suspense, useEffect, useState } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import api, { getToken, setToken } from './api';
import Layout from './components/Layout';
import { Loader } from './components/ui';
import Login from './pages/Login';

const Dashboard = lazy(() => import('./pages/Dashboard'));
const Ads = lazy(() => import('./pages/Ads'));
const Users = lazy(() => import('./pages/Users'));
const Categories = lazy(() => import('./pages/Categories'));
const Reports = lazy(() => import('./pages/Reports'));
const Orders = lazy(() => import('./pages/Orders'));
const Tickets = lazy(() => import('./pages/Tickets'));
const Settings = lazy(() => import('./pages/Settings'));
const Admins = lazy(() => import('./pages/Admins'));
const Logs = lazy(() => import('./pages/Logs'));
const Notifications = lazy(() => import('./pages/Notifications'));
const Crud = lazy(() => import('./pages/Crud'));
const Integrations = lazy(() => import('./pages/Integrations'));
const Appearance = lazy(() => import('./pages/Appearance'));

export default function App() {
  const [me, setMe] = useState(null);
  const [loading, setLoading] = useState(!!getToken());
  const navigate = useNavigate();

  const loadMe = () => api.get('/admin/me').then(({ data }) => setMe(data)).catch((e) => { if ([401, 403].includes(e.response?.status)) setToken(null); setMe(null); });

  useEffect(() => {
    if (!getToken()) return;
    loadMe().finally(() => setLoading(false));
  }, []);

  const logout = () => { setToken(null); setMe(null); navigate('/login'); };

  if (loading) return <Loader full />;
  if (!me) {
    return (
      <Routes>
        <Route path="/login" element={<Login onLogin={() => loadMe().then(() => navigate('/'))} />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }
  const p = me.permissions;
  const guard = (perm, el) => (p.includes(perm) ? el : <div className="card p-10 text-center text-slate-500">You do not have access to this section.</div>);
  return (
    <Suspense fallback={<Loader />}>
      <Routes>
        <Route element={<Layout me={me.user} perms={p} roleName={me.roleName} onLogout={logout} />}>
          <Route index element={p.includes('dashboard') ? <Dashboard /> : <div className="card p-10 text-center">Welcome, {me.user.name}</div>} />
          <Route path="ads" element={guard('ads', <Ads />)} />
          <Route path="users" element={guard('users', <Users />)} />
          <Route path="categories" element={guard('categories', <Categories />)} />
          <Route path="locations" element={guard('locations', <Crud kind="locations" />)} />
          <Route path="packages" element={guard('packages', <Crud kind="packages" />)} />
          <Route path="orders" element={guard('orders', <Orders />)} />
          <Route path="reports" element={guard('reports', <Reports />)} />
          <Route path="tickets" element={guard('tickets', <Tickets />)} />
          <Route path="notifications" element={guard('notifications', <Notifications />)} />
          <Route path="banners" element={guard('banners', <Crud kind="banners" />)} />
          <Route path="pages" element={guard('pages', <Crud kind="pages" />)} />
          <Route path="faqs" element={guard('faqs', <Crud kind="faqs" />)} />
          <Route path="admins" element={guard('admins', <Admins me={me.user} />)} />
          <Route path="logs" element={guard('logs', <Logs />)} />
          <Route path="integrations" element={guard('settings', <Integrations />)} />
          <Route path="appearance" element={guard('banners', <Appearance />)} />
          <Route path="settings" element={p.includes('settings') || p.includes('payments') ? <Settings perms={p} /> : guard('settings', null)} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
