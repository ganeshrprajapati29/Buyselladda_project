import { useEffect, useRef, useState } from 'react';
import { Camera } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { uploadImages } from '../lib/api';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { Avatar, Spinner } from '../components/ui';

export default function EditProfile() {
  const { user, setUser } = useAuth();
  const { states: STATES } = useApp();
  const [blocked, setBlocked] = useState(null);
  useEffect(() => { api.get('/users/me/blocked').then(({ data }) => setBlocked(data.users)).catch(() => setBlocked([])); }, []);
  const fileRef = useRef(null);
  const [form, setForm] = useState({
    name: user.name, about: user.about || '', email: user.email || '', phone: user.phone || '',
    accountType: user.accountType || 'individual', businessName: user.businessName || '',
    showPhone: user.showPhone !== false, state: user.location?.state || '', city: user.location?.city || '',
  });
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const [busy, setBusy] = useState(false);
  const [pwBusy, setPwBusy] = useState(false);
  const [avatarBusy, setAvatarBusy] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const changeAvatar = async (files) => {
    if (!files?.length) return;
    setAvatarBusy(true);
    try {
      const [url] = await uploadImages([files[0]]);
      const { data } = await api.put('/users/me', { avatar: url });
      setUser(data.user);
      toast.success('Photo updated');
    } catch (e) { toast.error(e.message); } finally { setAvatarBusy(false); }
  };

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.put('/users/me', {
        name: form.name, about: form.about, email: form.email, phone: form.phone, showPhone: form.showPhone, accountType: form.accountType, businessName: form.businessName,
        location: { state: form.state, city: form.city },
      });
      setUser(data.user);
      toast.success('Profile saved');
    } catch (err) { toast.error(err.message); } finally { setBusy(false); }
  };

  const changePw = async (e) => {
    e.preventDefault();
    setPwBusy(true);
    try {
      await api.put('/auth/password', pw);
      setPw({ currentPassword: '', newPassword: '' });
      toast.success('Password updated');
    } catch (err) { toast.error(err.message); } finally { setPwBusy(false); }
  };

  return (
    <div className="container-x max-w-3xl py-6">
      <h1 className="mb-5 text-2xl font-black">Edit profile</h1>
      <form onSubmit={save} className="card space-y-5 p-6">
        <div className="flex items-center gap-4">
          <div className="relative">
            <Avatar user={user} size="h-24 w-24" className="text-2xl" />
            <button type="button" onClick={() => fileRef.current?.click()} className="absolute bottom-0 right-0 rounded-full bg-brand-900 p-2 text-white shadow" aria-label="Change photo">
              {avatarBusy ? <Spinner className="h-4 w-4" /> : <Camera className="h-4 w-4" />}
            </button>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => changeAvatar(e.target.files)} />
          </div>
          <p className="text-sm text-slate-500">A clear photo helps buyers trust you.</p>
        </div>
        <div><label className="label">Name</label><input required value={form.name} onChange={set('name')} className="input" /></div>
        <div><label className="label">About me</label><textarea rows={3} maxLength={300} value={form.about} onChange={set('about')} className="input" placeholder="Tell buyers a little about yourself" /></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label">Phone</label><input inputMode="numeric" maxLength={10} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, '') })} className="input" /></div>
          <div><label className="label">Email</label><input type="email" value={form.email} onChange={set('email')} className="input" /></div>
          <div>
            <label className="label">State</label>
            <select value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value, city: '' })} className="input">
              <option value="">Select state</option>{Object.keys(STATES).map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className="label">City</label>
            <select value={form.city} onChange={set('city')} className="input" disabled={!form.state}>
              <option value="">Select city</option>{(STATES[form.state] || []).map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label">Account type</label>
            <select value={form.accountType} onChange={set('accountType')} className="input"><option value="individual">Individual</option><option value="business">Business / Dealer</option></select>
          </div>
          {form.accountType === 'business' && <div><label className="label">Business name</label><input value={form.businessName} onChange={set('businessName')} maxLength={80} className="input" /></div>}
        </div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.showPhone} onChange={set('showPhone')} className="h-4 w-4 accent-brand-900" />Show my phone number on my ads</label>
        <button disabled={busy} className="btn-primary px-8">{busy ? <Spinner /> : 'Save changes'}</button>
      </form>

      <form onSubmit={changePw} className="card mt-6 space-y-4 p-6">
        <h2 className="text-lg font-bold">Change password</h2>
        <div><label className="label">Current password</label><input type="password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} className="input" placeholder="Leave empty if you log in with OTP" /></div>
        <div><label className="label">New password</label><input required minLength={6} type="password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} className="input" /></div>
        <button disabled={pwBusy} className="btn-outline px-8">{pwBusy ? <Spinner /> : 'Update password'}</button>
      </form>
      <div className="card mt-6 p-6">
        <h2 className="text-lg font-bold">Blocked users</h2>
        {blocked === null ? <Spinner /> : !blocked.length ? <p className="mt-2 text-sm text-slate-500">You haven't blocked anyone.</p> : (
          <div className="mt-3 divide-y divide-slate-100">
            {blocked.map((b) => (
              <div key={b._id} className="flex items-center gap-3 py-2">
                <Avatar user={b} size="h-9 w-9" /><span className="flex-1 font-medium">{b.name}</span>
                <button onClick={async () => { try { await api.post(`/users/${b._id}/block`); setBlocked(blocked.filter((x) => x._id !== b._id)); toast.success('Unblocked'); } catch (e) { toast.error(e.message); } }} className="btn-outline px-3 py-1.5 text-xs">Unblock</button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
