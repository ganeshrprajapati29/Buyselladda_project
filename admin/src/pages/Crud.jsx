import { useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, Trash2, Upload } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { imgUrl, money, upload } from '../api';
import { Badge, Empty, Loader, Modal, PageHead, SearchInput, Toggle } from '../components/ui';

// Field types: text, textarea, number, bool, select, list (comma separated), image, categories
const CONFIG = {
  packages: {
    title: 'Packages & plans', subtitle: 'Premium products users can buy: Featured, Boost, Bundles and Extra ads',
    blank: { name: '', description: '', type: 'featured', price: 99, mrp: 0, durationDays: 7, boostCount: 0, boostEveryDays: 1, adSlots: 0, features: [], badge: '', isPopular: false, order: 0, isActive: true, categories: [] },
    fields: [
      ['name', 'Name', 'text', { required: true }], ['type', 'Type', 'select', { options: [['featured', 'Featured (top of results)'], ['boost', 'Boost to top'], ['bundle', 'Bundle (featured + boost)'], ['ad_slots', 'Extra ads (post more)']] }],
      ['description', 'Short description', 'text'], ['price', 'Price (₹, before GST)', 'number', { required: true }], ['mrp', 'MRP (₹, strike-through)', 'number'],
      ['durationDays', 'Validity (days)', 'number'], ['boostCount', 'Number of boosts', 'number', { show: (f) => ['boost', 'bundle'].includes(f.type) }],
      ['boostEveryDays', 'Boost every (days)', 'number', { show: (f) => ['boost', 'bundle'].includes(f.type) }], ['adSlots', 'Extra ads', 'number', { show: (f) => f.type === 'ad_slots' }],
      ['categories', 'Only for categories (empty = all)', 'categories'], ['features', 'Features (comma separated)', 'list'], ['badge', 'Badge text', 'text'],
      ['order', 'Sort order', 'number'], ['isPopular', 'Highlight as popular', 'bool'], ['isActive', 'Active', 'bool'],
    ],
    columns: [['Name', (p) => <div><div className="font-semibold">{p.name}</div><div className="text-xs text-slate-500">{p.description}</div></div>], ['Type', (p) => <Badge s={p.type} />], ['Price', (p) => <span className="font-bold">{money(p.price)}{p.mrp > p.price && <span className="ml-1 text-xs text-slate-400 line-through">{money(p.mrp)}</span>}</span>], ['Validity', (p) => `${p.durationDays} days`], ['Details', (p) => (p.type === 'ad_slots' ? `${p.adSlots} ads` : p.boostCount ? `${p.boostCount} boosts` : '-')], ['Status', (p) => (p.isActive ? <Badge s="active">Active</Badge> : <Badge s="inactive">Hidden</Badge>)]],
  },
  locations: {
    title: 'Locations', subtitle: 'States and cities shown in location pickers. Popular cities appear first.', search: true,
    blank: { state: '', city: '', isPopular: false, isActive: true },
    fields: [['state', 'State', 'text', { required: true }], ['city', 'City', 'text', { required: true }], ['isPopular', 'Popular city', 'bool'], ['isActive', 'Active', 'bool']],
    columns: [['City', (l) => <span className="font-semibold">{l.city}</span>], ['State', (l) => l.state], ['Ads', (l) => l.adCount || 0], ['Popular', (l) => (l.isPopular ? <Badge s="featured">Popular</Badge> : '-')], ['Status', (l) => (l.isActive ? <Badge s="active">Active</Badge> : <Badge s="inactive">Hidden</Badge>)]],
  },
  banners: {
    title: 'Banners & ads', subtitle: 'Animated, clickable banners and sponsored ads for website and app. Each placement becomes a carousel.', search: true,
    blank: { title: '', subtitle: '', buttonText: '', image: '', mobileImage: '', link: '', placement: 'home_hero', platform: 'both', animation: 'slide', isSponsored: false, startAt: '', endAt: '', order: 0, isActive: true },
    fields: [
      ['image', 'Banner image (wide, 1600 × 400)', 'image', { required: true }], ['mobileImage', 'Phone / app image (optional, 1200 × 600)', 'image'],
      ['placement', 'Where to show', 'select', { options: [['home_hero', 'Home – top carousel'], ['home_middle', 'Home – middle'], ['home_bottom', 'Home – bottom'], ['listing_top', 'Search results – top'], ['ad_detail', 'Ad page'], ['popup', 'Popup when site/app opens']] }],
      ['platform', 'Show on', 'select', { options: [['both', 'Website + App'], ['web', 'Website only'], ['app', 'App only']] }],
      ['animation', 'Animation', 'select', { options: [['slide', 'Slide'], ['fade', 'Fade'], ['zoom', 'Zoom in'], ['kenburns', 'Ken Burns (slow pan)']] }],
      ['link', 'Click link (/category/cars, /item/…, https://…)', 'text'], ['title', 'Title (optional overlay text)', 'text'], ['subtitle', 'Subtitle', 'text'], ['buttonText', 'Button text', 'text'],
      ['startAt', 'Start (optional)', 'datetime'], ['endAt', 'End (optional)', 'datetime'], ['order', 'Order', 'number'],
      ['isSponsored', 'Mark as "Sponsored" ad', 'bool'], ['isActive', 'Active', 'bool'],
    ],
    columns: [['Banner', (b) => <img src={imgUrl(b.image)} alt="" className="h-14 w-48 rounded-lg object-cover" />], ['Placement', (b) => <div><div className="font-semibold">{b.placement.replace('_', ' ')}</div><div className="text-xs text-slate-500">{b.platform === 'both' ? 'Web + App' : b.platform} · {b.animation}</div></div>], ['Title', (b) => <div>{b.title || '-'}{b.isSponsored && <span className="ml-1 rounded bg-amber-100 px-1.5 text-[10px] font-bold text-amber-700">SPONSORED</span>}</div>], ['Stats', (b) => <span className="text-xs">{b.impressions || 0} views · {b.clicks || 0} clicks{b.impressions ? ` · ${(((b.clicks || 0) / b.impressions) * 100).toFixed(1)}% CTR` : ''}</span>], ['Schedule', (b) => <span className="text-xs">{b.startAt ? new Date(b.startAt).toLocaleDateString('en-IN') : 'Now'} → {b.endAt ? new Date(b.endAt).toLocaleDateString('en-IN') : 'Always'}</span>], ['Status', (b) => (b.isActive ? <Badge s="active">Active</Badge> : <Badge s="inactive">Hidden</Badge>)]],
  },
  pages: {
    title: 'CMS pages', subtitle: 'About, Terms, Privacy and other pages. Leave a blank line between paragraphs.',
    blank: { slug: '', title: '', content: '', showInFooter: true, isPublished: true },
    fields: [['title', 'Title', 'text', { required: true }], ['slug', 'URL slug (e.g. about)', 'text', { required: true }], ['content', 'Content', 'textarea', { rows: 14 }], ['showInFooter', 'Show link in footer', 'bool'], ['isPublished', 'Published', 'bool']],
    columns: [['Title', (p) => <span className="font-semibold">{p.title}</span>], ['URL', (p) => <a href={`/page/${p.slug}`} target="_blank" rel="noreferrer" className="text-brand-900 hover:underline">/page/{p.slug}</a>], ['Footer', (p) => (p.showInFooter ? 'Yes' : 'No')], ['Status', (p) => (p.isPublished ? <Badge s="active">Published</Badge> : <Badge s="inactive">Draft</Badge>)]],
  },
  faqs: {
    title: 'FAQs', subtitle: 'Questions shown in the Help center',
    blank: { question: '', answer: '', group: 'General', order: 0, isActive: true },
    fields: [['question', 'Question', 'text', { required: true }], ['answer', 'Answer', 'textarea', { rows: 5, required: true }], ['group', 'Group (e.g. Selling, Buying, Payments)', 'text'], ['order', 'Order', 'number'], ['isActive', 'Active', 'bool']],
    columns: [['Question', (f) => <div className="max-w-xl"><div className="font-semibold">{f.question}</div><div className="truncate text-xs text-slate-500">{f.answer}</div></div>], ['Group', (f) => f.group], ['Order', (f) => f.order], ['Status', (f) => (f.isActive ? <Badge s="active">Active</Badge> : <Badge s="inactive">Hidden</Badge>)]],
  },
};

