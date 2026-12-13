import { useEffect, useState } from 'react';
import { ArrowLeft, KeyRound, Mail, Phone } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { Modal, Spinner } from './ui';

// home | phone | otp | email | register | forgot | reset
export default function LoginModal() {
  const { loginOpen, setLoginOpen, login } = useAuth();
  const [mode, setMode] = useState('home');
  const [busy, setBusy] = useState(false);
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [wait, setWait] = useState(0);
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [fp, setFp] = useState({ identifier: '', otp: '', newPassword: '' });

  useEffect(() => { if (loginOpen) { setMode('home'); setOtp(''); } }, [loginOpen]);
  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const run = async (fn) => {
    setBusy(true);
    try { await fn(); } catch (e) { toast.error(e.message); } finally { setBusy(false); }
  };
  const devHint = (data, set) => {
    if (data.devOtp) { set(data.devOtp); toast.success(`Test mode OTP: ${data.devOtp}`, { duration: 6000 }); } else toast.success(data.message || 'OTP sent');
  };

  const sendOtp = (e) => {
    e?.preventDefault();
    run(async () => {
      const { data } = await api.post('/auth/otp/send', { phone, purpose: 'login' });
      setMode('otp');
      setWait(30);
      devHint(data, setOtp);
    });
  };
  const verifyOtp = (e) => {
    e.preventDefault();
    run(async () => {
      const { data } = await api.post('/auth/otp/verify', { phone, otp });
      login(data.token, data.user);
      toast.success(`Welcome, ${data.user.name}`);
    });
  };
  const emailLogin = (e) => {
    e.preventDefault();
    run(async () => {
      const { data } = await api.post('/auth/login', { identifier: form.email, password: form.password });
      login(data.token, data.user);
      toast.success(`Welcome back, ${data.user.name}`);
    });
  };
  const register = (e) => {
    e.preventDefault();
    run(async () => {
      const { data } = await api.post('/auth/register', form);
      login(data.token, data.user);
      toast.success('Account created');
    });
  };
  const forgot = (e) => {
    e?.preventDefault();
    run(async () => {
      const { data } = await api.post('/auth/password/forgot', { identifier: fp.identifier });
      setMode('reset');
      setWait(30);
      devHint(data, (v) => setFp((x) => ({ ...x, otp: v })));
    });
  };
  const reset = (e) => {
    e.preventDefault();
    run(async () => {
      const { data } = await api.post('/auth/password/reset', fp);
      login(data.token, data.user);
      toast.success('Password changed. You are logged in.');
    });
  };

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const backTo = { otp: 'phone', register: 'email', forgot: 'email', reset: 'forgot' };
  const back = (
    <button type="button" onClick={() => setMode(backTo[mode] || 'home')} className="mb-4 flex items-center gap-1 text-sm font-semibold text-slate-600 hover:text-slate-900">
      <ArrowLeft className="h-4 w-4" />Back
    </button>
  );
  const resend = (fn) => (
    <button type="button" disabled={busy || wait > 0} onClick={fn} className="mt-3 w-full text-sm font-semibold text-brand-900 hover:underline disabled:text-slate-400 disabled:no-underline">
      {wait > 0 ? `Resend code in ${wait}s` : 'Resend code'}
    </button>
  );
  const otpInput = (value, onChange) => (
    <input autoFocus inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={value} onChange={(e) => onChange(e.target.value.replace(/\D/g, ''))} className="input text-center text-2xl tracking-[0.5em]" placeholder="------" />
  );

  return (
    <Modal open={loginOpen} onClose={() => setLoginOpen(false)} title="">
      {mode === 'home' && (
        <div className="text-center">
          <img src="/logo-full.png" alt="BuySellAdda" className="mx-auto mb-3 h-24 w-auto" />
          <p className="mb-6 text-sm text-slate-600">Help us become one of the safest places to buy and sell</p>
          <button onClick={() => setMode('phone')} className="btn-outline mb-3 w-full py-3"><Phone className="h-5 w-5" />Continue with phone</button>
          <button onClick={() => setMode('email')} className="btn-outline w-full py-3"><Mail className="h-5 w-5" />Continue with email</button>
          <p className="mt-6 text-xs text-slate-500">All your personal details are safe with us. By continuing you accept our Terms and Privacy policy.</p>
        </div>
      )}

      {mode === 'phone' && (
        <form onSubmit={sendOtp}>
          {back}
          <h4 className="mb-1 text-xl font-bold">Enter your phone number</h4>
          <p className="mb-4 text-sm text-slate-500">We will send you a 6 digit verification code</p>
          <div className="flex overflow-hidden rounded-xl border border-slate-300 focus-within:border-brand-500">
            <span className="flex items-center border-r border-slate-200 bg-slate-50 px-3 text-sm font-semibold">+91</span>
            <input autoFocus inputMode="numeric" maxLength={10} value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))} className="flex-1 px-3 py-3 text-sm outline-none" placeholder="Phone number" />
          </div>
          <button disabled={busy || !/^[6-9]\d{9}$/.test(phone)} className="btn-primary mt-5 w-full py-3">{busy ? <Spinner /> : 'Send OTP'}</button>
        </form>
      )}

      {mode === 'otp' && (
        <form onSubmit={verifyOtp}>
          {back}
          <h4 className="mb-1 text-xl font-bold">Enter verification code</h4>
          <p className="mb-4 text-sm text-slate-500">Sent to +91 {phone}</p>
          {otpInput(otp, setOtp)}
          <button disabled={busy || otp.length !== 6} className="btn-primary mt-5 w-full py-3">{busy ? <Spinner /> : 'Verify & Login'}</button>
          {resend(sendOtp)}
        </form>
      )}

      {mode === 'email' && (
        <form onSubmit={emailLogin}>
          {back}
          <h4 className="mb-4 text-xl font-bold">Login with email</h4>
          <label className="label">Email or phone</label>
          <input autoFocus required value={form.email} onChange={set('email')} className="input mb-3" placeholder="you@example.com" />
          <div className="flex items-center justify-between"><label className="label">Password</label><button type="button" onClick={() => { setFp({ identifier: form.email, otp: '', newPassword: '' }); setMode('forgot'); }} className="mb-1.5 text-xs font-semibold text-brand-900 hover:underline">Forgot password?</button></div>
          <input required type="password" value={form.password} onChange={set('password')} className="input" placeholder="Password" />
          <button disabled={busy} className="btn-primary mt-5 w-full py-3">{busy ? <Spinner /> : 'Login'}</button>
          <p className="mt-4 text-center text-sm text-slate-600">New to BuySellAdda? <button type="button" onClick={() => setMode('register')} className="font-bold text-brand-900 hover:underline">Create account</button></p>
        </form>
      )}

      {mode === 'register' && (
        <form onSubmit={register}>
          {back}
          <h4 className="mb-4 text-xl font-bold">Create your account</h4>
          <label className="label">Full name</label>
          <input autoFocus required value={form.name} onChange={set('name')} className="input mb-3" placeholder="Your name" />
          <label className="label">Email</label>
          <input required type="email" value={form.email} onChange={set('email')} className="input mb-3" placeholder="you@example.com" />
          <label className="label">Password</label>
          <input required minLength={6} type="password" value={form.password} onChange={set('password')} className="input" placeholder="At least 6 characters" />
          <button disabled={busy} className="btn-primary mt-5 w-full py-3">{busy ? <Spinner /> : 'Create account'}</button>
        </form>
      )}

      {mode === 'forgot' && (
        <form onSubmit={forgot}>
          {back}
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-900"><KeyRound className="h-6 w-6" /></div>
          <h4 className="mb-1 text-xl font-bold">Forgot password?</h4>
          <p className="mb-4 text-sm text-slate-500">Enter your registered mobile number or email. We'll send a code to reset your password.</p>
          <input autoFocus required value={fp.identifier} onChange={(e) => setFp({ ...fp, identifier: e.target.value.trim() })} className="input" placeholder="Mobile number or email" />
          <button disabled={busy || !fp.identifier} className="btn-primary mt-5 w-full py-3">{busy ? <Spinner /> : 'Send code'}</button>
        </form>
      )}

      {mode === 'reset' && (
        <form onSubmit={reset}>
          {back}
          <h4 className="mb-1 text-xl font-bold">Set a new password</h4>
          <p className="mb-4 text-sm text-slate-500">Enter the code sent to {fp.identifier}</p>
          {otpInput(fp.otp, (v) => setFp({ ...fp, otp: v }))}
          <label className="label mt-4">New password</label>
          <input required minLength={6} type="password" value={fp.newPassword} onChange={(e) => setFp({ ...fp, newPassword: e.target.value })} className="input" placeholder="At least 6 characters" />
          <button disabled={busy || fp.otp.length !== 6 || fp.newPassword.length < 6} className="btn-primary mt-5 w-full py-3">{busy ? <Spinner /> : 'Reset password & login'}</button>
          {resend(forgot)}
        </form>
      )}
    </Modal>
  );
}
