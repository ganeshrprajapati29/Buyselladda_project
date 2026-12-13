import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Ban, BadgeCheck, ChevronLeft, ChevronRight, Eye, Flag, Heart, MapPin, Maximize2, MessageCircle, Phone, Share2, ShieldCheck, X, Zap } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../lib/api';
import { formatDate, formatPrice, imgFallback, imgUrl, locationText, timeAgo } from '../lib/format';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import AdCard from '../components/AdCard';
import ReportModal from '../components/ReportModal';
import BannerCarousel from '../components/BannerCarousel';
import { Avatar, Empty, PageLoader, Spinner } from '../components/ui';

function Gallery({ images, title }) {
  const [i, setI] = useState(0);
  const [full, setFull] = useState(false);
  const imgs = images?.length ? images : [null];
  const go = (d) => setI((x) => (x + d + imgs.length) % imgs.length);
  useEffect(() => {
    if (!full) return;
    const k = (e) => { if (e.key === 'Escape') setFull(false); if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); };
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  });
  return (
    <div className="card overflow-hidden">
      {full && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/95" onClick={() => setFull(false)}>
          <img src={imgUrl(imgs[i])} onError={imgFallback} alt={title} className="max-h-[90vh] max-w-[95vw] object-contain" onClick={(e) => e.stopPropagation()} />
          <button onClick={() => setFull(false)} className="absolute right-4 top-4 rounded-full bg-white/10 p-2 text-white hover:bg-white/20" aria-label="Close"><X className="h-6 w-6" /></button>
          {imgs.length > 1 && <>
            <button onClick={(e) => { e.stopPropagation(); go(-1); }} className="absolute left-4 rounded-full bg-white/10 p-3 text-white hover:bg-white/20" aria-label="Previous"><ChevronLeft className="h-7 w-7" /></button>
            <button onClick={(e) => { e.stopPropagation(); go(1); }} className="absolute right-4 rounded-full bg-white/10 p-3 text-white hover:bg-white/20" aria-label="Next"><ChevronRight className="h-7 w-7" /></button>
            <span className="absolute bottom-5 text-sm text-white/80">{i + 1} / {imgs.length}</span>
          </>}
        </div>
      )}
      <div className="relative flex aspect-[4/3] items-center justify-center bg-slate-900 sm:aspect-[16/10]">
        <img onError={imgFallback} src={imgUrl(imgs[i])} alt={title} onClick={() => images?.length && setFull(true)} className="max-h-full max-w-full cursor-zoom-in object-contain" />
        {images?.length > 0 && <button onClick={() => setFull(true)} className="absolute right-3 top-3 rounded-full bg-black/50 p-2 text-white hover:bg-black/70" aria-label="Full screen"><Maximize2 className="h-4 w-4" /></button>}
        {imgs.length > 1 && (
          <>
            <button onClick={() => go(-1)} className="absolute left-2 rounded-full bg-white/90 p-2 shadow hover:bg-white" aria-label="Previous photo"><ChevronLeft className="h-6 w-6" /></button>
            <button onClick={() => go(1)} className="absolute right-2 rounded-full bg-white/90 p-2 shadow hover:bg-white" aria-label="Next photo"><ChevronRight className="h-6 w-6" /></button>
            <span className="absolute bottom-3 right-3 rounded bg-black/60 px-2 py-0.5 text-xs text-white">{i + 1} / {imgs.length}</span>
          </>
        )}
      </div>
      {imgs.length > 1 && (
        <div className="flex gap-2 overflow-x-auto p-2 scrollbar-none">
          {imgs.map((src, k) => (
            <button key={k} onClick={() => setI(k)} className={`h-16 w-20 shrink-0 overflow-hidden rounded-lg border-2 ${k === i ? 'border-brand-900' : 'border-transparent opacity-70'}`}>
              <img onError={imgFallback} src={imgUrl(src)} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function AdDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, setUser, requireAuth } = useAuth();
  const { addRecent, settings } = useApp();
  const [ad, setAd] = useState(null);
  const [related, setRelated] = useState([]);
  const [error, setError] = useState('');
  const [showPhone, setShowPhone] = useState(false);
  const [report, setReport] = useState(false);
  const [chatBusy, setChatBusy] = useState(false);

  useEffect(() => {
    setAd(null);
    setError('');
    api.get(`/ads/${id}`).then(({ data }) => {
      setAd(data.ad);
      setRelated(data.related);
      if (data.ad.status === 'active' && !data.ad.isOwner) addRecent(data.ad);
    }).catch((e) => setError(e.message));
  }, [id, user?._id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (error) return <Empty icon={Flag} title="Ad not available" text={error} action={<Link to="/" className="btn-primary">Go home</Link>} />;
  if (!ad) return <PageLoader />;

  const fields = [...(ad.category?.fields || []), ...(ad.subcategory?.fields || [])];
  const attrs = ad.attributes || {};
  const details = fields.filter((f) => attrs[f.key]).map((f) => [f.label, attrs[f.key]]);
  if (ad.condition) details.unshift(['Condition', ad.condition === 'new' ? 'New' : 'Used']);

  const toggleFav = () => requireAuth(async () => {
    try {
      const { data } = await api.post(`/users/me/favorites/${ad._id}`);
      setAd({ ...ad, isFavorite: data.isFavorite });
      setUser((u) => ({ ...u, favorites: data.isFavorite ? [...(u.favorites || []), ad._id] : (u.favorites || []).filter((f) => String(f) !== String(ad._id)) }));
    } catch (e) { toast.error(e.message); }
  });

  const whatsapp = () => window.open(`https://wa.me/?text=${encodeURIComponent(`${ad.title} - ${formatPrice(ad.price)}\n${window.location.href}`)}`, '_blank');

  const block = () => requireAuth(async () => {
    if (!window.confirm(`Block ${ad.seller?.name}? They won't be able to chat with you.`)) return;
    try {
      const { data } = await api.post(`/users/${ad.seller._id}/block`);
      setUser((u) => ({ ...u, blockedUsers: data.blocked ? [...(u.blockedUsers || []), ad.seller._id] : (u.blockedUsers || []).filter((b) => b !== ad.seller._id) }));
      toast.success(data.blocked ? 'Seller blocked' : 'Seller unblocked');
    } catch (e) { toast.error(e.message); }
  });

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: ad.title, url });
      else { await navigator.clipboard.writeText(url); toast.success('Link copied'); }
    } catch { /* cancelled */ }
  };

  const startChat = () => requireAuth(async () => {
    setChatBusy(true);
    try {
      const { data } = await api.post('/chats', { adId: ad._id });
      navigate(`/chat/${data.conversation._id}`);
    } catch (e) { toast.error(e.message); } finally { setChatBusy(false); }
  });

  const seller = ad.seller || {};

  return (
    <div className="container-x py-5">
      <nav className="mb-3 flex flex-wrap items-center gap-1 text-xs text-slate-500">
        <Link to="/" className="hover:underline">Home</Link>
        {ad.category && (<><ChevronRight className="h-3 w-3" /><Link to={`/category/${ad.category.slug}`} className="hover:underline">{ad.category.name}</Link></>)}
        {ad.subcategory && (<><ChevronRight className="h-3 w-3" /><Link to={`/category/${ad.subcategory.slug}`} className="hover:underline">{ad.subcategory.name}</Link></>)}
        <ChevronRight className="h-3 w-3" /><span className="truncate">{ad.title}</span>
      </nav>

      {ad.status !== 'active' && (
        <div className={`mb-4 rounded-xl px-4 py-3 text-sm font-semibold ${ad.status === 'sold' ? 'bg-slate-200 text-slate-800' : ad.status === 'rejected' ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-800'}`}>
          {ad.status === 'sold' && 'This item has been sold.'}
          {ad.status === 'pending' && 'This ad is under review and will be live soon.'}
          {ad.status === 'rejected' && `This ad was rejected: ${ad.rejectReason}`}
          {ad.status === 'inactive' && 'This ad is deactivated.'}
          {ad.status === 'expired' && 'This ad has expired. Republish it from My Ads.'}
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <Gallery images={ad.images} title={ad.title} />

          {details.length > 0 && (
            <div className="card p-5">
              <h2 className="mb-4 text-lg font-bold">Details</h2>
              <dl className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
                {details.map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 border-b border-slate-100 pb-2 text-sm">
                    <dt className="text-slate-500">{k}</dt><dd className="text-right font-semibold capitalize">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          <div className="card p-5">
            <h2 className="mb-3 text-lg font-bold">Description</h2>
            <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">{ad.description}</p>
          </div>
        </div>

        <div className="space-y-5">
          <div className="card p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="text-3xl font-black text-slate-900">{formatPrice(ad.price)}</div>
              <div className="flex gap-1">
                <button onClick={whatsapp} className="rounded-full p-2 text-green-600 hover:bg-green-50" aria-label="Share on WhatsApp"><svg viewBox="0 0 24 24" className="h-5 w-5 fill-current"><path d="M17.5 14.4c-.3-.1-1.7-.8-2-.9-.3-.1-.5-.1-.7.1-.2.3-.8.9-.9 1.1-.2.2-.3.2-.6.1-.3-.1-1.2-.5-2.3-1.4-.9-.8-1.4-1.7-1.6-2-.2-.3 0-.5.1-.6l.4-.5c.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.1c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.4s1 2.8 1.2 3c.1.2 2 3.1 4.9 4.3.7.3 1.2.5 1.6.6.7.2 1.3.2 1.8.1.6-.1 1.7-.7 1.9-1.4.2-.7.2-1.2.2-1.4-.1-.1-.3-.2-.6-.3zM12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2z" /></svg></button>
                <button onClick={share} className="rounded-full p-2 hover:bg-slate-100" aria-label="Share"><Share2 className="h-5 w-5" /></button>
                <button onClick={toggleFav} className="rounded-full p-2 hover:bg-slate-100" aria-label="Favourite"><Heart className={`h-5 w-5 ${ad.isFavorite ? 'fill-red-500 text-red-500' : ''}`} /></button>
              </div>
            </div>
            {ad.negotiable && <span className="mt-1 inline-block rounded bg-green-50 px-2 py-0.5 text-xs font-semibold text-green-700">Negotiable</span>}
            <h1 className="mt-2 text-base text-slate-700">{ad.title}</h1>
            <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
              <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{locationText(ad.location)}</span>
              <span>{timeAgo(ad.createdAt)}</span>
            </div>
            <div className="mt-2 flex items-center gap-1 text-xs text-slate-500"><Eye className="h-3.5 w-3.5" />{ad.views} views</div>
          </div>

          {ad.isOwner ? (
            <div className="card space-y-3 p-5">
              <h3 className="font-bold">This is your ad</h3>
              <Link to={`/edit/${ad._id}`} className="btn-outline w-full">Edit ad</Link>
              {ad.status === 'active' && <Link to={`/sell-faster/${ad._id}`} className="btn-accent w-full"><Zap className="h-4 w-4" />{ad.isFeatured ? 'Extend featured / Boost' : 'Sell faster - Feature ad'}</Link>}
              <Link to="/my-ads" className="btn-ghost w-full">Manage in My Ads</Link>
            </div>
          ) : (
            <div className="card p-5">
              <Link to={`/profile/${seller._id}`} className="flex items-center gap-3">
                <Avatar user={seller} size="h-14 w-14" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1 truncate font-bold">{seller.name}{seller.isVerified && <BadgeCheck className="h-4 w-4 text-brand-500" />}</div>
                  <div className="text-xs text-slate-500">Member since {formatDate(seller.createdAt)}</div>
                  <div className="text-xs text-slate-500">{seller.activeAds} active ads</div>
                </div>
                <ChevronRight className="h-5 w-5 text-slate-400" />
              </Link>
              {ad.status === 'active' && (
                <>
                  <button onClick={startChat} disabled={chatBusy} className="btn-primary mt-4 w-full py-3">{chatBusy ? <Spinner /> : <><MessageCircle className="h-5 w-5" />Chat with seller</>}</button>
                  {user ? (
                    seller.phone ? (
                      showPhone
                        ? <a href={`tel:+91${seller.phone}`} className="btn-outline mt-2 w-full py-3"><Phone className="h-5 w-5" />+91 {seller.phone}</a>
                        : <button onClick={() => setShowPhone(true)} className="btn-outline mt-2 w-full py-3"><Phone className="h-5 w-5" />Show number</button>
                    ) : null
                  ) : (
                    <button onClick={() => requireAuth()} className="btn-outline mt-2 w-full py-3"><Phone className="h-5 w-5" />Login to see number</button>
                  )}
                </>
              )}
            </div>
          )}

          {settings?.maps?.enabled && settings.maps.apiKey && (
            <div className="card overflow-hidden">
              <div className="flex items-center gap-2 p-4 pb-3 font-bold"><MapPin className="h-5 w-5 text-brand-900" />Posted in</div>
              <iframe title="Map" loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="h-56 w-full border-0"
                src={`https://www.google.com/maps/embed/v1/place?key=${encodeURIComponent(settings.maps.apiKey)}&q=${encodeURIComponent(locationText(ad.location) + ', India')}&zoom=13`} />
              <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(locationText(ad.location) + ', India')}`} target="_blank" rel="noreferrer" className="block p-3 text-center text-sm font-semibold text-brand-900 hover:bg-brand-50">Open in Google Maps</a>
            </div>
          )}
          <BannerCarousel placement="ad_detail" rounded="rounded-2xl" aspect="aspect-[16/9]" />
          <div className="card p-5">
            <h3 className="mb-2 flex items-center gap-2 font-bold"><ShieldCheck className="h-5 w-5 text-green-600" />Stay safe</h3>
            <ul className="list-disc space-y-1 pl-5 text-xs text-slate-600">
              <li>Meet the seller in a safe, public place</li>
              <li>Check the item before you pay</li>
              <li>Never pay in advance or share OTPs</li>
            </ul>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>AD ID {String(ad._id).slice(-8).toUpperCase()}</span>
            {!ad.isOwner && (
              <span className="flex gap-3">
                <button onClick={block} className="flex items-center gap-1 font-semibold uppercase text-slate-700 hover:text-red-600"><Ban className="h-3.5 w-3.5" />Block</button>
                <button onClick={() => requireAuth(() => setReport(true))} className="flex items-center gap-1 font-semibold uppercase text-slate-700 hover:text-red-600"><Flag className="h-3.5 w-3.5" />Report</button>
              </span>
            )}
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-4 text-xl font-bold">Related ads</h2>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">{related.map((r) => <AdCard key={r._id} ad={r} />)}</div>
        </section>
      )}

      <ReportModal open={report} onClose={() => setReport(false)} adId={ad._id} />
    </div>
  );
}
