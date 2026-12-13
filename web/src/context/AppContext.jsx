import { createContext, useContext, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../lib/api';
import { STATES as STATIC_STATES, POPULAR as STATIC_POPULAR } from '../lib/locations';

const AppContext = createContext(null);
const LOC_KEY = 'bsa_location';
const RECENT_KEY = 'bsa_recent';
const RECENT_LOC_KEY = 'bsa_recent_locations';
const GEO_ASKED_KEY = 'bsa_geo_asked';

function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
}
function write(key, v) {
  try { v == null ? localStorage.removeItem(key) : localStorage.setItem(key, JSON.stringify(v)); } catch { /* ignore */ }
}

export function AppProvider({ children }) {
  const [categories, setCategories] = useState([]);
  const [location, setLocationState] = useState(() => read(LOC_KEY, null));
  const [settings, setSettings] = useState(null);
  const [states, setStates] = useState(STATIC_STATES);
  const [popular, setPopular] = useState(STATIC_POPULAR.map((city) => ({ city, state: Object.keys(STATIC_STATES).find((s) => STATIC_STATES[s].includes(city)) || '' })));
  const [pages, setPages] = useState([]);
  const [maintenance, setMaintenance] = useState(false);
  const [recent, setRecent] = useState(() => read(RECENT_KEY, []));
  const [recentLocs, setRecentLocs] = useState(() => read(RECENT_LOC_KEY, []));
  const [detecting, setDetecting] = useState(false);

  useEffect(() => {
    api.get('/categories').then(({ data }) => setCategories(data.categories)).catch((e) => e.response?.data?.code === 'MAINTENANCE' && setMaintenance(true));
    api.get('/settings/public').then(({ data }) => { setSettings(data.settings); setMaintenance(!!data.settings.maintenanceMode); }).catch(() => {});
    api.get('/locations').then(({ data }) => {
      if (Object.keys(data.states).length) setStates(data.states);
      if (data.popular?.length) setPopular(data.popular);
    }).catch(() => {});
    api.get('/pages').then(({ data }) => setPages(data.pages)).catch(() => {});
  }, []);

  const setLocation = (loc) => {
    setLocationState(loc);
    write(LOC_KEY, loc);
    if (loc) setRecentLocs((r) => { const n = [loc, ...r.filter((x) => x.city !== loc.city || x.state !== loc.state)].slice(0, 4); write(RECENT_LOC_KEY, n); return n; });
  };

  // Browser asks the user to allow location, then we map the coordinates to a city
  const detectLocation = () => new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error('Location is not supported on this device'));
    setDetecting(true);
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          const { data } = await api.get('/locations/reverse', { params: { lat: coords.latitude.toFixed(5), lng: coords.longitude.toFixed(5) } });
          setLocation(data.location);
          resolve(data.location);
        } catch (e) { reject(new Error(e.response?.data?.message || 'Could not detect your city, please search instead')); }
        finally { setDetecting(false); }
      },
      (err) => { setDetecting(false); reject(new Error(err.code === 1 ? 'Location permission denied. Allow it from the address bar or choose your city.' : 'Could not get your location, please search instead')); },
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 10 * 60 * 1000 }
    );
  });

  // First visit: ask for the current location once (like OLX)
  useEffect(() => {
    if (read(LOC_KEY, null) || read(GEO_ASKED_KEY, false)) return;
    const t = setTimeout(() => {
      write(GEO_ASKED_KEY, true);
      detectLocation().then((l) => l && toast.success(`Showing ads near ${l.city}`)).catch(() => {});
    }, 1200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const addRecent = (ad) => {
    setRecent((r) => {
      const item = { _id: ad._id, title: ad.title, price: ad.price, images: ad.images?.slice(0, 1), location: ad.location, createdAt: ad.createdAt, isFeatured: ad.isFeatured };
      const next = [item, ...r.filter((x) => x._id !== ad._id)].slice(0, 12);
      write(RECENT_KEY, next);
      return next;
    });
  };

  const findCategory = (slug) => {
    for (const c of categories) {
      if (c.slug === slug) return { category: c, parent: null };
      const ch = c.children?.find((x) => x.slug === slug);
      if (ch) return { category: ch, parent: c };
    }
    return null;
  };

  const allCities = Object.entries(states).flatMap(([state, cities]) => cities.map((city) => ({ city, state })));

  return (
    <AppContext.Provider value={{ categories, location, setLocation, detectLocation, detecting, recentLocs, findCategory, settings, states, popular, allCities, pages, maintenance, recent, addRecent }}>
      {children}
    </AppContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useApp = () => useContext(AppContext);
