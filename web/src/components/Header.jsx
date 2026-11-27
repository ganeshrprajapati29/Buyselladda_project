import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate, useSearchParams } from 'react-router-dom';
import { Bell, ChevronDown, Heart, LayoutList, LogOut, MapPin, MessageCircle, Plus, Search, Settings, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import { Avatar, Logo } from './ui';
import LocationPicker from './LocationPicker';
import CategoryBar from './CategoryBar';

export default function Header() {
  const { user, logout, setLoginOpen, unreadChats, unreadNotifs, requireAuth } = useAuth();
  const { location } = useApp();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [q, setQ] = useState(params.get('q') || '');
  const [locOpen, setLocOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => { setQ(params.get('q') || ''); }, [params]);

  useEffect(() => {
    const close = (e) => menuRef.current && !menuRef.current.contains(e.target) && setMenu(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const submit = (e) => {
    e.preventDefault();
    const sp = new URLSearchParams();
    if (q.trim()) sp.set('q', q.trim());
    if (location?.city) sp.set('city', location.city);
    navigate(`/ads?${sp}`);
  };

  const badge = (n) => n > 0 && (
    <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent-500 px-1 text-[10px] font-bold text-white">
      {n > 99 ? '99+' : n}
    </span>
  );

  return (
    <header className="sticky top-0 z-40 bg-white shadow-sm">
      <div className="container-x flex flex-wrap items-center gap-3 py-2.5 md:flex-nowrap">
        <Link to="/" className="shrink-0" aria-label="Buyselladda home"><Logo /></Link>

        <button onClick={() => setLocOpen(true)} className="hidden h-11 w-56 shrink-0 items-center gap-2 rounded-lg border-2 border-slate-300 px-3 text-left text-sm hover:border-brand-500 lg:flex">
          <MapPin className="h-4 w-4 text-slate-500" />
          <span className="flex-1 truncate">{location ? `${location.city}${location.state ? ', ' + location.state : ''}` : 'All India'}</span>
          <ChevronDown className="h-4 w-4 text-slate-500" />
        </button>

        <form onSubmit={submit} className="order-last flex h-11 w-full basis-full overflow-hidden rounded-lg border-2 border-brand-900 md:order-none md:basis-0 md:flex-1">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder='Find Cars, Mobile Phones and more...' className="min-w-0 flex-1 px-3 text-sm outline-none" />
          <button className="flex w-12 items-center justify-center bg-brand-900 text-white hover:bg-brand-700" aria-label="Search">
            <Search className="h-5 w-5" />
          </button>
        </form>

        <div className="ml-auto flex items-center gap-1 md:ml-0">
          <button onClick={() => setLocOpen(true)} className="rounded-full p-2 hover:bg-slate-100 lg:hidden" aria-label="Location">
            <MapPin className="h-5 w-5" />
          </button>
          {user ? (
            <>
              <NavLink to="/chat" className="relative rounded-full p-2 hover:bg-slate-100" aria-label="Chats">
                <MessageCircle className="h-6 w-6" />{badge(unreadChats)}
              </NavLink>
              <NavLink to="/notifications" className="relative rounded-full p-2 hover:bg-slate-100" aria-label="Notifications">
                <Bell className="h-6 w-6" />{badge(unreadNotifs)}
              </NavLink>
              <div className="relative" ref={menuRef}>
                <button onClick={() => setMenu((m) => !m)} className="flex items-center gap-1 rounded-full p-1 hover:bg-slate-100">
                  <Avatar user={user} size="h-8 w-8" className="text-xs" />
                  <ChevronDown className={`h-4 w-4 transition ${menu ? 'rotate-180' : ''}`} />
                </button>
                {menu && (
                  <div className="absolute right-0 mt-2 w-64 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl" onClick={() => setMenu(false)}>
                    <div className="flex items-center gap-3 border-b border-slate-100 p-4">
                      <Avatar user={user} size="h-12 w-12" />
                      <div className="min-w-0">
                        <div className="truncate font-bold">{user.name}</div>
                        <Link to={`/profile/${user._id}`} className="text-sm font-semibold text-brand-500 underline">View profile</Link>
                      </div>
                    </div>
                    {[
                      ['/my-ads', LayoutList, 'My ads'],
                      ['/favorites', Heart, 'Favourites'],
                      ['/chat', MessageCircle, 'Chats'],
                      ['/settings', Settings, 'Settings'],
                    ].map(([to, I, label]) => (
                      <Link key={to} to={to} className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-slate-50"><I className="h-5 w-5 text-slate-500" />{label}</Link>
                    ))}
                    <button onClick={() => { logout(); navigate('/'); }} className="flex w-full items-center gap-3 border-t border-slate-100 px-4 py-3 text-sm text-red-600 hover:bg-red-50">
                      <LogOut className="h-5 w-5" />Logout
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <button onClick={() => setLoginOpen(true)} className="flex items-center gap-1 px-2 py-2 text-sm font-bold text-brand-900 underline underline-offset-4 hover:no-underline">
              <User className="h-5 w-5 sm:hidden" /><span className="hidden sm:inline">Login</span>
            </button>
          )}
          <button
            onClick={() => requireAuth(() => navigate('/post'))}
            className="ml-1 flex h-10 items-center gap-1 rounded-full border-[5px] border-accent-500 bg-white px-4 text-sm font-extrabold text-brand-900 shadow-sm ring-2 ring-brand-900 ring-offset-0 transition hover:scale-[1.03]"
          >
            <Plus className="h-4 w-4" strokeWidth={3} />SELL
          </button>
        </div>
      </div>
      <CategoryBar />
      <LocationPicker open={locOpen} onClose={() => setLocOpen(false)} />
    </header>
  );
}
