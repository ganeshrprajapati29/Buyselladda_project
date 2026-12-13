import { createContext, useContext, useEffect, useState } from 'react';
import api from '../lib/api';
import { STATES as STATIC_STATES, POPULAR as STATIC_POPULAR } from '../lib/locations';

const AppContext = createContext(null);
const LOC_KEY = 'bsa_location';
const RECENT_KEY = 'bsa_recent';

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

  useEffect(() => {
    api.get('/categories').then(({ data }) => setCategories(data.categories)).catch((e) => e.response?.data?.code === 'MAINTENANCE' && setMaintenance(true));
    api.get('/settings/public').then(({ data }) => { setSettings(data.settings); setMaintenance(!!data.settings.maintenanceMode); }).catch(() => {});
    api.get('/locations').then(({ data }) => {
      if (Object.keys(data.states).length) setStates(data.states);
      if (data.popular?.length) setPopular(data.popular);
    }).catch(() => {});
    api.get('/pages').then(({ data }) => setPages(data.pages)).catch(() => {});
  }, []);

  const setLocation = (loc) => { setLocationState(loc); write(LOC_KEY, loc); };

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
    <AppContext.Provider value={{ categories, location, setLocation, findCategory, settings, states, popular, allCities, pages, maintenance, recent, addRecent }}>
      {children}
    </AppContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useApp = () => useContext(AppContext);
