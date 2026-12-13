import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Camera, ChevronRight, CheckCircle2, Star, X } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { uploadImages } from '../lib/api';
import { imgFallback, imgUrl } from '../lib/format';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { Avatar, CategoryIcon, Logo, PageLoader, Spinner } from '../components/ui';

const MAX_IMAGES = 12;

function CategoryPicker({ categories, onPick }) {
  const [root, setRoot] = useState(null);
  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="mb-6 text-center text-2xl font-black uppercase text-slate-900">Post your ad</h1>
      <div className="card overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-4 text-sm font-bold uppercase text-slate-700">Choose a category</div>
        <div className="grid md:grid-cols-2">
          <ul className="border-slate-200 md:border-r">
            {categories.map((c) => (
              <li key={c._id}>
                <button
                  onClick={() => (c.children.length ? setRoot(c) : onPick(c, null))}
                  className={`flex w-full items-center gap-4 px-5 py-4 text-left text-sm hover:bg-slate-50 ${root?._id === c._id ? 'bg-slate-100 font-bold' : ''}`}
                >
                  <CategoryIcon icon={c.icon} className="h-6 w-6 text-brand-900" />
                  <span className="flex-1">{c.name}</span>
                  {c.children.length > 0 && <ChevronRight className="h-4 w-4 text-slate-400" />}
                </button>
              </li>
            ))}
          </ul>
          {root && (
            <ul className="border-t border-slate-200 md:border-t-0">
              <li className="px-5 py-3 text-xs font-bold uppercase text-slate-400 md:hidden">{root.name}</li>
              {root.children.map((s) => (
                <li key={s._id}>
                  <button onClick={() => onPick(root, s)} className="w-full px-5 py-4 text-left text-sm hover:bg-slate-50">{s.name}</button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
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

  const top = (
    <div className="sticky top-0 z-30 border-b border-slate-200 bg-white">
      <div className="container-x flex h-14 items-center gap-3">
        <button onClick={() => (step === 'form' && !editing ? setStep('category') : navigate(-1))} className="rounded-full p-2 hover:bg-slate-100" aria-label="Back"><ArrowLeft className="h-5 w-5" /></button>
        <Link to="/"><Logo /></Link>
      </div>
    </div>
  );

  if (done) {
    return (
      <>
        {top}
        <div className="mx-auto max-w-lg px-4 py-16 text-center">
          <CheckCircle2 className="mx-auto h-20 w-20 text-green-500" />
          <h1 className="mt-4 text-2xl font-black">{done.status === 'active' ? 'Congratulations! Your ad is live' : 'Your ad has been submitted'}</h1>
          <p className="mt-2 text-slate-600">{done.status === 'active' ? 'Buyers can now see and contact you.' : 'It will go live after a quick review by our team.'}</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Link to={`/item/${done._id}`} className="btn-primary px-6">Preview ad</Link>
            <Link to="/my-ads" className="btn-outline px-6">Go to My Ads</Link>
          </div>
        </div>
      </>
    );
  }

  if (step === 'loading' || !categories.length) return <>{top}<PageLoader /></>;
  if (step === 'category') return <>{top}<CategoryPicker categories={categories} onPick={(c, s) => { setCat(c); setSub(s); setAttrs({}); setStep('form'); }} /></>;

  return (
    <>
      {top}
      <form onSubmit={submit} className="mx-auto max-w-3xl px-4 py-8">
        <h1 className="mb-6 text-center text-2xl font-black uppercase text-slate-900">{editing ? 'Edit your ad' : 'Post your ad'}</h1>
        <div className="card divide-y divide-slate-200">
          <div className="flex items-center justify-between px-5 py-4">
            <div>
              <div className="text-xs font-bold uppercase text-slate-500">Selected category</div>
              <div className="mt-1 text-sm">{cat.name}{sub && <> / {sub.name}</>}</div>
            </div>
            {!editing && <button type="button" onClick={() => setStep('category')} className="text-sm font-bold text-brand-500 underline">Change</button>}
          </div>

          <section className="space-y-4 p-5">
            <h2 className="text-lg font-bold">Include some details</h2>
            {fields.map((f) => (
              <div key={f.key}>
                <label className="label">{f.label}{f.required && ' *'}</label>
                {f.type === 'select' ? (
                  <div className="flex flex-wrap gap-2">
                    {f.options.map((o) => (
                      <button type="button" key={o} onClick={() => setAttrs({ ...attrs, [f.key]: attrs[f.key] === o ? '' : o })} className={`chip ${attrs[f.key] === o ? 'border-brand-900 bg-brand-50 font-semibold text-brand-900' : ''}`}>{o}</button>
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
                <div className="flex gap-2">
                  {[['new', 'New'], ['used', 'Used']].map(([v, l]) => (
                    <button type="button" key={v} onClick={() => setForm({ ...form, condition: form.condition === v ? '' : v })} className={`chip ${form.condition === v ? 'border-brand-900 bg-brand-50 font-semibold text-brand-900' : ''}`}>{l}</button>
                  ))}
                </div>
              </div>
            )}
            <div>
              <label className="label">Ad title *</label>
              <input required minLength={5} maxLength={90} value={form.title} onChange={set('title')} className="input" placeholder="Mention the key features of your item (e.g. brand, model, age, type)" />
              <div className="mt-1 text-right text-xs text-slate-400">{form.title.length} / 90</div>
            </div>
            <div>
              <label className="label">Description *</label>
              <textarea required minLength={10} maxLength={4000} rows={5} value={form.description} onChange={set('description')} className="input" placeholder="Include condition, features and reason for selling" />
              <div className="mt-1 text-right text-xs text-slate-400">{form.description.length} / 4000</div>
            </div>
          </section>

          <section className="p-5">
            <h2 className="mb-4 text-lg font-bold">{isJob ? 'Set salary' : 'Set a price'}</h2>
            <label className="label">{isJob ? 'Salary (₹)' : 'Price (₹)'} *</label>
            <div className="flex overflow-hidden rounded-lg border border-slate-300 focus-within:border-brand-500">
              <span className="flex items-center border-r border-slate-200 bg-slate-50 px-3 font-semibold">₹</span>
              <input required inputMode="numeric" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value.replace(/\D/g, '') })} className="flex-1 px-3 py-2.5 text-sm outline-none" />
            </div>
            <label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={form.negotiable} onChange={set('negotiable')} className="h-4 w-4 accent-brand-900" />Price is negotiable</label>
          </section>

          <section className="p-5">
            <h2 className="mb-1 text-lg font-bold">Upload up to {MAX_IMAGES} photos</h2>
            <p className="mb-4 text-xs text-slate-500">The first photo is the cover. Click the star to make any photo the cover.</p>
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
              {images.map((src, i) => (
                <div key={src} className={`group relative aspect-square overflow-hidden rounded-lg border-2 ${i === 0 ? 'border-accent-500' : 'border-slate-200'}`}>
                  <img onError={imgFallback} src={imgUrl(src)} alt="" className="h-full w-full object-cover" />
                  {i === 0 && <span className="absolute bottom-0 inset-x-0 bg-accent-500 py-0.5 text-center text-[10px] font-bold uppercase text-white">Cover</span>}
                  <button type="button" onClick={() => setImages(images.filter((_, k) => k !== i))} className="absolute right-1 top-1 rounded-full bg-black/60 p-1 text-white" aria-label="Remove photo"><X className="h-3.5 w-3.5" /></button>
                  {i > 0 && <button type="button" onClick={() => makeCover(i)} className="absolute left-1 top-1 rounded-full bg-black/60 p-1 text-white" aria-label="Make cover"><Star className="h-3.5 w-3.5" /></button>}
                </div>
              ))}
              {images.length < MAX_IMAGES && (
                <button type="button" disabled={!!uploading} onClick={() => fileRef.current?.click()} className="flex aspect-square flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-slate-300 text-slate-500 hover:border-brand-500 hover:text-brand-500">
                  {uploading ? <><Spinner /><span className="text-xs">{uploading}%</span></> : <><Camera className="h-7 w-7" /><span className="text-xs font-semibold">Add photo</span></>}
                </button>
              )}
            </div>
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => addFiles(e.target.files)} />
          </section>

          <section className="grid gap-4 p-5 sm:grid-cols-2">
            <h2 className="text-lg font-bold sm:col-span-2">Confirm your location</h2>
            <div>
              <label className="label">State *</label>
              <select required value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value, city: '' })} className="input">
                <option value="">Select state</option>
                {Object.keys(STATES).map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="label">City *</label>
              <select required value={form.city} onChange={set('city')} className="input" disabled={!form.state}>
                <option value="">Select city</option>
                {(STATES[form.state] || []).concat(form.city && !(STATES[form.state] || []).includes(form.city) ? [form.city] : []).map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="label">Locality / Area</label>
              <input value={form.locality} onChange={set('locality')} maxLength={80} className="input" placeholder="e.g. Andheri West" />
            </div>
          </section>

          <section className="p-5">
            <h2 className="mb-3 text-lg font-bold">Review your details</h2>
            <div className="flex items-center gap-3">
              <Avatar user={user} size="h-14 w-14" />
              <div className="text-sm"><div className="font-bold">{user.name}</div><div className="text-slate-500">{user.phone ? `+91 ${user.phone}` : user.email}</div></div>
            </div>
          </section>

          <div className="p-5">
            <button disabled={busy || !!uploading} className="btn-primary w-full py-3 text-base sm:w-auto sm:px-12">{busy ? <Spinner /> : editing ? 'Save changes' : 'Post now'}</button>
          </div>
        </div>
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
