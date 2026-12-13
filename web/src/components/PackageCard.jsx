import { Check, Crown, Rocket, Sparkles, Zap } from 'lucide-react';
import { formatPrice } from '../lib/format';
import { Spinner } from './ui';

const ICON = { featured: Sparkles, boost: Rocket, bundle: Crown, ad_slots: Zap };
const TONE = {
  featured: 'from-accent-500 to-amber-400', boost: 'from-brand-900 to-sky-500', bundle: 'from-leaf-600 to-emerald-400', ad_slots: 'from-violet-600 to-fuchsia-500',
};

export default function PackageCard({ pkg, gst = 18, selected, onSelect, onBuy, busy, cta = 'Buy now' }) {
  const I = ICON[pkg.type] || Sparkles;
  const off = pkg.mrp > pkg.price ? Math.round(((pkg.mrp - pkg.price) / pkg.mrp) * 100) : 0;
  return (
    <div
      onClick={onSelect}
      className={`card relative flex cursor-pointer flex-col overflow-hidden transition ${selected ? 'ring-2 ring-brand-900' : 'hover:shadow-lg'} ${pkg.isPopular ? 'border-accent-400' : ''}`}
    >
      {pkg.badge && <div className="absolute right-3 top-3 rounded-full bg-accent-500 px-2.5 py-0.5 text-[11px] font-bold uppercase text-white">{pkg.badge}</div>}
      <div className={`bg-gradient-to-r ${TONE[pkg.type]} px-5 py-4 text-white`}>
        <I className="h-7 w-7" />
        <div className="mt-2 text-lg font-extrabold">{pkg.name}</div>
        <div className="text-sm text-white/85">{pkg.description}</div>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-end gap-2">
          <span className="text-3xl font-black text-ink">{formatPrice(pkg.price)}</span>
          {pkg.mrp > pkg.price && <span className="pb-1 text-sm text-slate-400 line-through">{formatPrice(pkg.mrp)}</span>}
          {off > 0 && <span className="mb-1 rounded bg-green-100 px-1.5 py-0.5 text-xs font-bold text-green-700">{off}% OFF</span>}
        </div>
        <div className="text-xs text-slate-500">+ {gst}% GST</div>
        <ul className="mt-4 flex-1 space-y-2 text-sm text-slate-700">
          {(pkg.features || []).map((f) => <li key={f} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-leaf-500" />{f}</li>)}
          <li className="flex gap-2 text-slate-500"><Check className="mt-0.5 h-4 w-4 shrink-0 text-leaf-500" />Valid for {pkg.durationDays} days</li>
        </ul>
        {onBuy && (
          <button onClick={(e) => { e.stopPropagation(); onBuy(pkg); }} disabled={busy} className={`mt-5 w-full py-3 ${pkg.isPopular ? 'btn-accent' : 'btn-primary'}`}>
            {busy ? <Spinner /> : cta}
          </button>
        )}
      </div>
    </div>
  );
}
