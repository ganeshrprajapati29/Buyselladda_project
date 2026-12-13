import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Bell, BookmarkCheck, ChevronDown, CreditCard, Crown, Heart, LayoutList, LifeBuoy, LogOut, MapPin, MessageCircle, Plus, Settings, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import { Avatar, Logo } from './ui';
import LocationPicker from './LocationPicker';
import CategoryBar from './CategoryBar';
import SearchBox from './SearchBox';
import { FestivalStrip } from './Festival';

export default function Header() {
  const { user, logout, setLoginOpen, unreadChats, unreadNotifs, requireAuth } = useAuth();
  const { location } = useApp();
  const navigate = useNavigate();
  const [locOpen, setLocOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const close = (e) => menuRef.current && !menuRef.current.contains(e.target) && setMenu(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const badge = (n) => n > 0 && (
    <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-accent-500 px-1 text-[10px] font-bold text-white ring-2 ring-white">
      {n > 99 ? '99+' : n}
    </span>
  );

  const MENU = [
    ['/my-ads', LayoutList, 'My ads'],
    ['/favorites', Heart, 'Favourites'],
    ['/orders', CreditCard, 'Orders & Billing'],
    ['/packages', Crown, 'Buy packages'],
    ['/saved-searches', BookmarkCheck, 'Saved searches'],
    ['/support', LifeBuoy, 'Help & Support'],
    ['/settings', Settings, 'Settings'],
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/95 backdrop-blur">
      <FestivalStrip />
      <div className="container-x flex flex-wrap items-center gap-x-2 gap-y-3 py-3 sm:gap-x-3 md:flex-nowrap">
        <Link to="/" className="shrink-0" aria-label="BuySellAdda home"><span className="hidden sm:block"><Logo /></span><span className="sm:hidden"><Logo size="text-lg" icon="h-6" /></span></Link>

        <button onClick={() => setLocOpen(true)} className="hidden h-12 w-56 shrink-0 items-center gap-2 rounded-xl border-2 border-slate-200 px-3 text-left text-sm transition hover:border-brand-500 lg:flex">
          <MapPin className="h-4 w-4 text-brand-900" />
          <span className="flex-1 truncate font-medium">{location ? `${location.city}${location.state ? ', ' + location.state : ''}` : 'All India'}</span>
          <ChevronDown className="h-4 w-4 text-slate-500" />
        </button>

        <SearchBox className="order-last w-full basis-full md:order-none md:basis-0 md:flex-1" />

        <div className="ml-auto flex items-center gap-0.5 sm:gap-1 md:ml-0">
          <button onClick={() => setLocOpen(true)} className="hidden rounded-full p-2 hover:bg-slate-100 sm:block lg:hidden" aria-label="Location"><MapPin className="h-5 w-5" /></button>
          {user ? (
            <>
              <NavLink to="/chat" className="relative rounded-full p-1.5 hover:bg-slate-100 sm:p-2" aria-label="Chats"><MessageCircle className="h-6 w-6" />{badge(unreadChats)}</NavLink>
              <NavLink to="/notifications" className="relative rounded-full p-1.5 hover:bg-slate-100 sm:p-2" aria-label="Notifications"><Bell className="h-6 w-6" />{badge(unreadNotifs)}</NavLink>
              <div className="relative" ref={menuRef}>
                <button onClick={() => setMenu((m) => !m)} className="flex items-center gap-1 rounded-full p-1 hover:bg-slate-100" aria-label="Account menu">
                  <Avatar user={user} size="h-8 w-8 sm:h-9 sm:w-9" className="text-xs" />
                  <ChevronDown className={`hidden h-4 w-4 transition sm:block ${menu ? 'rotate-180' : ''}`} />
                </button>
                {menu && (
                  <div className="fade-up absolute right-0 mt-2 w-72 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl" onClick={() => setMenu(false)}>
                    <div className="flex items-center gap-3 bg-gradient-to-br from-brand-50 to-white p-4">
                      <Avatar user={user} size="h-12 w-12" />
                      <div className="min-w-0">
                        <div className="truncate font-bold text-ink">{user.name}</div>
                        <Link to={`/profile/${user._id}`} className="text-sm font-semibold text-brand-900 hover:underline">View public profile</Link>
                      </div>
                    </div>
                    <div className="py-1">
                      {MENU.map(([to, I, label]) => (
                        <Link key={to} to={to} className="flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"><I className="h-[18px] w-[18px] text-slate-500" />{label}</Link>
                      ))}
                    </div>
                    <button onClick={() => { logout(); navigate('/'); }} className="flex w-full items-center gap-3 border-t border-slate-100 px-4 py-3 text-sm font-medium text-red-600 hover:bg-red-50">
                      <LogOut className="h-[18px] w-[18px]" />Logout
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <button onClick={() => setLoginOpen(true)} className="flex items-center gap-1 rounded-xl px-3 py-2 text-sm font-bold text-brand-900 hover:bg-brand-50">
              <User className="h-5 w-5" /><span className="hidden sm:inline">Login</span>
            </button>
          )}
          <button
            onClick={() => requireAuth(() => navigate('/post'))}
            className="ml-1 flex h-9 items-center gap-1 rounded-full bg-gradient-to-r from-accent-500 to-amber-400 px-3 text-xs font-extrabold text-white shadow-lg shadow-accent-500/30 transition hover:scale-[1.03] sm:h-11 sm:gap-1.5 sm:px-5 sm:text-sm"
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
