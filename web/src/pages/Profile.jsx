import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BadgeCheck, Flag, Share2, UserX } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../lib/api';
import { formatDate, timeAgo } from '../lib/format';
import { useAuth } from '../context/AuthContext';
import AdCard from '../components/AdCard';
import ReportModal from '../components/ReportModal';
import { Avatar, Empty, PageLoader } from '../components/ui';

export default function Profile() {
  const { id } = useParams();
  const { user: me, requireAuth } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [report, setReport] = useState(false);

  useEffect(() => {
    setData(null);
    api.get(`/users/${id}`).then(({ data: d }) => setData(d)).catch((e) => setError(e.message));
  }, [id, me?._id]);

  if (error) return <Empty icon={UserX} title="User not found" text={error} />;
  if (!data) return <PageLoader />;
  const { user, ads } = data;
  const isMe = me?._id === user._id;

  const follow = () => requireAuth(async () => {
    try {
      const { data: d } = await api.post(`/users/${user._id}/follow`);
      setData({ ...data, user: { ...user, isFollowing: d.following, followers: user.followers + (d.following ? 1 : -1) } });
    } catch (e) { toast.error(e.message); }
  });

  const share = async () => {
    try { await navigator.clipboard.writeText(window.location.href); toast.success('Profile link copied'); } catch { /* ignore */ }
  };

  return (
    <div className="container-x py-6">
      <div className="grid gap-6 lg:grid-cols-4">
        <aside className="card h-fit p-6 text-center lg:sticky lg:top-32">
          <Avatar user={user} size="h-28 w-28" className="mx-auto text-3xl" />
          <h1 className="mt-4 flex items-center justify-center gap-1 text-xl font-black">{user.name}{user.isVerified && <BadgeCheck className="h-5 w-5 text-brand-500" />}</h1>
          <p className="text-sm text-slate-500">Member since {formatDate(user.createdAt)}</p>
          <p className="mt-1 text-xs text-slate-500">{user.online ? <span className="font-semibold text-green-600">● Online</span> : `Last seen ${timeAgo(user.lastSeen)}`}</p>
          <div className="mt-4 flex justify-center gap-6 text-sm">
            <div><div className="text-lg font-bold">{user.followers}</div><div className="text-slate-500">Followers</div></div>
            <div><div className="text-lg font-bold">{user.following}</div><div className="text-slate-500">Following</div></div>
          </div>
          {user.about && <p className="mt-4 text-sm text-slate-600">{user.about}</p>}
          {isMe ? (
            <Link to="/settings" className="btn-outline mt-5 w-full">Edit profile</Link>
          ) : (
            <button onClick={follow} className={`mt-5 w-full ${user.isFollowing ? 'btn-outline' : 'btn-primary'}`}>{user.isFollowing ? 'Unfollow' : 'Follow'}</button>
          )}
          <div className="mt-3 flex justify-center gap-4 text-sm">
            <button onClick={share} className="flex items-center gap-1 text-slate-600 hover:text-brand-500"><Share2 className="h-4 w-4" />Share</button>
            {!isMe && <button onClick={() => requireAuth(() => setReport(true))} className="flex items-center gap-1 text-slate-600 hover:text-red-600"><Flag className="h-4 w-4" />Report</button>}
          </div>
        </aside>
        <section className="lg:col-span-3">
          <h2 className="mb-4 text-xl font-bold">{isMe ? 'My published ads' : 'Published ads'} ({ads.length})</h2>
          {ads.length ? (
            <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3">{ads.map((ad) => <AdCard key={ad._id} ad={ad} />)}</div>
          ) : (
            <Empty title="No ads yet" text={isMe ? 'Your live ads will appear here.' : 'This user has no live ads right now.'} />
          )}
        </section>
      </div>
      <ReportModal open={report} onClose={() => setReport(false)} userId={user._id} />
    </div>
  );
}
