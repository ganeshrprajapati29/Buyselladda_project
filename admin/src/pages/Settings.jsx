import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../api';
import { Loader, PageHead } from '../components/ui';

export default function Settings() {
  const [s, setS] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState({ title: '', body: '', link: '' });
  const [sending, setSending] = useState(false);

  useEffect(() => { api.get('/admin/settings').then(({ data }) => setS(data.settings)).catch((e) => toast.error(e.message)); }, []);
  if (!s) return <Loader />;
  const set = (k) => (e) => setS({ ...s, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.put('/admin/settings', { ...s, adExpiryDays: Number(s.adExpiryDays), maxImagesPerAd: Number(s.maxImagesPerAd) });
      setS(data.settings);
      toast.success('Settings saved');
    } catch (err) { toast.error(err.message); } finally { setBusy(false); }
  };

  const broadcast = async (e) => {
    e.preventDefault();
    if (!window.confirm('Send this notification to all users?')) return;
    setSending(true);
    try { const { data } = await api.post('/admin/notify', msg); toast.success(data.message); setMsg({ title: '', body: '', link: '' }); } catch (err) { toast.error(err.message); } finally { setSending(false); }
  };

  return (
    <>
      <PageHead title="Settings" />
      <div className="grid gap-6 xl:grid-cols-2">
        <form onSubmit={save} className="card space-y-4 p-6">
          <h3 className="font-bold">Website settings</h3>
          <div><label className="label">Site name</label><input value={s.siteName} onChange={set('siteName')} className="input" /></div>
          <label className="flex items-start gap-3 rounded-lg bg-slate-50 p-3 text-sm">
            <input type="checkbox" checked={s.autoApproveAds} onChange={set('autoApproveAds')} className="mt-0.5" />
            <span><b>Auto-approve new ads</b><br /><span className="text-slate-500">If off, every new or edited ad waits in "Pending" until an admin approves it.</span></span>
          </label>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">Ad expiry (days)</label><input type="number" min={1} value={s.adExpiryDays} onChange={set('adExpiryDays')} className="input" /></div>
            <div><label className="label">Max photos per ad</label><input type="number" min={1} max={12} value={s.maxImagesPerAd} onChange={set('maxImagesPerAd')} className="input" /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">Support email</label><input value={s.supportEmail} onChange={set('supportEmail')} className="input" /></div>
            <div><label className="label">Support phone</label><input value={s.supportPhone} onChange={set('supportPhone')} className="input" /></div>
          </div>
          <button disabled={busy} className="btn-primary">{busy ? 'Saving…' : 'Save settings'}</button>
        </form>

        <form onSubmit={broadcast} className="card h-fit space-y-4 p-6">
          <h3 className="font-bold">Send notification to all users</h3>
          <div><label className="label">Title</label><input required value={msg.title} onChange={(e) => setMsg({ ...msg, title: e.target.value })} className="input" /></div>
          <div><label className="label">Message</label><textarea rows={3} value={msg.body} onChange={(e) => setMsg({ ...msg, body: e.target.value })} className="input" /></div>
          <div><label className="label">Link (optional)</label><input value={msg.link} onChange={(e) => setMsg({ ...msg, link: e.target.value })} className="input" placeholder="/category/cars" /></div>
          <button disabled={sending} className="btn-primary">{sending ? 'Sending…' : 'Send to everyone'}</button>
        </form>
      </div>
    </>
  );
}
