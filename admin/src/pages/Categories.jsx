import { useEffect, useState } from 'react';
import { ChevronDown, ChevronRight, Pencil, Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { imgUrl, upload } from '../api';
import { Loader, Modal, PageHead } from '../components/ui';

const ICONS = ['car', 'home', 'smartphone', 'briefcase', 'bike', 'tv', 'truck', 'sofa', 'shirt', 'book', 'dog', 'wrench'];
const blank = { name: '', slug: '', icon: '', parent: '', order: 0, isActive: true, fields: [], freeAdLimit: '' };

function FieldsEditor({ fields, onChange }) {
  const set = (i, k, v) => onChange(fields.map((f, j) => (j === i ? { ...f, [k]: v } : f)));
  return (
    <div className="space-y-3">
      {fields.map((f, i) => (
        <div key={i} className="rounded-lg border border-slate-200 p-3">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <input value={f.label} onChange={(e) => set(i, 'label', e.target.value)} placeholder="Label (e.g. Brand)" className="input sm:col-span-2" />
            <input value={f.key} onChange={(e) => set(i, 'key', e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '_'))} placeholder="key" className="input" />
            <select value={f.type} onChange={(e) => set(i, 'type', e.target.value)} className="input"><option value="text">Text</option><option value="number">Number</option><option value="select">Options</option></select>
          </div>
          {f.type === 'select' && <input value={(f.options || []).join(', ')} onChange={(e) => set(i, 'options', e.target.value.split(',').map((s) => s.trim()).filter(Boolean))} placeholder="Options, comma separated" className="input mt-2" />}
          <div className="mt-2 flex items-center gap-4 text-sm">
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={!!f.required} onChange={(e) => set(i, 'required', e.target.checked)} />Required</label>
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={f.filterable !== false} onChange={(e) => set(i, 'filterable', e.target.checked)} />Show as filter</label>
            <button type="button" onClick={() => onChange(fields.filter((_, j) => j !== i))} className="ml-auto text-red-600 hover:underline">Remove</button>
          </div>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...fields, { key: '', label: '', type: 'text', options: [], required: false, filterable: true }])} className="btn-light w-full"><Plus className="h-4 w-4" />Add field</button>
    </div>
  );
}

