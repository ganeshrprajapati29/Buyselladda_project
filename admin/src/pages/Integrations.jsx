import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Bell, CheckCircle2, Mail, MapPin, MessageSquare, Plus, RefreshCw, Send, Trash2, Upload, XCircle, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { dateTime } from '../api';
import { Loader, Modal, PageHead, Tabs, Toggle } from '../components/ui';

export function Status({ status, message }) {
  const ok = status === 'connected';
  const none = !status || status === 'not_configured' || status === 'unchecked';
  return (
    <div className={`flex items-start gap-2 rounded-xl px-3 py-2 text-sm font-medium ${ok ? 'bg-green-50 text-green-700' : none ? 'bg-slate-100 text-slate-600' : 'bg-red-50 text-red-700'}`}>
      {ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : none ? <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> : <XCircle className="mt-0.5 h-4 w-4 shrink-0" />}
      <span><b>{ok ? 'Connected' : none ? 'Not configured' : 'Not connected'}</b>{message ? ` — ${message}` : ''}</span>
    </div>
  );
}

function Field({ label, hint, children }) {
  return <div><label className="label">{label}</label>{children}{hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}</div>;
}

function JsonUpload({ label, hint, onJson, busy }) {
  const ref = useRef(null);
  const [text, setText] = useState('');
  return (
    <div className="space-y-2">
      <label className="label">{label}</label>
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={busy} onClick={() => ref.current?.click()} className="btn-light"><Upload className="h-4 w-4" />Upload .json file</button>
        <input ref={ref} type="file" accept=".json,application/json,.js,.txt" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (f) onJson(await f.text()); e.target.value = ''; }} />
      </div>
      <textarea rows={4} value={text} onChange={(e) => setText(e.target.value)} className="input font-mono text-xs" placeholder="…or paste the content here" />
      {text.trim() && <button type="button" disabled={busy} onClick={() => onJson(text)} className="btn-primary">Save pasted content</button>}
      {hint && <p className="text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

export default function Integrations() {
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') || 'sms';
  const [d, setD] = useState(null);
  const [busy, setBusy] = useState(false);
  const [sms, setSms] = useState(null);
  const [testPhone, setTestPhone] = useState('');
  const [pushUser, setPushUser] = useState('');
  const [vapid, setVapid] = useState('');
  const [maps, setMaps] = useState({ apiKey: '', enabled: false });
  const [acc, setAcc] = useState(null);
  const [testTo, setTestTo] = useState('');

  const apply = (data) => { setD(data); setSms(data.sms); setMaps({ apiKey: data.maps.apiKey, enabled: data.maps.enabled }); };
  useEffect(() => { api.get('/admin/integrations').then(({ data }) => apply(data)).catch((e) => toast.error(e.message)); }, []);
  if (!d || !sms) return <Loader />;

  const run = async (fn, okMsg) => {
    setBusy(true);
    try { const r = await fn(); if (r?.data?.sms) apply(r.data); toast.success(r?.data?.message || okMsg || 'Saved'); } catch (e) { toast.error(e.message); } finally { setBusy(false); }
  };
  const fb = d.firebase;

  return (
    <>
      <PageHead title="Integrations" subtitle="Connect OTP SMS, push notifications, Google Maps and email. Status updates as soon as you save." />
      <Tabs tabs={[['sms', 'OTP / SMS'], ['firebase', 'Push (Firebase)'], ['maps', 'Google Maps'], ['email', 'Email accounts']]} value={tab} onChange={(v) => setParams({ tab: v })} />

      {tab === 'sms' && (
        <div className="card max-w-4xl space-y-5 p-6">
          <div className="flex items-center gap-3"><MessageSquare className="h-6 w-6 text-brand-900" /><h3 className="text-lg font-bold">OTP SMS provider</h3></div>
          <Status status={d.sms.status} message={d.sms.statusMessage} />
          <div className="grid gap-3 sm:grid-cols-3">
            {[['none', 'Test mode', 'OTP shown on screen'], ['fast2sms', 'Fast2SMS', 'DLT / OTP route'], ['msg91', 'MSG91', 'OTP API']].map(([v, l, h]) => (
              <button key={v} onClick={() => setSms({ ...sms, provider: v })} className={`rounded-2xl border-2 p-4 text-left ${sms.provider === v ? 'border-brand-900 bg-brand-50' : 'border-slate-200'}`}><div className="font-bold">{l}</div><div className="text-xs text-slate-500">{h}</div></button>
            ))}
          </div>
          {sms.provider === 'fast2sms' && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Fast2SMS API key (authorization)" hint="Fast2SMS dashboard → Dev API"><input type="password" value={sms.fast2smsApiKey} onFocus={() => sms.fast2smsApiKey === '••••••••' && setSms({ ...sms, fast2smsApiKey: '' })} onChange={(e) => setSms({ ...sms, fast2smsApiKey: e.target.value })} className="input font-mono" /></Field>
              <Field label="Route"><select value={sms.fast2smsRoute} onChange={(e) => setSms({ ...sms, fast2smsRoute: e.target.value })} className="input"><option value="dlt">DLT (sender ID + template)</option><option value="otp">OTP route (no DLT)</option></select></Field>
              {sms.fast2smsRoute === 'dlt' && <>
                <Field label="Sender ID" hint="e.g. CITGDN"><input value={sms.fast2smsSenderId} onChange={(e) => setSms({ ...sms, fast2smsSenderId: e.target.value.toUpperCase() })} className="input font-mono" /></Field>
                <Field label="DLT template / message ID" hint="e.g. 199510 — template must contain {#var#} for the OTP"><input value={sms.fast2smsTemplateId} onChange={(e) => setSms({ ...sms, fast2smsTemplateId: e.target.value })} className="input font-mono" /></Field>
              </>}
            </div>
          )}
          {sms.provider === 'msg91' && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="MSG91 auth key"><input type="password" value={sms.msg91AuthKey} onFocus={() => sms.msg91AuthKey === '••••••••' && setSms({ ...sms, msg91AuthKey: '' })} onChange={(e) => setSms({ ...sms, msg91AuthKey: e.target.value })} className="input font-mono" /></Field>
              <Field label="MSG91 template ID"><input value={sms.msg91TemplateId} onChange={(e) => setSms({ ...sms, msg91TemplateId: e.target.value })} className="input font-mono" /></Field>
            </div>
          )}
          <Field label="OTP valid for (minutes)"><input type="number" min={2} max={30} value={sms.otpExpiryMinutes} onChange={(e) => setSms({ ...sms, otpExpiryMinutes: Number(e.target.value) })} className="input w-32" /></Field>
          <div className="flex flex-wrap items-end gap-2">
            <button disabled={busy} onClick={() => run(() => api.put('/admin/integrations/sms', sms), 'SMS settings saved')} className="btn-primary px-8">Save & check connection</button>
            <input value={testPhone} onChange={(e) => setTestPhone(e.target.value)} className="input w-48" placeholder="Mobile for test SMS" />
            <button disabled={busy || sms.provider === 'none'} onClick={() => run(() => api.post('/admin/integrations/sms/test', { phone: testPhone }))} className="btn-light"><Send className="h-4 w-4" />Send test OTP</button>
          </div>
          <p className="text-xs text-slate-500">Used for login with OTP, registration and forgot password on website and app. OTPs expire automatically, can be re-sent after 30 seconds and are locked after 5 wrong tries.</p>
        </div>
      )}

      {tab === 'firebase' && (
        <div className="grid max-w-6xl gap-5 xl:grid-cols-3">
          <div className="card space-y-4 p-6">
            <div className="flex items-center gap-2"><Bell className="h-5 w-5 text-brand-900" /><h3 className="font-bold">1. Server key (sends notifications)</h3></div>
            <Status status={fb.server.status} message={fb.server.statusMessage} />
            {fb.server.checkedAt && <p className="text-xs text-slate-400">Checked {dateTime(fb.server.checkedAt)}</p>}
            <JsonUpload label="Service account JSON" busy={busy} hint="Firebase console → Project settings → Service accounts → Generate new private key" onJson={(json) => run(() => api.post('/admin/integrations/firebase/server', { json }).then((r) => { apply(r.data); return r; }))} />
            <div className="flex gap-2">
              <button disabled={busy} onClick={() => run(() => api.post('/admin/integrations/firebase/check').then((r) => { apply(r.data); return r; }), 'Checked')} className="btn-light"><RefreshCw className="h-4 w-4" />Re-check</button>
              {fb.server.configured && <button disabled={busy} onClick={() => window.confirm('Remove server key?') && run(() => api.delete('/admin/integrations/firebase/server').then((r) => { apply(r.data); return r; }))} className="btn-light text-red-600"><Trash2 className="h-4 w-4" /></button>}
            </div>
          </div>
          <div className="card space-y-4 p-6">
            <h3 className="font-bold">2. Android app (google-services.json)</h3>
            <Status status={fb.android.status} message={fb.android.statusMessage} />
            {fb.android.appId && <p className="break-all text-xs text-slate-500">Project {fb.android.projectId} · App {fb.android.appId}</p>}
            <JsonUpload label="google-services.json" busy={busy} hint="Firebase → Project settings → Your apps → Android (package com.buyselladda.buyselladda). The app loads this on start — no new APK needed." onJson={(json) => run(() => api.post('/admin/integrations/firebase/android', { json }).then((r) => { apply(r.data); return r; }))} />
          </div>
          <div className="card space-y-4 p-6">
            <h3 className="font-bold">3. Website (web push)</h3>
            <Status status={fb.web.status} message={fb.web.statusMessage} />
            <Field label="Web Push certificate key (VAPID)" hint="Firebase → Cloud Messaging → Web configuration → Generate key pair"><input value={vapid} onChange={(e) => setVapid(e.target.value)} className="input font-mono text-xs" placeholder={fb.web.vapidKey || 'BKx…'} /></Field>
            <JsonUpload label="firebaseConfig (web app)" busy={busy} hint="Firebase → Project settings → Your apps → Web app → SDK setup → Config. Paste the whole snippet." onJson={(json) => run(() => api.post('/admin/integrations/firebase/web', { json, vapidKey: vapid }).then((r) => { apply(r.data); return r; }))} />
          </div>
          <div className="card space-y-3 p-6 xl:col-span-3">
            <h3 className="font-bold">Send a test notification</h3>
            <div className="flex flex-wrap gap-2">
              <input value={pushUser} onChange={(e) => setPushUser(e.target.value)} className="input w-72" placeholder="User email or mobile (empty = me)" />
              <button disabled={busy || fb.server.status !== 'connected'} onClick={() => run(() => api.post('/admin/integrations/firebase/test', { user: pushUser }))} className="btn-primary"><Send className="h-4 w-4" />Send test push</button>
            </div>
            <p className="text-xs text-slate-500">Users get push for new chat messages, offers, ad approval/rejection, payments, support replies and your broadcasts (Notifications page).</p>
          </div>
        </div>
      )}

      {tab === 'maps' && (
        <div className="card max-w-3xl space-y-5 p-6">
          <div className="flex items-center gap-3"><MapPin className="h-6 w-6 text-brand-900" /><h3 className="text-lg font-bold">Google Maps</h3></div>
          <Status status={d.maps.configured && d.maps.enabled ? 'connected' : d.maps.configured ? 'error' : 'not_configured'} message={d.maps.configured ? (d.maps.enabled ? 'Maps shown on ads (website + app)' : 'Key saved but maps are switched off') : 'Add an API key'} />
          <Field label="API key" hint="Google Cloud console → APIs & Services → Credentials. Enable Maps Embed API, Maps Static API and Geocoding API. Restrict the key to your domain and app."><input value={maps.apiKey} onChange={(e) => setMaps({ ...maps, apiKey: e.target.value })} className="input font-mono" placeholder="AIza…" /></Field>
          <Toggle checked={maps.enabled} onChange={(v) => setMaps({ ...maps, enabled: v })} label="Show maps on ad pages" />
          <div className="flex gap-2">
            <button disabled={busy} onClick={() => run(() => api.put('/admin/integrations/maps', maps).then((r) => { apply(r.data); return r; }), 'Maps saved')} className="btn-primary px-8">Save</button>
            <button disabled={busy} onClick={() => run(() => api.post('/admin/integrations/maps/test'))} className="btn-light">Test key</button>
          </div>
        </div>
      )}

      {tab === 'email' && (
        <div className="max-w-5xl space-y-5">
          <div className="card p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2"><Mail className="h-5 w-5 text-brand-900" /><h3 className="text-lg font-bold">Email accounts</h3></div>
              <button onClick={() => setAcc({ label: '', host: 'smtp.hostinger.com', port: 465, secure: true, user: '', pass: '', fromName: 'BuySellAdda' })} className="btn-primary"><Plus className="h-4 w-4" />Add email account</button>
            </div>
            {!d.mail.accounts.length && <p className="text-sm text-slate-500">No email accounts yet. Add your Hostinger email (e.g. support@yourdomain.com) and its password.</p>}
            <div className="space-y-3">
              {d.mail.accounts.map((a) => (
                <div key={a._id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 p-4">
                  <div className="min-w-0 flex-1"><div className="font-bold">{a.label}</div><div className="text-sm text-slate-500">{a.user} · {a.host}:{a.port}</div></div>
                  <div className="w-full sm:w-auto sm:max-w-sm"><Status status={a.status} message={a.statusMessage} /></div>
                  <div className="flex gap-1">
                    <button disabled={busy} title="Re-check" onClick={() => run(() => api.post(`/admin/integrations/mail/accounts/${a._id}/verify`).then((r) => { apply(r.data); return r; }), 'Checked')} className="rounded-lg p-2 hover:bg-slate-100"><RefreshCw className="h-4 w-4" /></button>
                    <button title="Edit" onClick={() => setAcc({ ...a })} className="rounded-lg p-2 hover:bg-slate-100">Edit</button>
                    <button title="Delete" onClick={() => window.confirm(`Remove ${a.user}?`) && run(() => api.delete(`/admin/integrations/mail/accounts/${a._id}`).then((r) => { apply(r.data); return r; }))} className="rounded-lg p-2 text-red-600 hover:bg-red-50"><Trash2 className="h-4 w-4" /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
          {d.mail.accounts.length > 0 && (
            <div className="card grid gap-6 p-6 lg:grid-cols-2">
              <div className="space-y-3">
                <h3 className="font-bold">Which account sends what</h3>
                {[['default', 'Default'], ['otp', 'OTP & password reset'], ['transactional', 'Ads, orders & invoices'], ['support', 'Support ticket replies'], ['marketing', 'Campaigns / newsletters']].map(([k, l]) => (
                  <Field key={k} label={l}>
                    <select value={d.mail.routing[k] || ''} onChange={(e) => run(() => api.put('/admin/integrations/mail/routing', { routing: { [k]: e.target.value } }).then((r) => { apply(r.data); return r; }))} className="input">
                      <option value="">{k === 'default' ? 'First connected account' : 'Use default'}</option>
                      {d.mail.accounts.map((a) => <option key={a._id} value={a._id}>{a.label} ({a.user})</option>)}
                    </select>
                  </Field>
                ))}
              </div>
              <div className="space-y-3">
                <h3 className="font-bold">Automatic emails to customers</h3>
                {[['welcome', 'Welcome email on sign up'], ['adStatus', 'Ad posted / approved / rejected'], ['orders', 'Payment receipts & invoices'], ['tickets', 'Support replies'], ['passwordReset', 'Forgot password OTP'], ['chat', 'New chat message (when offline)']].map(([k, l]) => (
                  <Toggle key={k} checked={!!d.mail.events[k]} onChange={(v) => run(() => api.put('/admin/integrations/mail/routing', { events: { [k]: v } }).then((r) => { apply(r.data); return r; }))} label={l} />
                ))}
                <div className="flex flex-wrap gap-2 pt-3">
                  <input value={testTo} onChange={(e) => setTestTo(e.target.value)} className="input w-64" placeholder="Send test email to…" />
                  <button disabled={busy} onClick={() => run(() => api.post('/admin/integrations/mail/test', { to: testTo }))} className="btn-light"><Send className="h-4 w-4" />Test</button>
                </div>
              </div>
            </div>
          )}
          <Modal open={!!acc} onClose={() => setAcc(null)} title={acc?._id ? 'Edit email account' : 'Add email account'}>
            {acc && (
              <form onSubmit={(e) => { e.preventDefault(); run(() => (acc._id ? api.put(`/admin/integrations/mail/accounts/${acc._id}`, acc) : api.post('/admin/integrations/mail/accounts', acc)).then((r) => { apply(r.data); setAcc(null); return r; }), 'Account saved — check its status'); }} className="space-y-3">
                <Field label="Label"><input value={acc.label} onChange={(e) => setAcc({ ...acc, label: e.target.value })} className="input" placeholder="Support / No-reply / Sales" /></Field>
                <Field label="Email address"><input required type="email" value={acc.user} onChange={(e) => setAcc({ ...acc, user: e.target.value })} className="input" placeholder="support@buyselladda.com" /></Field>
                <Field label="Password"><input required={!acc._id} type="password" value={acc.pass} onFocus={() => acc.pass === '••••••••' && setAcc({ ...acc, pass: '' })} onChange={(e) => setAcc({ ...acc, pass: e.target.value })} className="input" /></Field>
                <Field label="Sender name"><input value={acc.fromName} onChange={(e) => setAcc({ ...acc, fromName: e.target.value })} className="input" /></Field>
                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-2"><Field label="SMTP host"><input value={acc.host} onChange={(e) => setAcc({ ...acc, host: e.target.value })} className="input" /></Field></div>
                  <Field label="Port"><input type="number" value={acc.port} onChange={(e) => setAcc({ ...acc, port: Number(e.target.value), secure: Number(e.target.value) === 465 })} className="input" /></Field>
                </div>
                <p className="text-xs text-slate-500">Hostinger: smtp.hostinger.com, port 465 (SSL). Gmail/Workspace: smtp.gmail.com, 465 with an app password.</p>
                <button disabled={busy} className="btn-primary w-full">{busy ? 'Connecting…' : 'Save & test login'}</button>
              </form>
            )}
          </Modal>
        </div>
      )}
    </>
  );
}
