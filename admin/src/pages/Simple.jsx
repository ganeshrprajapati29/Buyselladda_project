import { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2, Upload } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { imgUrl, money, upload } from '../api';
import { Empty, Loader, Modal, PageHead } from '../components/ui';

function useCrud(path) {
  const [items, setItems] = useState(null);
  const load = () => api.get(`/admin/${path}`).then(({ data }) => setItems(data.items)).catch((e) => toast.error(e.message));
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const save = async (item) => {
    if (item._id) await api.put(`/admin/${path}/${item._id}`, item);
    else await api.post(`/admin/${path}`, item);
    toast.success('Saved');
    load();
  };
  const del = async (item) => {
    if (!window.confirm('Delete this item?')) return;
    try { await api.delete(`/admin/${path}/${item._id}`); toast.success('Deleted'); load(); } catch (e) { toast.error(e.message); }
  };
  return { items, save, del };
}

function EditModal({ item, onClose, onSave, children }) {
  const [busy, setBusy] = useState(false);
  return (
    <Modal open={!!item} onClose={onClose} title={item?._id ? 'Edit' : 'Create'}>
      <form onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        try { await onSave(); onClose(); } catch (err) { toast.error(err.message); } finally { setBusy(false); }
      }} className="space-y-3">
        {children}
        <button disabled={busy} className="btn-primary w-full">{busy ? 'Saving…' : 'Save'}</button>
      </form>
    </Modal>
  );
}

export function Packages() {
  const { items, save, del } = useCrud('packages');
  const [edit, setEdit] = useState(null);
  const set = (k) => (e) => setEdit({ ...edit, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  return (
    <>
      <PageHead title="Featured packages"><button onClick={() => setEdit({ name: '', description: '', price: '', durationDays: 7, isActive: true })} className="btn-primary"><Plus className="h-4 w-4" />New package</button></PageHead>
      {!items ? <Loader /> : !items.length ? <div className="card"><Empty /></div> : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((p) => (
            <div key={p._id} className="card p-5">
              <div className="flex items-start justify-between">
                <div><div className="font-bold">{p.name}</div><div className="text-sm text-slate-500">{p.durationDays} days</div></div>
                <div className="text-2xl font-black">{money(p.price)}</div>
              </div>
              <p className="mt-2 text-sm text-slate-600">{p.description}</p>
              <div className="mt-4 flex items-center gap-2">
                <span className={`text-xs font-bold ${p.isActive ? 'text-green-600' : 'text-slate-400'}`}>{p.isActive ? 'ACTIVE' : 'DISABLED'}</span>
                <button onClick={() => setEdit(p)} className="ml-auto rounded-lg p-2 hover:bg-slate-100" aria-label="Edit"><Pencil className="h-4 w-4" /></button>
                <button onClick={() => del(p)} className="rounded-lg p-2 text-red-600 hover:bg-red-50" aria-label="Delete"><Trash2 className="h-4 w-4" /></button>
              </div>
            </div>
          ))}
        </div>
      )}
      <EditModal item={edit} onClose={() => setEdit(null)} onSave={() => save({ ...edit, price: Number(edit.price), durationDays: Number(edit.durationDays) })}>
        {edit && <>
          <div><label className="label">Name</label><input required value={edit.name} onChange={set('name')} className="input" /></div>
          <div><label className="label">Description</label><input value={edit.description} onChange={set('description')} className="input" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">Price (₹)</label><input required type="number" min={0} value={edit.price} onChange={set('price')} className="input" /></div>
            <div><label className="label">Duration (days)</label><input required type="number" min={1} value={edit.durationDays} onChange={set('durationDays')} className="input" /></div>
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={edit.isActive} onChange={set('isActive')} />Active</label>
        </>}
      </EditModal>
    </>
  );
}

export function Banners() {
  const { items, save, del } = useCrud('banners');
  const [edit, setEdit] = useState(null);
  const [uploading, setUploading] = useState(false);
  const set = (k) => (e) => setEdit({ ...edit, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const onFile = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setUploading(true);
    try { setEdit({ ...edit, image: await upload(f) }); } catch (err) { toast.error(err.message); } finally { setUploading(false); }
  };
  return (
    <>
      <PageHead title="Homepage banners"><button onClick={() => setEdit({ title: '', image: '', link: '', order: 0, isActive: true })} className="btn-primary"><Plus className="h-4 w-4" />New banner</button></PageHead>
      <p className="mb-4 text-sm text-slate-500">Recommended size: 1600 × 400 px. If there are no active banners the website shows its default hero.</p>
      {!items ? <Loader /> : !items.length ? <div className="card"><Empty text="No banners yet" /></div> : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((b) => (
            <div key={b._id} className="card overflow-hidden">
              <img src={imgUrl(b.image)} alt="" className="aspect-[4/1] w-full object-cover" />
              <div className="flex items-center gap-2 p-3 text-sm">
                <span className="font-semibold">{b.title || 'Untitled'}</span>
                <span className={`text-xs font-bold ${b.isActive ? 'text-green-600' : 'text-slate-400'}`}>{b.isActive ? 'ACTIVE' : 'HIDDEN'}</span>
                <button onClick={() => setEdit(b)} className="ml-auto rounded-lg p-2 hover:bg-slate-100" aria-label="Edit"><Pencil className="h-4 w-4" /></button>
                <button onClick={() => del(b)} className="rounded-lg p-2 text-red-600 hover:bg-red-50" aria-label="Delete"><Trash2 className="h-4 w-4" /></button>
              </div>
            </div>
          ))}
        </div>
      )}
      <EditModal item={edit} onClose={() => setEdit(null)} onSave={() => { if (!edit.image) throw new Error('Please upload an image'); return save({ ...edit, order: Number(edit.order) }); }}>
        {edit && <>
          {edit.image && <img src={imgUrl(edit.image)} alt="" className="aspect-[4/1] w-full rounded-lg object-cover" />}
          <label className="btn-light w-full cursor-pointer"><Upload className="h-4 w-4" />{uploading ? 'Uploading…' : 'Upload image'}<input type="file" accept="image/*" hidden onChange={onFile} /></label>
          <div><label className="label">Title</label><input value={edit.title} onChange={set('title')} className="input" /></div>
          <div><label className="label">Link (optional)</label><input value={edit.link} onChange={set('link')} className="input" placeholder="/category/cars" /></div>
          <div><label className="label">Order</label><input type="number" value={edit.order} onChange={set('order')} className="input" /></div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={edit.isActive} onChange={set('isActive')} />Active</label>
        </>}
      </EditModal>
    </>
  );
}
