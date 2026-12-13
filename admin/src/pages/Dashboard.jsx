import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Clock, Flag, IndianRupee, LifeBuoy, MessageCircle, ShoppingBag, Star, UserPlus, Users } from 'lucide-react';
import api, { dateTime, money } from '../api';
import { Badge, Loader, PageHead, Stat } from '../components/ui';

function BarChart({ data, k, color, format = (v) => v }) {
  const max = Math.max(1, ...data.map((d) => d[k]));
  const total = data.reduce((n, d) => n + d[k], 0);
  return (
    <div>
      <div className="mb-4 text-2xl font-black text-ink">{format(total)}<span className="ml-2 text-xs font-medium text-slate-400">last 30 days</span></div>
      <div className="flex h-44 items-end gap-1">
        {data.map((d) => (
          <div key={d.date} className="group relative flex flex-1 flex-col items-center justify-end">
            <span className="pointer-events-none absolute -top-7 z-10 hidden whitespace-nowrap rounded bg-ink px-1.5 py-0.5 text-[10px] text-white group-hover:block">{d.date.slice(5)}: {format(d[k])}</span>
            <div className={`w-full rounded-t-md ${color} opacity-90 transition group-hover:opacity-100`} style={{ height: `${(d[k] / max) * 100}%`, minHeight: d[k] ? 4 : 2 }} />
          </div>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[10px] text-slate-400"><span>{data[0]?.date.slice(5)}</span><span>{data[data.length - 1]?.date.slice(5)}</span></div>
    </div>
  );
}

export default function Dashboard() {
  const [s, setS] = useState(null);
  useEffect(() => { api.get('/admin/stats').then(({ data }) => setS(data)).catch(() => {}); }, []);
  if (!s) return <Loader />;
  const t = s.totals;
  const maxCat = Math.max(1, ...s.byCategory.map((c) => c.count));
  return (
    <>
      <PageHead title="Dashboard" subtitle={`Welcome back · ${new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}`}>
        <Link to="/ads?status=pending" className="btn-light">Review pending ({t.pending || 0})</Link>
        <Link to="/orders" className="btn-primary">View orders</Link>
      </PageHead>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat icon={IndianRupee} label="Total revenue" value={money(t.revenue)} sub={t.revenueToday ? `+${money(t.revenueToday)} today` : ''} tone="bg-emerald-100 text-emerald-700" />
        <Stat icon={Users} label="Total users" value={t.users.toLocaleString('en-IN')} sub={t.newUsersToday ? `+${t.newUsersToday} today` : ''} tone="bg-blue-100 text-blue-700" />
        <Stat icon={CheckCircle2} label="Live ads" value={(t.active || 0).toLocaleString('en-IN')} tone="bg-green-100 text-green-700" />
        <Stat icon={Clock} label="Pending review" value={t.pending || 0} tone="bg-amber-100 text-amber-700" />
        <Stat icon={ShoppingBag} label="Total ads" value={t.ads.toLocaleString('en-IN')} tone="bg-indigo-100 text-indigo-700" />
        <Stat icon={Star} label="Featured ads" value={t.featured} tone="bg-orange-100 text-orange-700" />
        <Stat icon={Flag} label="Open reports" value={t.openReports} tone="bg-red-100 text-red-700" />
        <Stat icon={LifeBuoy} label="Open tickets" value={t.openTickets} tone="bg-sky-100 text-sky-700" />
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <div className="card p-5 xl:col-span-2"><h3 className="mb-1 font-bold text-ink">Revenue</h3><BarChart data={s.daily} k="revenue" color="bg-emerald-500" format={money} /></div>
        <div className="card p-5">
          <h3 className="mb-4 font-bold text-ink">Top cities</h3>
          <div className="space-y-3">
            {s.topCities.map((c, i) => (
              <div key={c.city} className="flex items-center gap-3">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-50 text-xs font-bold text-brand-900">{i + 1}</span>
                <span className="flex-1 font-medium">{c.city}</span><span className="text-sm font-bold">{c.count}</span>
              </div>
            ))}
          </div>
          <div className="mt-6 grid grid-cols-2 gap-3 text-center">
            <div className="rounded-xl bg-slate-50 p-3"><MessageCircle className="mx-auto h-5 w-5 text-brand-900" /><div className="mt-1 text-lg font-black">{t.conversations}</div><div className="text-xs text-slate-500">Chats</div></div>
            <div className="rounded-xl bg-slate-50 p-3"><UserPlus className="mx-auto h-5 w-5 text-brand-900" /><div className="mt-1 text-lg font-black">{t.paidOrders}</div><div className="text-xs text-slate-500">Paid orders</div></div>
          </div>
        </div>
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <div className="card p-5"><h3 className="mb-1 font-bold text-ink">New ads</h3><BarChart data={s.daily} k="ads" color="bg-brand-900" /></div>
        <div className="card p-5"><h3 className="mb-1 font-bold text-ink">New users</h3><BarChart data={s.daily} k="users" color="bg-accent-500" /></div>
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <div className="card p-5">
          <h3 className="mb-4 font-bold text-ink">Ads by category</h3>
          <div className="space-y-3">
            {s.byCategory.map((c) => (
              <div key={c.name}>
                <div className="mb-1 flex justify-between text-sm"><span>{c.name}</span><span className="font-semibold">{c.count}</span></div>
                <div className="h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-gradient-to-r from-brand-900 to-sky-400" style={{ width: `${(c.count / maxCat) * 100}%` }} /></div>
              </div>
            ))}
          </div>
        </div>
        <div className="card overflow-hidden xl:col-span-2">
          <div className="flex items-center justify-between p-5 pb-3"><h3 className="font-bold text-ink">Latest orders</h3><Link to="/orders" className="text-sm font-semibold text-brand-900">View all</Link></div>
          <table className="w-full text-sm">
            <tbody className="divide-y divide-slate-100">
              {s.latestOrders.map((o) => (
                <tr key={o._id}><td className="td"><div className="font-semibold">{o.packageSnapshot?.name}</div><div className="text-xs text-slate-500">#{o.orderNo} · {o.user?.name}</div></td><td className="td"><Badge s={o.status} /></td><td className="td text-right font-bold">{money(o.total)}</td><td className="td text-right text-xs text-slate-500">{dateTime(o.createdAt)}</td></tr>
              ))}
              {!s.latestOrders.length && <tr><td className="td text-slate-500">No orders yet</td></tr>}
            </tbody>
          </table>
          <div className="flex items-center justify-between border-t border-slate-100 p-5 pb-3"><h3 className="font-bold text-ink">Latest ads</h3><Link to="/ads" className="text-sm font-semibold text-brand-900">View all</Link></div>
          <table className="w-full text-sm">
            <tbody className="divide-y divide-slate-100">
              {s.latestAds.map((a) => (
                <tr key={a._id}><td className="td"><div className="max-w-[320px] truncate font-semibold">{a.title}</div><div className="text-xs text-slate-500">{a.seller?.name} · {a.category?.name}</div></td><td className="td"><Badge s={a.status} /></td><td className="td text-right text-xs text-slate-500">{dateTime(a.createdAt)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