export default function Crud({ kind }) {
  const cfg = CONFIG[kind];
  const [items, setItems] = useState(null);
  const [edit, setEdit] = useState(null);
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState('');
  const [cats, setCats] = useState([]);
  const [uploading, setUploading] = useState(false);

  const load = () => api.get(`/admin/${kind}`).then(({ data }) => setItems(data.items)).catch((e) => toast.error(e.message));
  useEffect(() => { setItems(null); load(); }, [kind]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (cfg.fields.some((f) => f[2] === 'categories')) api.get('/admin/categories').then(({ data }) => setCats(data.categories.filter((c) => !c.parent))).catch(() => {}); }, [kind]); // eslint-disable-line react-hooks/exhaustive-deps

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s || !items) return items;
    return items.filter((x) => JSON.stringify(x).toLowerCase().includes(s));
  }, [items, q]);

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const body = { ...edit };
      for (const [k, , t] of cfg.fields) if (t === 'number') body[k] = Number(body[k]) || 0;
      if (body._id) await api.put(`/admin/${kind}/${body._id}`, body);
      else await api.post(`/admin/${kind}`, body);
      toast.success('Saved');
      setEdit(null);
      load();
    } catch (err) { toast.error(err.message); } finally { setBusy(false); }
  };
  const del = async (it) => {
    if (!window.confirm('Delete this item?')) return;
    try { await api.delete(`/admin/${kind}/${it._id}`); toast.success('Deleted'); load(); } catch (e) { toast.error(e.message); }
  };
  const set = (k, v) => setEdit((x) => ({ ...x, [k]: v }));

  const field = ([k, label, t, opt = {}]) => {
    if (opt.show && !opt.show(edit)) return null;
    const v = edit[k];
    if (t === 'bool') return <Toggle key={k} checked={!!v} onChange={(x) => set(k, x)} label={label} />;
    return (
      <div key={k} className={t === 'textarea' || t === 'image' || t === 'categories' || t === 'list' ? 'sm:col-span-2' : ''}>
        <label className="label">{label}{opt.required && ' *'}</label>
        {t === 'textarea' ? <textarea required={opt.required} rows={opt.rows || 4} value={v || ''} onChange={(e) => set(k, e.target.value)} className="input font-[inherit]" />
          : t === 'select' ? <select value={v} onChange={(e) => set(k, e.target.value)} className="input">{opt.options.map(([a, b]) => <option key={a} value={a}>{b}</option>)}</select>
          : t === 'datetime' ? <input type="datetime-local" value={v ? String(v).slice(0, 16) : ''} onChange={(e) => set(k, e.target.value || null)} className="input" />
          : t === 'list' ? <input value={(v || []).join(', ')} onChange={(e) => set(k, e.target.value.split(',').map((s) => s.trim()).filter(Boolean))} className="input" />
          : t === 'categories' ? (
            <div className="flex flex-wrap gap-1.5">
              {cats.map((c) => { const on = (v || []).some((x) => (x._id || x) === c._id); return <button type="button" key={c._id} onClick={() => set(k, on ? v.filter((x) => (x._id || x) !== c._id) : [...(v || []), c._id])} className={`rounded-full px-3 py-1 text-xs font-semibold ${on ? 'bg-brand-900 text-white' : 'bg-slate-100'}`}>{c.name}</button>; })}
            </div>
          ) : t === 'image' ? (
            <div className="space-y-2">
              {v && <img src={imgUrl(v)} alt="" className="aspect-[4/1] w-full rounded-xl object-cover" />}
              <label className="btn-light w-full cursor-pointer"><Upload className="h-4 w-4" />{uploading ? 'Uploading…' : 'Upload image'}
                <input type="file" accept="image/*" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; setUploading(true); try { set(k, await upload(f)); } catch (err) { toast.error(err.message); } finally { setUploading(false); } }} />
              </label>
            </div>
          ) : <input required={opt.required} type={t === 'number' ? 'number' : 'text'} value={v ?? ''} onChange={(e) => set(k, e.target.value)} className="input" />}
      </div>
    );
  };

  return (
    <>
      <PageHead title={cfg.title} subtitle={cfg.subtitle}>
        {cfg.search && <SearchInput value={q} onChange={setQ} placeholder="Search" />}
        <button onClick={() => setEdit({ ...cfg.blank })} className="btn-primary"><Plus className="h-4 w-4" />Add new</button>
      </PageHead>
      <div className="card overflow-x-auto">
        {!list ? <Loader /> : !list.length ? <Empty /> : (
          <table className="w-full min-w-[700px]">
            <thead><tr>{cfg.columns.map(([h]) => <th key={h} className="th">{h}</th>)}<th className="th text-right">Actions</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {list.map((it) => (
                <tr key={it._id} className="hover:bg-slate-50">
                  {cfg.columns.map(([h, r]) => <td key={h} className="td">{r(it)}</td>)}
                  <td className="td"><div className="flex justify-end gap-0.5">
                    <button onClick={() => setEdit({ ...cfg.blank, ...it })} className="rounded-lg p-2 text-slate-600 hover:bg-slate-100" aria-label="Edit"><Pencil className="h-4 w-4" /></button>
                    <button onClick={() => del(it)} className="rounded-lg p-2 text-red-600 hover:bg-red-50" aria-label="Delete"><Trash2 className="h-4 w-4" /></button>
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {list && list.length > 0 && <div className="border-t border-slate-100 px-4 py-3 text-xs text-slate-500">{list.length} records</div>}
      </div>
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?._id ? 'Edit' : 'Add new'} wide>
        {edit && (
          <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
            {cfg.fields.map(field)}
            <button disabled={busy || uploading} className="btn-primary sm:col-span-2">{busy ? 'Saving…' : 'Save'}</button>
          </form>
        )}
      </Modal>
    </>
  );
}
