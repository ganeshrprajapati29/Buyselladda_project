import { useEffect, useState } from 'react';
import { ArrowLeft, Mail, Phone } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { Logo, Modal, Spinner } from './ui';

export default function LoginModal() {
  const { loginOpen, setLoginOpen, login } = useAuth();
  const [mode, setMode] = useState('home'); // home | phone | otp | email | register
  const [busy, setBusy] = useState(false);
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [form, setForm] = useState({ name: '', email: '', password: '' });

  useEffect(() => {
    if (loginOpen) { setMode('home'); setOtp(''); }
  }, [loginOpen]);

  const run = async (fn) => {
    setBusy(true);
    try { await fn(); } catch (e) { toast.error(e.message); } finally { setBusy(false); }
  };

  const sendOtp = (e) => {
    e?.preventDefault();
    run(async () => {
      const { data } = await api.post('/auth/otp/send', { phone });
      setMode('otp');
      if (data.devOtp) {
        setOtp(data.devOtp);
        toast.success(`Test mode OTP: ${data.devOtp}`, { duration: 6000 });
      } else toast.success('OTP sent to your number');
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

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const back = (
    <button type="button" onClick={() => setMode(mode === 'otp' ? 'phone' : mode === 'register' ? 'email' : 'home')} className="mb-4 flex items-center gap-1 text-sm font-semibold text-slate-600 hover:text-slate-900">
      <ArrowLeft className="h-4 w-4" />Back
    </button>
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
          <div className="flex overflow-hidden rounded-lg border border-slate-300 focus-within:border-brand-500">
            <span className="flex items-center border-r border-slate-200 bg-slate-50 px-3 text-sm font-semibold">+91</span>
            <input autoFocus inputMode="numeric" maxLength={10} value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))} className="flex-1 px-3 py-3 text-sm outline-none" placeholder="Phone number" />
          </div>
          <button disabled={busy || phone.length !== 10} className="btn-primary mt-5 w-full py-3">{busy ? <Spinner /> : 'Next'}</button>
        </form>
      )}

      {mode === 'otp' && (
        <form onSubmit={verifyOtp}>
          {back}
          <h4 className="mb-1 text-xl font-bold">Enter verification code</h4>
          <p className="mb-4 text-sm text-slate-500">Sent to +91 {phone}</p>
          <input autoFocus inputMode="numeric" maxLength={6} value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))} className="input text-center text-2xl tracking-[0.5em]" placeholder="------" />
          <button disabled={busy || otp.length !== 6} className="btn-primary mt-5 w-full py-3">{busy ? <Spinner /> : 'Verify & Login'}</button>
          <button type="button" disabled={busy} onClick={sendOtp} className="mt-3 w-full text-sm font-semibold text-brand-500 hover:underline">Resend code</button>
        </form>
      )}

      {mode === 'email' && (
        <form onSubmit={emailLogin}>
          {back}
          <h4 className="mb-4 text-xl font-bold">Login with email</h4>
          <label className="label">Email or phone</label>
          <input autoFocus required value={form.email} onChange={set('email')} className="input mb-3" placeholder="you@example.com" />
          <label className="label">Password</label>
          <input required type="password" value={form.password} onChange={set('password')} className="input" placeholder="Password" />
          <button disabled={busy} className="btn-primary mt-5 w-full py-3">{busy ? <Spinner /> : 'Login'}</button>
          <p className="mt-4 text-center text-sm text-slate-600">New to BuySellAdda? <button type="button" onClick={() => setMode('register')} className="font-bold text-brand-500 hover:underline">Create account</button></p>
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
    </Modal>
  );
}
