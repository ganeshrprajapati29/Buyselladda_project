import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  Activity, Bell, Palette, Plug, MessageSquare, Mail, Map as MapIcon, ChevronsLeft, ChevronsRight, CreditCard, ExternalLink, FileText, Flag, FolderTree, HelpCircle, Image, LayoutDashboard,
  LifeBuoy, LogOut, MapPin, Menu, Package, Settings, ShieldCheck, ShoppingBag, Star, UserCheck, Users, X, Clock, AlertTriangle, Building2, Ban, Wallet,
} from 'lucide-react';
import api from '../api';

// [path, icon, label, permission, badgeKey]
const NAV = [
  ['Overview', [['/', LayoutDashboard, 'Dashboard', 'dashboard']]],
  ['Marketplace', [
    ['/ads', ShoppingBag, 'All ads', 'ads'],
    ['/ads?status=pending', Clock, 'Pending review', 'ads', 'pendingAds'],
    ['/ads?reported=true', AlertTriangle, 'Reported ads', 'ads'],
    ['/ads?featured=true', Star, 'Featured ads', 'ads'],
    ['/categories', FolderTree, 'Categories & fields', 'categories'],
    ['/locations', MapPin, 'Locations', 'locations'],
  ]],
  ['Customers', [
    ['/users', Users, 'All users', 'users'],
    ['/users?accountType=business', Building2, 'Business accounts', 'users'],
    ['/users?status=banned', Ban, 'Banned users', 'users'],
  ]],
  ['Monetization', [
    ['/packages', Package, 'Packages & plans', 'packages'],
    ['/orders', CreditCard, 'Orders & payments', 'orders', 'newOrders'],
    ['/settings?tab=payments', Wallet, 'Payment gateway', 'payments'],
  ]],
  ['Engagement', [
    ['/reports', Flag, 'Reports', 'reports', 'openReports'],
    ['/tickets', LifeBuoy, 'Support tickets', 'tickets', 'openTickets'],
    ['/notifications', Bell, 'Notifications & email', 'notifications'],
    ['/banners', Image, 'Banners & ads', 'banners'],
    ['/appearance', Palette, 'Logo, splash & festival', 'banners'],
  ]],
  ['Integrations', [
    ['/integrations?tab=sms', MessageSquare, 'OTP / SMS', 'settings'],
    ['/integrations?tab=firebase', Plug, 'Push (Firebase)', 'settings'],
    ['/integrations?tab=maps', MapIcon, 'Google Maps', 'settings'],
    ['/integrations?tab=email', Mail, 'Email accounts', 'settings'],
  ]],
  ['Content', [
    ['/pages', FileText, 'CMS pages', 'pages'],
    ['/faqs', HelpCircle, 'FAQs', 'faqs'],
  ]],
  ['System', [
    ['/admins', ShieldCheck, 'Admins & roles', 'admins'],
    ['/logs', Activity, 'Activity logs', 'logs'],
    ['/settings', Settings, 'Settings', 'settings'],
  ]],
];

