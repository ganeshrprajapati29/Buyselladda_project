import { useEffect } from 'react';
import { Bike, BookOpen, Briefcase, Car, Dog, House, LayoutGrid, Loader2, Shirt, Smartphone, Sofa, Truck, Tv, Wrench, X } from 'lucide-react';
import { imgFallback, imgUrl } from '../lib/format';
import { useApp } from '../context/AppContext';

export const Spinner = ({ className = 'h-5 w-5' }) => <Loader2 className={`animate-spin ${className}`} />;

export const PageLoader = () => (
  <div className="flex min-h-[50vh] items-center justify-center text-brand-900">
    <Spinner className="h-8 w-8" />
  </div>
);

export function Empty({ icon: Icon, title, text, action }) {
  return (
    <div className="flex flex-col items-center justify-center px-4 py-16 text-center">
      {Icon && (
        <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-brand-50 text-brand-900">
          <Icon className="h-9 w-9" />
        </div>
      )}
      <h3 className="text-lg font-bold text-slate-900">{title}</h3>
      {text && <p className="mt-1 max-w-sm text-sm text-slate-500">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Modal({ open, onClose, title, children, size = 'max-w-md' }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4" onMouseDown={onClose}>
      <div className={`max-h-[92vh] w-full ${size} overflow-y-auto rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl`} onMouseDown={(e) => e.stopPropagation()}>
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-5 py-4">
          <h3 className="text-lg font-bold text-slate-900">{title}</h3>
          <button onClick={onClose} className="rounded-full p-1.5 hover:bg-slate-100" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export function Avatar({ user, size = 'h-10 w-10', className = '' }) {
  if (user?.avatar) return <img onError={imgFallback} src={imgUrl(user.avatar)} alt={user.name} className={`${size} shrink-0 rounded-full object-cover ${className}`} />;
  const initials = (user?.name || '?').split(' ').map((s) => s[0]).slice(0, 2).join('').toUpperCase();
  return (
    <div className={`${size} flex shrink-0 items-center justify-center rounded-full bg-brand-900 font-bold text-white ${className}`}>
      {initials}
    </div>
  );
}

const ICONS = { car: Car, home: House, smartphone: Smartphone, briefcase: Briefcase, bike: Bike, tv: Tv, truck: Truck, sofa: Sofa, shirt: Shirt, book: BookOpen, dog: Dog, wrench: Wrench };

export function CategoryIcon({ icon, className = 'h-6 w-6' }) {
  const I = ICONS[icon] || LayoutGrid;
  return <I className={className} />;
}

// Soft colour per category for premium tiles
export const CATEGORY_TONES = {
  car: 'from-sky-50 to-blue-100 text-blue-700', home: 'from-emerald-50 to-green-100 text-green-700',
  smartphone: 'from-violet-50 to-purple-100 text-purple-700', briefcase: 'from-amber-50 to-orange-100 text-orange-700',
  bike: 'from-rose-50 to-red-100 text-red-600', tv: 'from-cyan-50 to-sky-100 text-sky-700',
  truck: 'from-slate-50 to-slate-200 text-slate-700', sofa: 'from-orange-50 to-amber-100 text-amber-700',
  shirt: 'from-pink-50 to-rose-100 text-rose-600', book: 'from-indigo-50 to-indigo-100 text-indigo-700',
  dog: 'from-lime-50 to-lime-100 text-lime-700', wrench: 'from-teal-50 to-teal-100 text-teal-700',
};

export function Logo({ light = false, size = 'text-2xl', icon = 'h-9' }) {
  const custom = useApp()?.settings?.branding?.logo;
  if (custom && !light) return <img src={imgUrl(custom)} alt="BuySellAdda" className={`${icon} w-auto max-w-[220px] object-contain`} />;
  return (
    <span className="flex select-none items-center gap-1.5">
      <img src="/logo-icon.png" alt="" className={`${icon} w-auto`} />
      <span className={`${size} font-black tracking-tight`}>
        <span className={light ? 'text-white' : 'text-brand-900'}>Buy</span>
        <span className="text-accent-500">Sell</span>
        <span className={light ? 'text-green-400' : 'text-leaf-500'}>Adda</span>
      </span>
    </span>
  );
}
