import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import api from '../lib/api';
import AdCard from '../components/AdCard';
import { Empty, PageLoader } from '../components/ui';

export default function Favorites() {
  const [ads, setAds] = useState(null);
  useEffect(() => { api.get('/users/me/favorites').then(({ data }) => setAds(data.ads)).catch(() => setAds([])); }, []);
  if (!ads) return <PageLoader />;
  return (
    <div className="container-x py-6">
      <h1 className="mb-5 text-2xl font-black">Favourites</h1>
      {ads.length ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
          {ads.map((ad) => <AdCard key={ad._id} ad={ad} onUnfavorite={(id) => setAds((a) => a.filter((x) => x._id !== id))} />)}
        </div>
      ) : (
        <Empty icon={Heart} title="You haven't liked any ads yet" text="Like ads and share them with the world" action={<Link to="/" className="btn-primary px-6">Discover</Link>} />
      )}
    </div>
  );
}