export default function Layout({ me, perms, roleName, onLogout }) {
  const [open, setOpen] = useState(false);
  const [mini, setMini] = useState(() => { try { return localStorage.getItem('bsa_admin_mini') === '1'; } catch { return false; } });
  const [counts, setCounts] = useState({});
  const loc = useLocation();
  const current = loc.pathname + loc.search;

  useEffect(() => {
    const load = () => api.get('/admin/counts').then(({ data }) => setCounts(data)).catch(() => {});
    load();
    const t = setInterval(load, 60000);
    return () => clearInterval(t);
  }, [loc.pathname]);

  const toggleMini = () => setMini((m) => { try { localStorage.setItem('bsa_admin_mini', m ? '0' : '1'); } catch { /* ignore */ } return !m; });
  const isActive = (to) => (to.includes('?') ? current === to : loc.pathname === to && (!loc.search || !NAV.some(([, items]) => items.some(([p]) => p === current))));

  const side = (compact) => (
    <aside className={`flex h-full ${compact ? 'w-[76px]' : 'w-64'} flex-col bg-ink text-slate-300 transition-all`}>
      <div className={`flex items-center gap-2 ${compact ? 'justify-center px-2' : 'px-5'} py-5`}>
        <img src={`${import.meta.env.BASE_URL}logo-icon.png`} alt="" className="h-10 w-auto rounded-xl bg-white p-1" />
        {!compact && <div><div className="text-lg font-black leading-tight text-white">Buy<span className="text-accent-400">Sell</span><span className="text-green-300">Adda</span></div><div className="text-[10px] font-semibold tracking-[0.2em] text-slate-400">ADMIN PANEL</div></div>}
      </div>
      <nav className="scrollbar-thin flex-1 space-y-4 overflow-y-auto px-3 pb-4">
        {NAV.map(([group, items]) => {
          const visible = items.filter(([, , , perm]) => perms.includes(perm));
          if (!visible.length) return null;
          return (
            <div key={group}>
              {!compact && <div className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">{group}</div>}
              <div className="space-y-0.5">
                {visible.map(([to, I, label, , badgeKey]) => {
                  const active = isActive(to);
                  const n = badgeKey ? counts[badgeKey] : 0;
                  return (
                    <NavLink key={to} to={to} onClick={() => setOpen(false)} title={compact ? label : undefined}
                      className={`relative flex items-center gap-3 rounded-xl ${compact ? 'justify-center px-2' : 'px-3'} py-2.5 text-sm font-medium transition ${active ? 'bg-brand-900 text-white shadow-lg shadow-brand-900/30' : 'hover:bg-white/5 hover:text-white'}`}>
                      <I className="h-[18px] w-[18px] shrink-0" />
                      {!compact && <span className="flex-1 truncate">{label}</span>}
                      {n > 0 && <span className={`${compact ? 'absolute right-1 top-1' : ''} min-w-5 rounded-full bg-accent-500 px-1.5 text-center text-[10px] font-bold leading-5 text-white`}>{n > 99 ? '99+' : n}</span>}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          );
        })}
        <a href="/" target="_blank" rel="noreferrer" className={`flex items-center gap-3 rounded-xl ${compact ? 'justify-center px-2' : 'px-3'} py-2.5 text-sm font-medium hover:bg-white/5 hover:text-white`}><ExternalLink className="h-[18px] w-[18px]" />{!compact && 'View website'}</a>
      </nav>
      <div className="border-t border-white/10 p-3">
        {!compact && <div className="mb-2 flex items-center gap-2 px-2"><UserCheck className="h-4 w-4 text-green-300" /><div className="min-w-0"><div className="truncate text-sm font-semibold text-white">{me.name}</div><div className="truncate text-[11px] text-slate-400">{roleName}</div></div></div>}
        <div className={`flex ${compact ? 'flex-col' : ''} gap-1`}>
          <button onClick={onLogout} title="Logout" className="flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm text-slate-300 hover:bg-white/5 hover:text-white"><LogOut className="h-4 w-4" />{!compact && 'Logout'}</button>
          <button onClick={toggleMini} title={compact ? 'Expand' : 'Collapse'} className="hidden items-center justify-center rounded-xl px-3 py-2 text-slate-400 hover:bg-white/5 hover:text-white lg:flex">{compact ? <ChevronsRight className="h-4 w-4" /> : <ChevronsLeft className="h-4 w-4" />}</button>
        </div>
      </div>
    </aside>
  );

  return (
    <div className="flex min-h-screen">
      <div className="sticky top-0 hidden h-screen lg:block">{side(mini)}</div>
      {open && <div className="fixed inset-0 z-40 flex bg-black/40 lg:hidden" onClick={() => setOpen(false)}><div onClick={(e) => e.stopPropagation()}>{side(false)}</div></div>}
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur lg:hidden">
          <button onClick={() => setOpen(!open)} aria-label="Menu">{open ? <X /> : <Menu />}</button>
          <span className="flex items-center gap-1.5 font-black"><img src={`${import.meta.env.BASE_URL}logo-icon.png`} alt="" className="h-7" />Admin</span>
        </header>
        <main className="mx-auto max-w-[1500px] p-4 sm:p-6 lg:p-8"><Outlet /></main>
      </div>
    </div>
  );
}


