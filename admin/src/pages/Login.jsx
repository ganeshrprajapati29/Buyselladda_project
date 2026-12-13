import { useState } from 'react';
import { BarChart3, Eye, EyeOff, Lock, Mail, ShieldCheck, Users, Wallet } from 'lucide-react';
import api, { setToken } from '../api';

const FEATURES = [
  [BarChart3, 'Live dashboard', 'Revenue, ads and users at a glance'],
  [ShieldCheck, 'Moderation tools', 'Approve, reject and feature ads in bulk'],
  [Wallet, 'Payments', 'Orders, invoices and Razorpay settings'],
  [Users, 'Team roles', 'Give every admin only the access they need'],
];

export default function Login({ onLogin }) {
  const [form, setForm] = useState({ identifier: '', password: '' });
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { data } = await api.post('/auth/login', form);
      if (data.user.role !== 'admin') throw new Error('This account does not have admin access');
      setToken(data.token);
      await onLogin(data.user);
    } catch (err) {
      setError(err.response?.status === 429 ? 'Too many attempts. Please wait a few minutes and try again.' : err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-white">
      <div className="relative hidden w-1/2 overflow-hidden bg-gradient-to-br from-ink via-brand-700 to-brand-900 p-12 text-white lg:flex lg:flex-col">
        <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-accent-500/30 blur-3xl" />
        <div className="absolute -bottom-24 -left-16 h-80 w-80 rounded-full bg-leaf-500/30 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <img src={`${import.meta.env.BASE_URL}logo-icon.png`} alt="" className="h-12 w-auto rounded-xl bg-white p-1.5" />
          <div>
            <div className="text-2xl font-black">Buy<span className="text-accent-400">Sell</span><span className="text-green-300">Adda</span></div>
            <div className="text-xs font-semibold tracking-[0.25em] text-blue-200">ADMIN CONSOLE</div>
          </div>
        </div>
        <div className="relative mt-auto">
          <h1 className="text-4xl font-black leading-tight">Run your marketplace<br />from one place.</h1>
          <p className="mt-3 max-w-md text-blue-100">Har Deal, Ek Nayi Shuruaat — manage listings, customers, payments and your team securely.</p>
          <div className="mt-10 grid grid-cols-2 gap-4">
            {FEATURES.map(([I, t, d]) => (
              <div key={t} className="rounded-2xl bg-white/10 p-4 backdrop-blur">
                <I className="h-6 w-6 text-amber-300" />
                <div className="mt-2 font-bold">{t}</div>
                <div className="text-sm text-blue-100">{d}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="relative mt-10 text-xs text-blue-200">© {new Date().getFullYear()} BuySellAdda. Authorised personnel only.</div>
      </div>

      <div className="flex w-full items-center justify-center bg-slate-50 p-6 lg:w-1/2">
        <form onSubmit={submit} className="w-full max-w-md">
          <img src={`${import.meta.env.BASE_URL}logo-full.png`} alt="BuySellAdda" className="mx-auto mb-6 h-20 w-auto lg:hidden" />
          <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-xl shadow-brand-900/5">
            <div className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-900"><Lock className="h-3.5 w-3.5" />Secure sign in</div>
            <h2 className="mt-3 text-2xl font-black text-ink">Welcome back</h2>
            <p className="mb-6 text-sm text-slate-500">Sign in to the BuySellAdda admin panel</p>

            {error && <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

            <label className="label">Email address</label>
            <div className="relative mb-4">
              <Mail className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input required autoFocus type="email" autoComplete="username" value={form.identifier} onChange={(e) => setForm({ ...form, identifier: e.target.value })} className="input py-2.5 pl-10" placeholder="admin@buyselladda.com" />
            </div>
            <label className="label">Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input required type={show ? 'text' : 'password'} autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="input py-2.5 pl-10 pr-10" placeholder="••••••••" />
              <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600" aria-label={show ? 'Hide password' : 'Show password'}>
                {show ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>
            <button disabled={busy} className="btn-primary mt-6 w-full py-3 text-base">{busy ? 'Signing in…' : 'Sign in'}</button>
            <p className="mt-5 text-center text-xs text-slate-400">Forgot your password? Ask a super admin to reset it from Admins &amp; roles.</p>
          </div>
          <a href="/" className="mt-5 block text-center text-sm font-semibold text-brand-900 hover:underline">← Back to website</a>
        </form>
      </div>
    </div>
  );
}
