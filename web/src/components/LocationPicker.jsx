import { useMemo, useState } from 'react';
import { Crosshair, MapPin, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import { Modal } from './ui';
import { useApp } from '../context/AppContext';
import { ALL_CITIES, POPULAR } from '../lib/locations';

export default function LocationPicker({ open, onClose }) {
  const { setLocation } = useApp();
  const [q, setQ] = useState('');
  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return ALL_CITIES.filter((c) => POPULAR.includes(c.city));
    return ALL_CITIES.filter((c) => c.city.toLowerCase().includes(s) || c.state.toLowerCase().includes(s)).slice(0, 40);
  }, [q]);

  const choose = (loc) => {
    setLocation(loc);
    onClose();
  };

  const useCurrent = () => {
    if (!navigator.geolocation) return toast.error('Location is not supported on this device');
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${coords.latitude}&lon=${coords.longitude}`);
          const d = await r.json();
          const city = d.address?.city || d.address?.town || d.address?.state_district || d.address?.county;
          if (!city) throw new Error();
          choose({ city, state: d.address?.state || '' });
        } catch {
          toast.error('Could not detect your city, please search instead');
        }
      },
      () => toast.error('Location permission denied')
    );
  };

  return (
    <Modal open={open} onClose={onClose} title="Choose location">
      <div className="relative mb-3">
        <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
        <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} className="input pl-9" placeholder="Search city or state" />
      </div>
      <button onClick={useCurrent} className="flex w-full items-center gap-3 rounded-lg px-2 py-3 text-left text-sm font-semibold text-brand-500 hover:bg-brand-50">
        <Crosshair className="h-5 w-5" />Use current location
      </button>
      <button onClick={() => choose(null)} className="flex w-full items-center gap-3 rounded-lg px-2 py-3 text-left text-sm hover:bg-slate-50">
        <MapPin className="h-5 w-5 text-slate-400" />All India
      </button>
      <div className="mt-2 border-t border-slate-100 pt-2">
        <div className="px-2 py-1 text-xs font-bold uppercase text-slate-400">{q ? 'Results' : 'Popular locations'}</div>
        {results.map((c) => (
          <button key={c.city + c.state} onClick={() => choose(c)} className="flex w-full items-center gap-3 rounded-lg px-2 py-2.5 text-left text-sm hover:bg-slate-50">
            <MapPin className="h-4 w-4 text-slate-400" />
            <span>{c.city}, <span className="text-slate-500">{c.state}</span></span>
          </button>
        ))}
        {!results.length && <p className="px-2 py-4 text-sm text-slate-500">No matching city. Try another name.</p>}
      </div>
    </Modal>
  );
}
