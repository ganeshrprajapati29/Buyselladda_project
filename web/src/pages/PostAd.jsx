import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { BadgeCheck, Camera, Check, CheckCircle2, ChevronRight, ImagePlus, Lightbulb, MapPin, MessageCircle, Search, ShieldCheck, Sparkles, Star, X, Zap } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { uploadImages } from '../lib/api';
import { formatPrice, imgFallback, imgUrl } from '../lib/format';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { Avatar, CATEGORY_TONES, CategoryIcon, PageLoader, Spinner } from '../components/ui';

const MAX_IMAGES = 12;
const STEPS = ['Category', 'Details', 'Photos', 'Price & location'];

function Stepper({ current }) {
  return (
    <div className="flex items-center gap-2 overflow-x-auto scrollbar-none">
      {STEPS.map((label, i) => {
        const done = i < current, active = i === current;
        return (
          <div key={label} className="flex shrink-0 items-center gap-2">
            <span className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-black transition ${done ? 'bg-leaf-500 text-white' : active ? 'bg-brand-900 text-white ring-4 ring-brand-100' : 'bg-white text-slate-400 ring-1 ring-slate-200'}`}>
              {done ? <Check className="h-4 w-4" strokeWidth={3} /> : i + 1}
            </span>
            <span className={`text-sm font-bold ${active ? 'text-ink' : done ? 'text-leaf-600' : 'text-slate-400'}`}>{label}</span>
            {i < STEPS.length - 1 && <span className={`mx-1 h-0.5 w-8 rounded sm:w-14 ${done ? 'bg-leaf-500' : 'bg-slate-200'}`} />}
          </div>
        );
      })}
    </div>
  );
}

function PageTop({ title, subtitle, step }) {
  return (
    <div className="border-b border-slate-200 bg-gradient-to-br from-brand-50 via-white to-amber-50/60">
      <div className="container-x py-6">
        <nav className="mb-2 flex items-center gap-1 text-xs text-slate-500"><Link to="/" className="hover:underline">Home</Link><ChevronRight className="h-3 w-3" /><span>Post an ad</span></nav>
        <h1 className="text-2xl font-black tracking-tight text-ink sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
        <div className="mt-5"><Stepper current={step} /></div>
      </div>
    </div>
  );
}

function CategoryPicker({ categories, onPick }) {
  const [root, setRoot] = useState(null);
  const [q, setQ] = useState('');
  const panel = useRef(null);
  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (s.length < 2) return [];
    const out = [];
    for (const c of categories) {
      if (c.name.toLowerCase().includes(s) && !c.children.length) out.push({ c, s: null });
      for (const ch of c.children) if (ch.name.toLowerCase().includes(s) || c.name.toLowerCase().includes(s)) out.push({ c, s: ch });
    }
    return out.slice(0, 12);
  }, [q, categories]);

  const choose = (c) => {
    if (!c.children.length) return onPick(c, null);
    setRoot(c);
    setTimeout(() => panel.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60);
  };

  return (
    <>
      <PageTop title="What are you offering?" subtitle="Choose the category that fits your item best — it helps the right buyers find you." step={0} />
      <div className="container-x py-8">
        <div className="relative mx-auto mb-8 max-w-2xl">
          <Search className="absolute left-4 top-3.5 h-5 w-5 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} className="input h-12 rounded-2xl pl-12 text-base shadow-sm" placeholder="Search a category e.g. Mobile phones, Cars, Sofa, Driver" />
          {results.length > 0 && (
            <div className="fade-up absolute inset-x-0 top-full z-20 mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
              {results.map(({ c, s }) => (
                <button key={c._id + (s?._id || '')} onClick={() => onPick(c, s)} className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm hover:bg-brand-50">
                  <CategoryIcon icon={c.icon} className="h-5 w-5 text-brand-900" />
                  <span className="flex-1"><b>{s ? s.name : c.name}</b>{s && <span className="text-slate-400"> in {c.name}</span>}</span>
                  <ChevronRight className="h-4 w-4 text-slate-400" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {categories.map((c, k) => {
            const active = root?._id === c._id;
            return (
              <button key={c._id} onClick={() => choose(c)} style={{ animationDelay: `${k * 35}ms` }}
                className={`reveal group relative aspect-[4/3] overflow-hidden rounded-2xl text-left shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl ${active ? 'ring-4 ring-brand-900 ring-offset-2' : ''}`}>
                {c.image ? <img src={imgUrl(c.image)} onError={imgFallback} alt="" className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-110" />
                  : <div className={`absolute inset-0 bg-gradient-to-br ${CATEGORY_TONES[c.icon] || 'from-slate-100 to-slate-200'}`} />}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                <span className="absolute left-3 top-3 flex h-10 w-10 items-center justify-center rounded-xl bg-white/95 text-brand-900 shadow"><CategoryIcon icon={c.icon} className="h-5 w-5" /></span>
                {active && <span className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-full bg-brand-900 text-white"><Check className="h-4 w-4" strokeWidth={3} /></span>}
                <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                  <div className="text-base font-extrabold leading-tight sm:text-lg">{c.name}</div>
                  <div className="mt-0.5 flex items-center gap-1 text-xs text-white/80">{c.children.length ? `${c.children.length} sub categories` : 'Post directly'}<ChevronRight className="h-3.5 w-3.5" /></div>
                </div>
              </button>
            );
          })}
        </div>

        {root && (
          <div ref={panel} className="fade-up card mt-8 overflow-hidden">
            <div className="flex items-center gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-4">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-900 text-white"><CategoryIcon icon={root.icon} className="h-5 w-5" /></span>
              <div className="flex-1"><div className="text-xs font-bold uppercase tracking-wide text-slate-400">Step 1 of 4</div><div className="font-extrabold text-ink">Choose a sub category in {root.name}</div></div>
              <button onClick={() => setRoot(null)} className="rounded-full p-2 hover:bg-slate-200" aria-label="Close"><X className="h-4 w-4" /></button>
            </div>
            <div className="grid gap-2 p-4 sm:grid-cols-2 lg:grid-cols-3">
              {root.children.map((s) => (
                <button key={s._id} onClick={() => onPick(root, s)} className="group flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3.5 text-left text-sm font-semibold text-slate-700 transition hover:border-brand-900 hover:bg-brand-50 hover:text-brand-900">
                  {s.name}<ChevronRight className="h-4 w-4 text-slate-300 transition group-hover:translate-x-1 group-hover:text-brand-900" />
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="mt-12 grid gap-4 sm:grid-cols-3">
          {[[Zap, 'Live in minutes', 'Most ads go live instantly after posting.'], [MessageCircle, 'Chat with buyers', 'Get offers and questions right in your inbox.'], [ShieldCheck, 'Safe & free', 'Posting is free. We never ask for OTPs or advance payments.']].map(([I, t, d]) => (
            <div key={t} className="flex items-start gap-3 rounded-2xl bg-white p-5 ring-1 ring-slate-200">
              <span className="rounded-xl bg-brand-50 p-2.5 text-brand-900"><I className="h-5 w-5" /></span>
              <div><div className="font-bold text-ink">{t}</div><div className="text-sm text-slate-500">{d}</div></div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

function Section({ n, title, hint, children, done }) {
  return (
    <section className="card p-5 sm:p-6">
      <div className="mb-5 flex items-start gap-3">
        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-black ${done ? 'bg-leaf-500 text-white' : 'bg-brand-50 text-brand-900'}`}>{done ? <Check className="h-4 w-4" strokeWidth={3} /> : n}</span>
        <div><h2 className="text-lg font-extrabold text-ink">{title}</h2>{hint && <p className="text-sm text-slate-500">{hint}</p>}</div>
      </div>
      {children}
    </section>
  );
}

export default function PostAd() {
  const { id } = useParams();
  const editing = !!id;
  const navigate = useNavigate();
  const { categories, states: STATES } = useApp();
  const [limitInfo, setLimitInfo] = useState(null);
  const { user } = useAuth();
  const fileRef = useRef(null);

  const [step, setStep] = useState(editing ? 'loading' : 'category');
  const [cat, setCat] = useState(null);
  const [sub, setSub] = useState(null);
  const [form, setForm] = useState({
    title: '', description: '', price: '', negotiable: true, condition: '',
    state: user?.location?.state || '', city: user?.location?.city || '', locality: '',
  });
  const [attrs, setAttrs] = useState({});
  const [images, setImages] = useState([]);
  const [uploading, setUploading] = useState(0);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);

  useEffect(() => {
    if (!editing || !categories.length) return;
    api.get(`/ads/${id}`).then(({ data }) => {
      const a = data.ad;
      if (!a.isOwner) { toast.error('You can only edit your own ads'); return navigate('/my-ads'); }
      const c = categories.find((x) => x._id === a.category._id);
      setCat(c);
      setSub(c?.children.find((x) => x._id === a.subcategory?._id) || null);
      setForm({ title: a.title, description: a.description, price: String(a.price), negotiable: a.negotiable, condition: a.condition || '', state: a.location.state, city: a.location.city, locality: a.location.locality || '' });
      setAttrs(a.attributes || {});
      setImages(a.images);
      setStep('form');
    }).catch((e) => { toast.error(e.message); navigate('/my-ads'); });
  }, [editing, id, categories, navigate]);

  const fields = useMemo(() => [...(cat?.fields || []), ...(sub?.fields || [])], [cat, sub]);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const isJob = cat?.slug === 'jobs';

  const addFiles = async (files) => {
    const list = [...files].slice(0, MAX_IMAGES - images.length);
    if (!list.length) return toast.error(`Maximum ${MAX_IMAGES} photos`);
    const big = list.find((f) => f.size > 6 * 1024 * 1024);
    if (big) return toast.error('Each photo must be smaller than 6MB');
    setUploading(1);
    try {
      const urls = await uploadImages(list, (p) => setUploading(Math.max(p, 1)));
      setImages((imgs) => [...imgs, ...urls]);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setUploading(0);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const makeCover = (i) => setImages((imgs) => [imgs[i], ...imgs.filter((_, k) => k !== i)]);

  const submit = async (e) => {
    e.preventDefault();
    if (!images.length) return toast.error('Please add at least one photo');
    if (!form.city) return toast.error('Please select your city');
    setBusy(true);
    const payload = {
      title: form.title.trim(), description: form.description.trim(), price: Number(form.price || 0),
      negotiable: form.negotiable, condition: isJob ? '' : form.condition,
      category: cat._id, subcategory: sub?._id || null, attributes: attrs, images,
      location: { state: form.state, city: form.city, locality: form.locality.trim() },
    };
    try {
      const { data } = editing ? await api.put(`/ads/${id}`, payload) : await api.post('/ads', payload);
      setDone(data.ad);
    } catch (err) {
      if (err.response?.data?.code === 'AD_LIMIT') setLimitInfo({ message: err.message, category: cat._id });
      else toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const [drag, setDrag] = useState(false);
  const requiredFields = fields.filter((f) => f.required);
  const checks = {
    details: form.title.trim().length >= 5 && form.description.trim().length >= 10 && requiredFields.every((f) => String(attrs[f.key] || '').trim()),
    photos: images.length > 0,
    price: form.price !== '',
    location: !!form.city,
  };
  const pct = Math.round((Object.values(checks).filter(Boolean).length / 4) * 100);
  const curStep = !checks.details ? 1 : !checks.photos ? 2 : 3;

  if (done) {
    return (
      <>
        <PageTop title={done.status === 'active' ? 'Your ad is live!' : 'Ad submitted'} step={4} />
        <div className="container-x py-12">
          <div className="card mx-auto max-w-xl p-8 text-center">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-green-50"><CheckCircle2 className="h-12 w-12 text-green-500" /></div>
            <h2 className="mt-4 text-2xl font-black text-ink">{done.status === 'active' ? 'Congratulations! Your ad is live' : 'Your ad has been submitted'}</h2>
            <p className="mt-2 text-slate-600">{done.status === 'active' ? 'Buyers can now see your ad and chat with you.' : 'It will go live after a quick review by our team.'}</p>
            <div className="mt-6 flex items-center gap-3 rounded-2xl bg-slate-50 p-3 text-left">
              <img src={imgUrl(done.images?.[0])} onError={imgFallback} alt="" className="h-16 w-20 rounded-xl object-cover" />
              <div className="min-w-0"><div className="truncate font-bold">{done.title}</div><div className="font-extrabold text-ink">{formatPrice(done.price)}</div></div>
            </div>
            {done.status === 'active' && (
              <div className="mt-5 rounded-2xl bg-gradient-to-r from-ink to-brand-900 p-5 text-left text-white">
                <div className="flex items-center gap-2 font-black"><Sparkles className="h-5 w-5 text-amber-300" />Sell up to 10x faster</div>
                <p className="mt-1 text-sm text-blue-100">Feature your ad at the top of search results.</p>
                <Link to={`/sell-faster/${done._id}`} className="btn-accent mt-3 px-5">Feature this ad</Link>
              </div>
            )}
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <Link to={`/item/${done._id}`} className="btn-primary px-6">View ad</Link>
              <Link to="/my-ads" className="btn-outline px-6">Go to My Ads</Link>
            </div>
          </div>
        </div>
      </>
    );
  }

  if (step === 'loading' || !categories.length) return <PageLoader />;
  if (step === 'category') return <CategoryPicker categories={categories} onPick={(c, s) => { setCat(c); setSub(s); setAttrs({}); setStep('form'); window.scrollTo(0, 0); }} />;

  const cover = images[0];
  return (
    <>
      <PageTop title={editing ? 'Edit your ad' : 'Include some details'} subtitle="Good photos and a clear title get up to 3x more replies." step={curStep} />
      <form onSubmit={submit} className="container-x grid gap-6 py-8 lg:grid-cols-[1fr_360px]">
        <div className="space-y-5">
          <div className="card flex items-center gap-4 p-4">
            {cat.image ? <img src={imgUrl(cat.image)} alt="" className="h-14 w-16 rounded-xl object-cover" /> : <span className="flex h-14 w-16 items-center justify-center rounded-xl bg-brand-50 text-brand-900"><CategoryIcon icon={cat.icon} /></span>}
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold uppercase tracking-wide text-slate-400">Category</div>
              <div className="truncate font-extrabold text-ink">{cat.name}{sub && <span className="text-slate-500"> › {sub.name}</span>}</div>
            </div>
            {!editing && <button type="button" onClick={() => setStep('category')} className="btn-outline px-4 py-2">Change</button>}
          </div>

          <Section n={1} title="Include some details" hint="Buyers search by these details" done={checks.details}>
            <div className="space-y-5">
              {fields.map((f) => (
                <div key={f.key}>
                  <label className="label">{f.label}{f.required && <span className="text-red-500"> *</span>}</label>
                  {f.type === 'select' ? (
                    <div className="flex flex-wrap gap-2">
                      {f.options.map((o) => (
                        <button type="button" key={o} onClick={() => setAttrs({ ...attrs, [f.key]: attrs[f.key] === o ? '' : o })} className={`chip px-4 py-2 transition ${attrs[f.key] === o ? 'border-brand-900 bg-brand-900 font-semibold text-white' : 'hover:bg-slate-50'}`}>{o}</button>
                      ))}
                    </div>
                  ) : (
                    <input required={f.required} type={f.type === 'number' ? 'number' : 'text'} min={0} value={attrs[f.key] || ''} onChange={(e) => setAttrs({ ...attrs, [f.key]: e.target.value })} className="input" />
                  )}
                </div>
              ))}
              {!isJob && (
                <div>
                  <label className="label">Condition</label>
                  <div className="grid max-w-sm grid-cols-2 gap-2">
                    {[['new', 'Brand new', 'Never used'], ['used', 'Used', 'Pre-owned']].map(([v, l, d]) => (
                      <button type="button" key={v} onClick={() => setForm({ ...form, condition: form.condition === v ? '' : v })} className={`rounded-xl border-2 px-4 py-3 text-left transition ${form.condition === v ? 'border-brand-900 bg-brand-50' : 'border-slate-200 hover:border-slate-300'}`}>
                        <div className="font-bold text-ink">{l}</div><div className="text-xs text-slate-500">{d}</div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <div>
                <label className="label">Ad title <span className="text-red-500">*</span></label>
                <input required minLength={5} maxLength={90} value={form.title} onChange={set('title')} className="input" placeholder="e.g. iPhone 14 128GB Midnight, 1 year old, with bill" />
                <div className="mt-1 flex justify-between text-xs text-slate-400"><span>Mention brand, model, age, type</span><span>{form.title.length} / 90</span></div>
              </div>
              <div>
                <label className="label">Description <span className="text-red-500">*</span></label>
                <textarea required minLength={10} maxLength={4000} rows={6} value={form.description} onChange={set('description')} className="input" placeholder="Condition, features, accessories included and reason for selling" />
                <div className="mt-1 text-right text-xs text-slate-400">{form.description.length} / 4000</div>
              </div>
            </div>
          </Section>

          <Section n={2} title={`Upload up to ${MAX_IMAGES} photos`} hint="The first photo is the cover. Tap the star on any photo to make it the cover." done={checks.photos}>
            <div
              onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
              onDragLeave={() => setDrag(false)}
              onDrop={(e) => { e.preventDefault(); setDrag(false); if (e.dataTransfer.files?.length) addFiles(e.dataTransfer.files); }}
              className={`rounded-2xl border-2 border-dashed p-4 transition ${drag ? 'border-brand-900 bg-brand-50' : 'border-slate-200'}`}
            >
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
                {images.map((src, i) => (
                  <div key={src} className={`group relative aspect-square overflow-hidden rounded-xl ring-2 ${i === 0 ? 'ring-accent-500' : 'ring-slate-200'}`}>
                    <img onError={imgFallback} src={imgUrl(src)} alt="" className="h-full w-full object-cover" />
                    {i === 0 && <span className="absolute inset-x-0 bottom-0 bg-accent-500 py-0.5 text-center text-[10px] font-bold uppercase text-white">Cover</span>}
                    <button type="button" onClick={() => setImages(images.filter((_, k) => k !== i))} className="absolute right-1 top-1 rounded-full bg-black/60 p-1 text-white opacity-90 hover:bg-red-600" aria-label="Remove photo"><X className="h-3.5 w-3.5" /></button>
                    {i > 0 && <button type="button" onClick={() => makeCover(i)} className="absolute left-1 top-1 rounded-full bg-black/60 p-1 text-white hover:bg-accent-500" aria-label="Make cover"><Star className="h-3.5 w-3.5" /></button>}
                  </div>
                ))}
                {images.length < MAX_IMAGES && (
                  <button type="button" disabled={!!uploading} onClick={() => fileRef.current?.click()} className={`flex aspect-square flex-col items-center justify-center gap-1 rounded-xl bg-slate-50 text-slate-500 transition hover:bg-brand-50 hover:text-brand-900 ${images.length === 0 ? 'col-span-3 aspect-auto py-10 sm:col-span-4 md:col-span-6' : ''}`}>
                    {uploading ? <><Spinner /><span className="text-xs">{uploading}%</span></> : images.length === 0 ? <><ImagePlus className="h-10 w-10" /><span className="font-bold">Add photos</span><span className="text-xs text-slate-400">Drag & drop or click · JPG, PNG, WEBP up to 6MB</span></> : <><Camera className="h-7 w-7" /><span className="text-xs font-semibold">Add more</span></>}
                  </button>
                )}
              </div>
            </div>
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => addFiles(e.target.files)} />
          </Section>

          <Section n={3} title={isJob ? 'Set salary' : 'Set a price'} hint="Check similar ads to price it right" done={checks.price}>
            <label className="label">{isJob ? 'Monthly salary' : 'Price'} <span className="text-red-500">*</span></label>
            <div className="flex max-w-sm overflow-hidden rounded-xl border border-slate-300 bg-white focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-100">
              <span className="flex items-center border-r border-slate-200 bg-slate-50 px-4 text-lg font-bold">₹</span>
              <input required inputMode="numeric" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value.replace(/\D/g, '') })} className="flex-1 px-4 py-3 text-lg font-bold outline-none" placeholder="0" />
            </div>
            {form.price && <div className="mt-1 text-sm font-semibold text-slate-500">{formatPrice(form.price)}</div>}
            <label className="mt-4 flex items-center gap-2 text-sm"><input type="checkbox" checked={form.negotiable} onChange={set('negotiable')} className="h-4 w-4 accent-brand-900" />Price is negotiable</label>
          </Section>

          <Section n={4} title="Confirm your location" hint="Buyers near you see your ad first" done={checks.location}>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label">State <span className="text-red-500">*</span></label>
                <select required value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value, city: '' })} className="input">
                  <option value="">Select state</option>
                  {Object.keys(STATES).map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="label">City <span className="text-red-500">*</span></label>
                <select required value={form.city} onChange={set('city')} className="input" disabled={!form.state}>
                  <option value="">Select city</option>
                  {(STATES[form.state] || []).concat(form.city && !(STATES[form.state] || []).includes(form.city) ? [form.city] : []).map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="label">Locality / Area</label>
                <input value={form.locality} onChange={set('locality')} maxLength={80} className="input" placeholder="e.g. Andheri West" />
              </div>
            </div>
          </Section>

          <Section n={5} title="Review your details" done>
            <div className="flex items-center gap-3">
              <Avatar user={user} size="h-14 w-14" />
              <div className="text-sm"><div className="flex items-center gap-1 font-bold">{user.name}{user.isVerified && <BadgeCheck className="h-4 w-4 text-brand-900" />}</div><div className="text-slate-500">{user.phone ? `+91 ${user.phone}` : user.email}</div></div>
              <Link to="/settings" className="ml-auto text-sm font-semibold text-brand-900 hover:underline">Edit</Link>
            </div>
          </Section>

          <button disabled={busy || !!uploading} className="btn-accent w-full py-4 text-base lg:hidden">{busy ? <Spinner /> : editing ? 'Save changes' : 'Post now'}</button>
        </div>

        <aside className="hidden lg:block">
          <div className="sticky top-36 space-y-4">
            <div className="card overflow-hidden">
              <div className="flex items-center justify-between px-4 pt-4 text-xs font-bold uppercase tracking-wide text-slate-400"><span>Live preview</span><span className={pct === 100 ? 'text-leaf-600' : ''}>{pct}% complete</span></div>
              <div className="mx-4 mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-gradient-to-r from-brand-900 to-leaf-500 transition-all duration-500" style={{ width: `${pct}%` }} /></div>
              <div className="m-4 overflow-hidden rounded-2xl ring-1 ring-slate-200">
                <div className="relative aspect-[4/3] bg-slate-100">
                  {cover ? <img src={imgUrl(cover)} onError={imgFallback} alt="" className="h-full w-full object-cover" /> : <div className="flex h-full flex-col items-center justify-center text-slate-400"><ImagePlus className="h-10 w-10" /><span className="text-xs">Your cover photo</span></div>}
                  {images.length > 1 && <span className="absolute bottom-2 left-2 flex items-center gap-1 rounded-md bg-black/55 px-1.5 py-0.5 text-[11px] font-semibold text-white"><Camera className="h-3 w-3" />{images.length}</span>}
                </div>
                <div className="p-3">
                  <div className="text-lg font-extrabold text-ink">{form.price ? formatPrice(form.price) : '₹ —'}</div>
                  <div className="line-clamp-2 text-sm text-slate-600">{form.title || 'Your ad title'}</div>
                  <div className="mt-2 flex items-center gap-1 text-[11px] font-medium uppercase text-slate-500"><MapPin className="h-3 w-3" />{form.city || 'City'}{form.state ? `, ${form.state}` : ''}</div>
                </div>
              </div>
              <div className="px-4 pb-4">
                <button disabled={busy || !!uploading} className="btn-accent w-full py-3.5 text-base">{busy ? <Spinner /> : editing ? 'Save changes' : 'Post now'}</button>
              </div>
            </div>
            <div className="card p-5">
              <div className="mb-3 flex items-center gap-2 font-bold text-ink"><Lightbulb className="h-5 w-5 text-amber-500" />Tips to sell faster</div>
              <ul className="space-y-2 text-sm text-slate-600">
                {['Add 4+ clear photos in daylight', 'Mention brand, model and age in the title', 'Set a fair, negotiable price', 'Reply quickly to chats and offers'].map((t) => <li key={t} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-leaf-500" />{t}</li>)}
              </ul>
            </div>
          </div>
        </aside>
      </form>
      {limitInfo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setLimitInfo(null)}>
          <div className="w-full max-w-md rounded-3xl bg-white p-7 text-center shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-accent-500/10 text-accent-500"><Star className="h-8 w-8" /></div>
            <h3 className="mt-4 text-xl font-black text-ink">Free ad limit reached</h3>
            <p className="mt-2 text-sm text-slate-600">{limitInfo.message}</p>
            <p className="mt-1 text-xs text-slate-400">Your ad details are saved on this screen - buy a pack and come back to post.</p>
            <div className="mt-6 flex flex-col gap-2">
              <a href={`/packages?tab=ad_slots&category=${limitInfo.category}`} target="_blank" rel="noreferrer" className="btn-accent py-3">Buy extra ads</a>
              <button onClick={() => setLimitInfo(null)} className="btn-ghost">Close</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
