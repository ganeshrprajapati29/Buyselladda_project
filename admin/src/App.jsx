import { useEffect, useState } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import api, { getToken, setToken } from './api';
import Layout from './components/Layout';
import { Loader } from './components/ui';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Ads from './pages/Ads';
import Users from './pages/Users';
import Categories from './pages/Categories';
import Reports from './pages/Reports';
import { Packages, Banners } from './pages/Simple';
import Transactions from './pages/Transactions';
import Settings from './pages/Settings';

export default function App() {
  const [me, setMe] = useState(null);
  const [loading, setLoading] = useState(!!getToken());
  const navigate = useNavigate();

  useEffect(() => {
    if (!getToken()) return;
    api.get('/auth/me')
      .then(({ data }) => {
        if (data.user.role !== 'admin') throw new Error();
        setMe(data.user);
      })
      .catch(() => setToken(null))
      .finally(() => setLoading(false));
  }, []);

  const logout = () => { setToken(null); setMe(null); navigate('/login'); };

  if (loading) return <Loader full />;
  if (!me) {
    return (
      <Routes>
        <Route path="/login" element={<Login onLogin={setMe} />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }
  return (
    <Routes>
      <Route element={<Layout me={me} onLogout={logout} />}>
        <Route index element={<Dashboard />} />
        <Route path="ads" element={<Ads />} />
        <Route path="users" element={<Users me={me} />} />
        <Route path="categories" element={<Categories />} />
        <Route path="reports" element={<Reports />} />
        <Route path="packages" element={<Packages />} />
        <Route path="banners" element={<Banners />} />
        <Route path="transactions" element={<Transactions />} />
        <Route path="settings" element={<Settings />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
