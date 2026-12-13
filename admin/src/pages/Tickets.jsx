import { useCallback, useEffect, useState } from 'react';
import { Send } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { dateTime } from '../api';
import { Badge, Drawer, Empty, Loader, PageHead, Pager, SearchInput, Tabs } from '../components/ui';

const REPLIES = ['Thanks for reaching out. We are looking into this and will update you shortly.', 'Your issue has been resolved. Please check and let us know if anything else is needed.', 'Could you please share your order number / ad link so we can check?'];

export default function Tickets() {
  const [status, setStatus] = useState('open');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [view, setView] = useState(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => {
    api.get('/admin/tickets', { params: { status, q, page } }).then(({ data: d }) => setData(d)).catch((e) => toast.error(e.message));
  }, [status, q, page]);
  useEffect(() => { load(); }, [load]);

  const open = async (t) => { setMsg(''); try { const { data: d } = await api.get(`/admin/tickets/${t._id}`); setView(d.ticket); } catch (e) { toast.error(e.message); } };
  const reply = async (newStatus) => {
    setBusy(true);
    try {
      const { data: d } = await api.post(`/admin/tickets/${view._id}/reply`, { message: msg, status: newStatus });
      setView({ ...d.ticket, user: view.user });
      setMsg('');
      toast.success('Updated');
      load();
    } catch (e) { toast.error(e.message); } finally { setBusy(false); }
  };

  return (
    <>
      <PageHead title="Support tickets" subtitle="Reply to customers and track resolution" />
      <Tabs tabs={[['open', 'Open'], ['pending', 'Awaiting user'], ['resolved', 'Resolved'], ['closed', 'Closed'], ['', 'All']]} value={status} onChange={(v) => { setStatus(v); setPage(1); }} />
      <div className="card mb-4 p-3"><SearchInput value={q} onChange={setQ} onSubmit={load} placeholder="Subject or ticket no." /></div>
      <div className="card overflow-x-auto">
        {!data ? <Loader /> : !data.tickets.length ? <Empty text="No tickets" /> : (
          <table className="w-full min-w-[800px]">
            <thead><tr><th className="th">Ticket</th><th className="th">Customer</th><th className="th">Topic</th><th className="th">Status</th><th className="th">Last activity</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {data.tickets.map((t) => (
                <tr key={t._id} onClick={() => open(t)} className="cursor-pointer hover:bg-slate-50">
                  <td className="td"><div className="font-semibold">{t.subject}</div><div className="text-xs text-slate-500">#{t.ticketNo} · {t.messages?.length || 0} messages</div></td>
                  <td className="td"><div>{t.user?.name}</div><div className="text-xs text-slate-500">{t.user?.phone || t.user?.email}</div></td>
                  <td className="td capitalize">{t.category}</td>
                  <td className="td"><Badge s={t.status} /></td>
                  <td className="td text-xs text-slate-500">{dateTime(t.lastReplyAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {data && <Pager page={data.page} pages={data.pages} total={data.total} onPage={setPage} />}
      </div>
      <Drawer open={!!view} onClose={() => setView(null)} title={view ? `#${view.ticketNo} · ${view.subject}` : ''}>
        {view && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-sm"><Badge s={view.status} /><span className="text-slate-500">{view.user?.name} · {view.user?.phone || view.user?.email} · {view.category}</span></div>
            <div className="space-y-3">
              {view.messages.map((m, i) => (
                <div key={i} className={`flex ${m.from === 'admin' ? 'justify-end' : ''}`}>
                  <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${m.from === 'admin' ? 'rounded-br-sm bg-brand-900 text-white' : 'rounded-bl-sm bg-slate-100'}`}>
                    <div className="whitespace-pre-wrap">{m.text}</div><div className={`mt-1 text-[10px] ${m.from === 'admin' ? 'text-blue-100' : 'text-slate-400'}`}>{dateTime(m.at)}</div>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5">{REPLIES.map((r) => <button key={r} onClick={() => setMsg(r)} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs hover:bg-slate-200">{r.slice(0, 38)}…</button>)}</div>
            <textarea rows={4} value={msg} onChange={(e) => setMsg(e.target.value)} className="input" placeholder="Write a reply to the customer" />
            <div className="flex flex-wrap gap-2">
              <button disabled={busy || !msg.trim()} onClick={() => reply('pending')} className="btn-primary"><Send className="h-4 w-4" />Send reply</button>
              <button disabled={busy} onClick={() => reply('resolved')} className="btn-success">{msg.trim() ? 'Reply & resolve' : 'Mark resolved'}</button>
              <button disabled={busy} onClick={() => reply('closed')} className="btn-light">Close ticket</button>
            </div>
          </div>
        )}
      </Drawer>
    </>
  );
}
