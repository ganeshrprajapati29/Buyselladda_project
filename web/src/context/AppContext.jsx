import { createContext, useContext, useEffect, useState } from 'react';
import api from '../lib/api';

const AppContext = createContext(null);
const LOC_KEY = 'bsa_location';

function readLocation() {
  try { return JSON.parse(localStorage.getItem(LOC_KEY)) || null; } catch { return null; }
}

export function AppProvider({ children }) {
  const [categories, setCategories] = useState([]);
  const [location, setLocationState] = useState(readLocation);

  useEffect(() => {
    api.get('/categories').then(({ data }) => setCategories(data.categories)).catch(() => {});
  }, []);

  const setLocation = (loc) => {
    setLocationState(loc);
    try { loc ? localStorage.setItem(LOC_KEY, JSON.stringify(loc)) : localStorage.removeItem(LOC_KEY); } catch { /* ignore */ }
  };

  const findCategory = (slug) => {
    for (const c of categories) {
      if (c.slug === slug) return { category: c, parent: null };
      const ch = c.children?.find((x) => x.slug === slug);
      if (ch) return { category: ch, parent: c };
    }
    return null;
  };

  return <AppContext.Provider value={{ categories, location, setLocation, findCategory }}>{children}</AppContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export const useApp = () => useContext(AppContext);