export default function Categories() {
  const [cats, setCats] = useState(null);
  const [edit, setEdit] = useState(null);
  const [open, setOpen] = useState({});
  const [busy, setBusy] = useState(false);

  const load = () => api.get('/admin/categories').then(({ data }) => setCats(data.categories)).catch((e) => toast.error(e.message));
  useEffect(() => { load(); }, []);

  const save = async (e) => {
    e.preventDefault();
    const bad = edit.fields.find((f) => !f.key || !f.label);
    if (bad) return toast.error('Every field needs a label and key');
    setBusy(true);
    const body = { ...edit, parent: edit.parent || null, order: Number(edit.order) || 0, freeAdLimit: edit.freeAdLimit === '' || edit.freeAdLimit == null ? null : Number(edit.freeAdLimit) };
    try {
      if (edit._id) await api.put(`/admin/categories/${edit._id}`, body);
      else await api.post('/admin/categories', body);
      toast.success('Saved');
      setEdit(null);
      load();
    } catch (err) { toast.error(err.message); } finally { setBusy(false); }
  };

  const del = async (c) => {
    if (!window.confirm(`Delete ${c.name}?`)) return;
    try { await api.delete(`/admin/categories/${c._id}`); toast.success('Deleted'); load(); } catch (e) { toast.error(e.message); }
  };

  if (!cats) return <Loader />;
  const roots = cats.filter((c) => !c.parent);
  const row = (c, child) => (
    <div key={c._id} className={`flex items-center gap-3 px-4 py-3 ${child ? 'pl-12 bg-slate-50/60' : ''}`}>
      {!child && <button onClick={() => setOpen({ ...open, [c._id]: !open[c._id] })} className="text-slate-400">{open[c._id] ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}</button>}
      {!child && (c.iconImage ? <img src={imgUrl(c.iconImage)} alt="" className="h-9 w-9 rounded-md bg-slate-100 object-contain p-1" /> : <div className="h-9 w-9 rounded-md bg-slate-100" />)}
      {!child && (c.image ? <img src={imgUrl(c.image)} alt="" className="h-9 w-12 rounded-md object-cover" /> : <div className="h-9 w-12 rounded-md bg-slate-100" />)}
      <div className="flex-1">
        <span className={child ? 'text-sm' : 'font-semibold'}>{c.name}</span>
        <span className="ml-2 text-xs text-slate-400">/{c.slug}</span>
        {!c.isActive && <span className="ml-2 rounded bg-slate-200 px-1.5 text-[10px] font-bold">HIDDEN</span>}
        {c.fields?.length > 0 && <span className="ml-2 text-xs text-brand-500">{c.fields.length} fields</span>}
        <span className="ml-2 text-xs text-slate-400">{c.adCount || 0} ads</span>
        {c.freeAdLimit != null && <span className="ml-2 rounded bg-amber-50 px-1.5 text-[10px] font-bold text-amber-700">{c.freeAdLimit} free/mo</span>}
      </div>
      {!child && <button onClick={() => setEdit({ ...blank, parent: c._id })} className="btn-light px-2 py-1 text-xs"><Plus className="h-3.5 w-3.5" />Sub</button>}
      <button onClick={() => setEdit({ ...blank, ...c, parent: c.parent || '' })} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Edit"><Pencil className="h-4 w-4" /></button>
      <button onClick={() => del(c)} className="rounded-lg p-2 text-red-600 hover:bg-red-50" aria-label="Delete"><Trash2 className="h-4 w-4" /></button>
    </div>
  );

  return (
    <>
      <PageHead title="Categories & fields" subtitle="Categories, sub categories, custom form fields and free ad limits"><button onClick={() => setEdit({ ...blank })} className="btn-primary"><Plus className="h-4 w-4" />New category</button></PageHead>
      <div className="card divide-y">
        {roots.map((r) => (
          <div key={r._id}>
            {row(r)}
            {open[r._id] && <div className="divide-y border-t">{cats.filter((c) => String(c.parent) === String(r._id)).map((c) => row(c, true))}</div>}
          </div>
        ))}
      </div>

      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?._id ? 'Edit category' : 'New category'} wide>
        {edit && (
          <form onSubmit={save} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div><label className="label">Name *</label><input required value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} className="input" /></div>
              <div><label className="label">Slug (auto if empty)</label><input value={edit.slug} onChange={(e) => setEdit({ ...edit, slug: e.target.value })} className="input" /></div>
              <div>
                <label className="label">Parent</label>
                <select value={edit.parent} onChange={(e) => setEdit({ ...edit, parent: e.target.value })} className="input">
                  <option value="">— Main category —</option>
                  {roots.filter((r) => r._id !== edit._id).map((r) => <option key={r._id} value={r._id}>{r.name}</option>)}
                </select>
              </div>
              {!edit.parent && (
                <div><label className="label">Icon</label><select value={edit.icon} onChange={(e) => setEdit({ ...edit, icon: e.target.value })} className="input"><option value="">default</option>{ICONS.map((i) => <option key={i}>{i}</option>)}</select></div>
              )}
              <div><label className="label">Order</label><input type="number" value={edit.order} onChange={(e) => setEdit({ ...edit, order: e.target.value })} className="input" /></div>
              {!edit.parent && <div className="sm:col-span-2"><label className="label">Category photo (shown on website & app)</label>
                <div className="flex items-center gap-3">{edit.image && <img src={imgUrl(edit.image)} alt="" className="h-16 w-24 rounded-lg object-cover" />}
                  <label className="btn-light cursor-pointer">Upload photo<input type="file" accept="image/*" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; try { setEdit({ ...edit, image: await upload(f) }); } catch (err) { toast.error(err.message); } }} /></label>
                  {edit.image && <button type="button" onClick={() => setEdit({ ...edit, image: '' })} className="text-sm text-red-600">Remove</button>}
                </div></div>}
              {!edit.parent && <div className="sm:col-span-2"><label className="label">3D icon (transparent PNG, shown in category tiles & menu)</label>
                <div className="flex items-center gap-3">{edit.iconImage ? <img src={imgUrl(edit.iconImage)} alt="" className="h-16 w-16 rounded-xl bg-slate-100 object-contain p-2" /> : <div className="h-16 w-16 rounded-xl bg-slate-100" />}
                  <label className="btn-light cursor-pointer">Upload icon<input type="file" accept="image/png,image/webp,image/svg+xml,image/*" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; try { setEdit({ ...edit, iconImage: await upload(f) }); } catch (err) { toast.error(err.message); } }} /></label>
                  {edit.iconImage && <button type="button" onClick={() => setEdit({ ...edit, iconImage: '' })} className="text-sm text-red-600">Remove</button>}
                </div></div>}
              {!edit.parent && <div><label className="label">Free ads / 30 days (empty = global)</label><input type="number" min={0} value={edit.freeAdLimit ?? ''} onChange={(e) => setEdit({ ...edit, freeAdLimit: e.target.value })} className="input" /></div>}
              <label className="flex items-center gap-2 self-end pb-2 text-sm"><input type="checkbox" checked={edit.isActive} onChange={(e) => setEdit({ ...edit, isActive: e.target.checked })} />Visible on website</label>
            </div>
            <div>
              <h4 className="mb-2 font-bold">Custom fields</h4>
              <p className="mb-3 text-xs text-slate-500">Shown on the post-ad form and as filters. Sub categories also inherit their parent's fields.</p>
              <FieldsEditor fields={edit.fields || []} onChange={(fields) => setEdit({ ...edit, fields })} />
            </div>
            <button disabled={busy} className="btn-primary w-full">{busy ? 'Saving…' : 'Save category'}</button>
          </form>
        )}
      </Modal>
    </>
  );
}
