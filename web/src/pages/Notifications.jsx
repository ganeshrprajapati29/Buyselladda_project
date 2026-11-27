import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell } from 'lucide-react';
import api from '../lib/api';
import { timeAgo } from '../lib/format';
import { useAuth } from '../context/AuthContext';
import { Empty, PageLoader } from '../components/ui';

export default function Notifications() {
  const { setUnreadNotifs } = useAuth();
  const [items, setItems] = useState(null);
  useEffect(() => {
    api.get('/notifications').then(({ data }) => {
      setItems(data.notifications);
      if (data.unread) api.patch('/notifications/read-all').then(() => setUnreadNotifs(0)).catch(() => {});
    }).catch(() => setItems([]));
  }, [setUnreadNotifs]);

  if (!items) return <PageLoader />;
  return (
    <div className="container-x max-w-3xl py-6">
      <h1 className="mb-5 text-2xl font-black">Notifications</h1>
      {items.length ? (
        <div className="card divide-y divide-slate-100">
          {items.map((n) => {
            const body = (
              <div className={`flex gap-3 p-4 ${n.isRead ? '' : 'bg-brand-50/60'}`}>
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-900"><Bell className="h-5 w-5" /></div>
                <div className="min-w-0 flex-1">
                  <div className="font-semibold">{n.title}</div>
                  {n.body && <div className="truncate text-sm text-slate-600">{n.body}</div>}
                  <div className="mt-1 text-xs text-slate-400">{timeAgo(n.createdAt)}</div>
                </div>
              </div>
            );
            return n.link ? <Link key={n._id} to={n.link} className="block hover:bg-slate-50">{body}</Link> : <div key={n._id}>{body}</div>;
          })}
        </div>
      ) : (
        <Empty icon={Bell} title="No notifications yet" text="Updates about your ads and chats will appear here." />
      )}
    </div>
  );
}
