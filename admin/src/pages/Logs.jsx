import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api, { dateTime } from '../api';
import { Empty, Loader, PageHead, Pager, SearchInput } from '../components/ui';

export default function Logs() {
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const load = useCallback(() => { api.get('/admin/logs', { params: { q, page } }).then(({ data: d }) => setData(d)).catch((e) => toast.error(e.message)); }, [q, page]);
  useEffect(() => { load(); }, [load]);
  return (
    <>
      <PageHead title="Activity logs" subtitle="Every change made by admins">
        <SearchInput value={q} onChange={setQ} onSubmit={() => { setPage(1); load(); }} placeholder="Action e.g. ads, users.update" />
      </PageHead>
      <div className="card overflow-x-auto">
        {!data ? <Loader /> : !data.items.length ? <Empty text="No activity yet" /> : (
          <table className="w-full min-w-[800px]">
            <thead><tr><th className="th">When</th><th className="th">Admin</th><th className="th">Action</th><th className="th">Details</th><th className="th">IP</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {data.items.map((l) => (
                <tr key={l._id}><td className="td whitespace-nowrap text-xs text-slate-500">{dateTime(l.createdAt)}</td><td className="td">{l.admin?.name || '-'}</td><td className="td"><code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">{l.action}</code></td><td className="td max-w-md truncate text-xs text-slate-600">{l.details || l.target}</td><td className="td text-xs text-slate-400">{l.ip}</td></tr>
              ))}
            </tbody>
          </table>
        )}
        {data && <Pager page={data.page} pages={data.pages} total={data.total} onPage={setPage} />}
      </div>
    </>
  );
}
