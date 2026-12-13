import { useEffect, useState } from 'react';
import { Send } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { dateTime } from '../api';
import { PageHead } from '../components/ui';

export default function Notifications() {
  const [f, setF] = useState({ title: '', body: '', link: '', audience: 'all', city: '' });
  const [busy, setBusy] = useState(false);
  const [history, setHistory] = useState([]);
  const load = () => api.get('/admin/notifications/history').then(({ data }) => setHistory(data.items)).catch(() => {});
  useEffect(() => { load(); }, []);
  const send = async (e) => {
    e.preventDefault();
    if (!window.confirm('Send this notification now?')) return;
    setBusy(true);
    try { const { data } = await api.post('/admin/notify', f); toast.success(data.message); setF({ ...f, title: '', body: '', link: '' }); load(); } catch (err) { toast.error(err.message); } finally { setBusy(false); }
  };
  return (
    <>
      <PageHead title="Notifications & email" subtitle="In-app + push notifications to phones and browsers, and email campaigns" />
      <div className="grid gap-6 xl:grid-cols-2">
        <form onSubmit={send} className="card space-y-4 p-6">
          <div><label className="label">Audience</label>
            <select value={f.audience} onChange={(e) => setF({ ...f, audience: e.target.value })} className="input"><option value="all">All users</option><option value="business">Business accounts</option><option value="city">Users in a city</option></select>
          </div>
          {f.audience === 'city' && <div><label className="label">City</label><input required value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} className="input" /></div>}
          <div><label className="label">Title</label><input required maxLength={80} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} className="input" placeholder="e.g. Diwali offer: Featured ads 50% off" /></div>
          <div><label className="label">Message</label><textarea rows={3} maxLength={300} value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} className="input" /></div>
          <div><label className="label">Link (optional)</label><input value={f.link} onChange={(e) => setF({ ...f, link: e.target.value })} className="input" placeholder="/packages" /></div>
          <button disabled={busy} className="btn-primary"><Send className="h-4 w-4" />{busy ? 'Sending…' : 'Send notification'}</button>
        </form>
        <EmailCampaign />
        <div className="card p-6 xl:col-span-2">
          <h3 className="mb-3 font-bold text-ink">Recently sent</h3>
          <div className="divide-y divide-slate-100">
            {history.map((h) => <div key={h._id} className="py-3 text-sm"><div className="font-semibold">{h.details}</div><div className="text-xs text-slate-500">by {h.admin?.name} · {dateTime(h.createdAt)}</div></div>)}
            {!history.length && <p className="text-sm text-slate-500">Nothing sent yet</p>}
          </div>
        </div>
      </div>
    </>
  );
}

function EmailCampaign() {
  const [f, setF] = useState({ subject: '', html: '', audience: 'all', city: '', ctaLink: '', ctaLabel: '' });
  const [busy, setBusy] = useState(false);
  const send = async (e) => {
    e.preventDefault();
    if (!window.confirm('Send this email to all selected users?')) return;
    setBusy(true);
    try { const { data } = await api.post('/admin/email/campaign', f); toast.success(data.message); setF({ ...f, subject: '', html: '' }); } catch (err) { toast.error(err.message); } finally { setBusy(false); }
  };
  return (
    <form onSubmit={send} className="card space-y-4 p-6">
      <h3 className="font-bold text-ink">Email campaign</h3>
      <p className="-mt-2 text-xs text-slate-500">Sent from the account set for "Campaigns" in Integrations → Email accounts.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <select value={f.audience} onChange={(e) => setF({ ...f, audience: e.target.value })} className="input"><option value="all">All users with email</option><option value="business">Business accounts</option><option value="city">Users in a city</option></select>
        {f.audience === 'city' && <input required value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} className="input" placeholder="City" />}
      </div>
      <input required value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} className="input" placeholder="Subject" />
      <textarea required rows={5} value={f.html} onChange={(e) => setF({ ...f, html: e.target.value })} className="input" placeholder="Message (each line becomes a paragraph)" />
      <div className="grid gap-3 sm:grid-cols-2">
        <input value={f.ctaLink} onChange={(e) => setF({ ...f, ctaLink: e.target.value })} className="input" placeholder="Button link e.g. /packages" />
        <input value={f.ctaLabel} onChange={(e) => setF({ ...f, ctaLabel: e.target.value })} className="input" placeholder="Button text" />
      </div>
      <button disabled={busy} className="btn-primary">{busy ? 'Sending…' : 'Send email campaign'}</button>
    </form>
  );
}
