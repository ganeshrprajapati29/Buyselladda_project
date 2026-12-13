import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { LifeBuoy, Plus, Send } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../lib/api';
import { formatDate, timeAgo } from '../lib/format';
import { Empty, PageLoader, Spinner } from '../components/ui';

const TONE = { open: 'bg-blue-100 text-blue-700', pending: 'bg-amber-100 text-amber-700', resolved: 'bg-green-100 text-green-700', closed: 'bg-slate-100 text-slate-500' };
const STATUS = { open: 'Open', pending: 'Replied', resolved: 'Resolved', closed: 'Closed' };

export function SupportList() {
  const [items, setItems] = useState(null);
  useEffect(() => { api.get('/tickets').then(({ data }) => setItems(data.tickets)).catch(() => setItems([])); }, []);
  if (!items) return <PageLoader />;
  return (
    <div className="container-x max-w-4xl py-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-2xl font-black text-ink">Help & Support</h1><p className="text-sm text-slate-500">Our team usually replies within 24 hours</p></div>
        <div className="flex gap-2"><Link to="/help" className="btn-outline">FAQs</Link><Link to="/support/new" className="btn-primary"><Plus className="h-4 w-4" />New ticket</Link></div>
      </div>
      {!items.length ? <Empty icon={LifeBuoy} title="No tickets yet" text="Facing a problem with your account, ads or payments? Raise a ticket." action={<Link to="/support/new" className="btn-primary">Raise a ticket</Link>} /> : (
        <div className="card mt-5 divide-y divide-slate-100">
          {items.map((t) => (
            <Link key={t._id} to={`/support/${t._id}`} className="flex items-center gap-3 p-4 hover:bg-slate-50">
              <div className="min-w-0 flex-1"><div className="truncate font-bold text-ink">{t.subject}</div><div className="text-xs text-slate-500">#{t.ticketNo} · {t.category} · updated {timeAgo(t.updatedAt)}</div></div>
              <span className={`badge ${TONE[t.status]}`}>{STATUS[t.status]}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function SupportNew() {
  const navigate = useNavigate();
  const [f, setF] = useState({ subject: '', category: 'ads', message: '' });
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try { const { data } = await api.post('/tickets', f); toast.success('Ticket created'); navigate(`/support/${data.ticket._id}`); } catch (err) { toast.error(err.message); } finally { setBusy(false); }
  };
  return (
    <div className="container-x max-w-2xl py-6">
      <h1 className="text-2xl font-black text-ink">Raise a support ticket</h1>
      <form onSubmit={submit} className="card mt-5 space-y-4 p-6">
        <div><label className="label">Topic</label>
          <select value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} className="input">
            {[['ads', 'My ads'], ['payments', 'Payments & packages'], ['account', 'Account & login'], ['safety', 'Safety / fraud'], ['other', 'Something else']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
        <div><label className="label">Subject</label><input required minLength={4} maxLength={150} value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} className="input" placeholder="Short summary of the issue" /></div>
        <div><label className="label">Describe the issue</label><textarea required minLength={10} rows={6} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} className="input" placeholder="Include order number or ad title if relevant" /></div>
        <button disabled={busy} className="btn-primary px-8">{busy ? <Spinner /> : 'Submit ticket'}</button>
      </form>
    </div>
  );
}

export function SupportTicket() {
  const { id } = useParams();
  const [t, setT] = useState(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { api.get(`/tickets/${id}`).then(({ data }) => setT(data.ticket)).catch(() => setT(false)); }, [id]);
  if (t === null) return <PageLoader />;
  if (!t) return <Empty title="Ticket not found" />;
  const reply = async (e) => {
    e.preventDefault();
    if (!msg.trim()) return;
    setBusy(true);
    try { const { data } = await api.post(`/tickets/${id}/reply`, { message: msg }); setT(data.ticket); setMsg(''); } catch (err) { toast.error(err.message); } finally { setBusy(false); }
  };
  return (
    <div className="container-x max-w-3xl py-6">
      <Link to="/support" className="text-sm font-semibold text-brand-900 hover:underline">← All tickets</Link>
      <div className="mt-3 flex flex-wrap items-start justify-between gap-2">
        <div><h1 className="text-xl font-black text-ink">{t.subject}</h1><div className="text-xs text-slate-500">#{t.ticketNo} · opened {formatDate(t.createdAt)}</div></div>
        <span className={`badge ${TONE[t.status]}`}>{STATUS[t.status]}</span>
      </div>
      <div className="mt-5 space-y-3">
        {t.messages.map((m, i) => (
          <div key={i} className={`flex ${m.from === 'user' ? 'justify-end' : ''}`}>
            <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${m.from === 'user' ? 'rounded-br-sm bg-brand-900 text-white' : 'rounded-bl-sm border border-slate-200 bg-white'}`}>
              {m.from === 'admin' && <div className="mb-1 text-xs font-bold text-brand-900">BuySellAdda Support</div>}
              <div className="whitespace-pre-wrap">{m.text}</div>
              <div className={`mt-1 text-[10px] ${m.from === 'user' ? 'text-blue-100' : 'text-slate-400'}`}>{timeAgo(m.at)}</div>
            </div>
          </div>
        ))}
      </div>
      {t.status !== 'closed' && (
        <form onSubmit={reply} className="card mt-5 flex gap-2 p-3">
          <input value={msg} onChange={(e) => setMsg(e.target.value)} className="input flex-1" placeholder="Write a reply..." />
          <button disabled={busy} className="btn-primary">{busy ? <Spinner /> : <Send className="h-4 w-4" />}</button>
        </form>
      )}
    </div>
  );
}
