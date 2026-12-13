import { useEffect, useState } from 'react';
import { PartyPopper, Upload } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { imgUrl, upload } from '../api';
import { Loader, PageHead, Toggle } from '../components/ui';

const EFFECTS = [['confetti', '🎉 Confetti'], ['diwali', '🪔 Diwali lights & sparkles'], ['fireworks', '🎆 Fireworks'], ['holi', '🎨 Holi colours'], ['snow', '❄️ Snow (Christmas / New Year)'], ['hearts', '💖 Hearts (Valentine)'], ['balloons', '🎈 Balloons (Sale / Anniversary)']];

function ImagePick({ label, value, onChange, hint, wide }) {
  const [busy, setBusy] = useState(false);
  return (
    <div>
      <label className="label">{label}</label>
      <div className="flex items-center gap-3">
        <div className={`flex ${wide ? 'h-16 w-48' : 'h-20 w-20'} items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50`}>
          {value ? <img src={imgUrl(value)} alt="" className="max-h-full max-w-full object-contain" /> : <span className="text-xs text-slate-400">Default</span>}
        </div>
        <label className="btn-light cursor-pointer"><Upload className="h-4 w-4" />{busy ? 'Uploading…' : 'Upload'}
          <input type="file" accept="image/*" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; setBusy(true); try { onChange(await upload(f)); } catch (err) { toast.error(err.message); } finally { setBusy(false); } }} />
        </label>
        {value && <button onClick={() => onChange('')} className="text-sm text-red-600">Reset</button>}
      </div>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

export default function Appearance() {
  const [b, setB] = useState(null);
  const [f, setF] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { api.get('/admin/integrations').then(({ data }) => { setB(data.branding); setF({ ...data.festival, startAt: data.festival.startAt?.slice(0, 16) || '', endAt: data.festival.endAt?.slice(0, 16) || '' }); }).catch((e) => toast.error(e.message)); }, []);
  if (!b || !f) return <Loader />;
  const save = async (path, body, msg) => { setBusy(true); try { await api.put(path, body); toast.success(msg); } catch (e) { toast.error(e.message); } finally { setBusy(false); } };

  return (
    <>
      <PageHead title="Appearance" subtitle="Logo, app splash screen and festival animations for website and app" />
      <div className="grid max-w-6xl gap-6 xl:grid-cols-2">
        <div className="card space-y-5 p-6">
          <h3 className="text-lg font-bold">Brand & app splash</h3>
          <ImagePick wide label="Header logo (website & app)" value={b.logo} onChange={(v) => setB({ ...b, logo: v })} hint="Transparent PNG, about 600 × 160 px. Leave default to use the BuySellAdda logo." />
          <ImagePick label="Square icon" value={b.icon} onChange={(v) => setB({ ...b, icon: v })} hint="Shown next to the name in app headers and emails." />
          <ImagePick wide label="App splash image" value={b.splashImage} onChange={(v) => setB({ ...b, splashImage: v })} hint="Shown when the app opens (e.g. festival greeting). Portrait 1080 × 1920 works best." />
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">Splash background</label><input type="color" value={b.splashBg || '#ffffff'} onChange={(e) => setB({ ...b, splashBg: e.target.value })} className="h-11 w-full rounded-xl border border-slate-200" /></div>
            <div><label className="label">Splash duration (seconds)</label><input type="number" min={0} max={6} value={b.splashSeconds} onChange={(e) => setB({ ...b, splashSeconds: Number(e.target.value) })} className="input" /></div>
          </div>
          <div className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800">The launcher icon on the phone home screen is part of the APK (Android does not allow apps to change it remotely). Everything else here updates instantly without a new APK.</div>
          <button disabled={busy} onClick={() => save('/admin/branding', b, 'Branding saved')} className="btn-primary px-8">Save branding</button>
        </div>

        <div className="card space-y-5 p-6">
          <div className="flex items-center gap-2"><PartyPopper className="h-6 w-6 text-accent-500" /><h3 className="text-lg font-bold">Festival animation</h3></div>
          <Toggle checked={f.active} onChange={(v) => setF({ ...f, active: v })} label={<b>Show festival animation</b>} />
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="label">Festival name</label><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} className="input" placeholder="Diwali" /></div>
            <div><label className="label">Effect</label><select value={f.effect} onChange={(e) => setF({ ...f, effect: e.target.value })} className="input">{EFFECTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
          </div>
          <div><label className="label">Greeting message (top strip)</label><input value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} className="input" placeholder="Happy Diwali! Featured ads 50% off this week" /></div>
          <div><label className="label">Message link (optional)</label><input value={f.link} onChange={(e) => setF({ ...f, link: e.target.value })} className="input" placeholder="/packages" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">Start</label><input type="datetime-local" value={f.startAt} onChange={(e) => setF({ ...f, startAt: e.target.value })} className="input" /></div>
            <div><label className="label">End</label><input type="datetime-local" value={f.endAt} onChange={(e) => setF({ ...f, endAt: e.target.value })} className="input" /></div>
          </div>
          <div className="flex gap-6"><Toggle checked={f.web} onChange={(v) => setF({ ...f, web: v })} label="Website" /><Toggle checked={f.app} onChange={(v) => setF({ ...f, app: v })} label="App" /></div>
          <button disabled={busy} onClick={() => save('/admin/festival', { ...f, startAt: f.startAt || null, endAt: f.endAt || null }, 'Festival settings saved')} className="btn-primary px-8">Save festival</button>
        </div>
      </div>
    </>
  );
}
