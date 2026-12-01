import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { setToken } from '../api';

export default function Login({ onLogin }) {
  const [form, setForm] = useState({ identifier: '', password: '' });
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.post('/auth/login', form);
      if (data.user.role !== 'admin') throw new Error('This account is not an admin');
      setToken(data.token);
      onLogin(data.user);
      navigate('/');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-brand-700 via-brand-900 to-leaf-600 p-4">
      <form onSubmit={submit} className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-2xl">
        <img src={`${import.meta.env.BASE_URL}logo-full.png`} alt="BuySellAdda" className="mx-auto mb-2 h-24 w-auto" />
        <p className="mb-6 text-center text-sm text-slate-500">Admin panel login</p>
        <label className="label">Email</label>
        <input required autoFocus value={form.identifier} onChange={(e) => setForm({ ...form, identifier: e.target.value })} className="input mb-3" />
        <label className="label">Password</label>
        <input required type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="input" />
        <button disabled={busy} className="btn-primary mt-6 w-full py-2.5">{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </div>
  );
}
