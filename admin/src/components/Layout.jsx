import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { CreditCard, ExternalLink, Flag, FolderTree, Image, LayoutDashboard, LogOut, Menu, Package, Settings, ShoppingBag, Users, X } from 'lucide-react';

const NAV = [
  ['/', LayoutDashboard, 'Dashboard'],
  ['/ads', ShoppingBag, 'Ads'],
  ['/users', Users, 'Users'],
  ['/categories', FolderTree, 'Categories'],
  ['/reports', Flag, 'Reports'],
  ['/packages', Package, 'Packages'],
  ['/banners', Image, 'Banners'],
  ['/transactions', CreditCard, 'Transactions'],
  ['/settings', Settings, 'Settings'],
];

export default function Layout({ me, onLogout }) {
  const [open, setOpen] = useState(false);
  const side = (
    <aside className="flex h-full w-64 flex-col bg-brand-900 text-slate-200">
      <div className="px-6 py-5 text-xl font-black text-white">buysell<span className="text-accent-500">adda</span><div className="text-xs font-semibold tracking-widest text-slate-400">ADMIN PANEL</div></div>
      <nav className="flex-1 space-y-1 overflow-y-auto px-3">
        {NAV.map(([to, I, label]) => (
          <NavLink key={to} to={to} end={to === '/'} onClick={() => setOpen(false)} className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${isActive ? 'bg-white/15 text-white' : 'hover:bg-white/5'}`}>
            <I className="h-5 w-5" />{label}
          </NavLink>
        ))}
        <a href="/" target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-white/5"><ExternalLink className="h-5 w-5" />View website</a>
      </nav>
      <div className="border-t border-white/10 p-4">
        <div className="truncate text-sm font-semibold text-white">{me.name}</div>
        <div className="truncate text-xs text-slate-400">{me.email}</div>
        <button onClick={onLogout} className="mt-3 flex items-center gap-2 text-sm text-slate-300 hover:text-white"><LogOut className="h-4 w-4" />Logout</button>
      </div>
    </aside>
  );
  return (
    <div className="flex min-h-screen">
      <div className="sticky top-0 hidden h-screen lg:block">{side}</div>
      {open && <div className="fixed inset-0 z-40 flex bg-black/40 lg:hidden" onClick={() => setOpen(false)}><div onClick={(e) => e.stopPropagation()}>{side}</div></div>}
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b bg-white px-4 lg:hidden">
          <button onClick={() => setOpen(!open)} aria-label="Menu">{open ? <X /> : <Menu />}</button>
          <span className="font-black">buysell<span className="text-accent-500">adda</span> admin</span>
        </header>
        <main className="p-4 sm:p-6"><Outlet /></main>
      </div>
    </div>
  );
}
