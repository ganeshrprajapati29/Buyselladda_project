import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, Copy, PlugZap } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api';
import { Loader, PageHead, Tabs, Toggle } from '../components/ui';

function Field({ label, children, hint }) {
  return <div><label className="label">{label}</label>{children}{hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}</div>;
}

const TABS = [['general', 'General'], ['ads', 'Ad rules'], ['payments', 'Payment gateway'], ['sms', 'OTP / SMS'], ['seo', 'SEO & social'], ['keywords', 'Spam keywords'], ['maintenance', 'Maintenance']];

export default function Settings({ perms }) {
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') || (perms.includes('settings') ? 'general' : 'payments');
  const [s, setS] = useState(null);
  const [busy, setBusy] = useState(false);
  const [testing, setTesting] = useState(false);
  const [kw, setKw] = useState('');
  useEffect(() => { api.get('/admin/settings').then(({ data }) => { setS(data.settings); setKw((data.settings.blockedKeywords || []).join('\n')); }).catch((e) => toast.error(e.message)); }, []);
  if (!s) return <Loader />;

  const set = (k, v) => setS({ ...s, [k]: v });
  const setIn = (grp, k, v) => setS({ ...s, [grp]: { ...s[grp], [k]: v } });
  const save = async (body) => {
    setBusy(true);
    try { const { data } = await api.put('/admin/settings', body); setS(data.settings); toast.success('Settings saved'); } catch (e) { toast.error(e.message); } finally { setBusy(false); }
  };
  const webhook = `${window.location.origin}/api/payments/webhook`;
  const tabs = TABS.filter(([v]) => (v === 'payments' ? perms.includes('payments') : perms.includes('settings')));
  const saveBtn = (body) => <button disabled={busy} onClick={() => save(body)} className="btn-primary px-8">{busy ? 'Saving…' : 'Save changes'}</button>;

  return (
    <>
      <PageHead title="Settings" subtitle="Control how your marketplace works" />
      <Tabs tabs={tabs} value={tab} onChange={(v) => setParams({ tab: v })} />
      <div className="card max-w-4xl space-y-5 p-6">
        {tab === 'general' && <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Site name"><input value={s.siteName} onChange={(e) => set('siteName', e.target.value)} className="input" /></Field>
            <Field label="Tagline"><input value={s.tagline} onChange={(e) => set('tagline', e.target.value)} className="input" /></Field>
            <Field label="Support email"><input value={s.supportEmail} onChange={(e) => set('supportEmail', e.target.value)} className="input" /></Field>
            <Field label="Support phone"><input value={s.supportPhone} onChange={(e) => set('supportPhone', e.target.value)} className="input" /></Field>
            <div className="sm:col-span-2"><Field label="Business address (shown on invoices)"><input value={s.address} onChange={(e) => set('address', e.target.value)} className="input" /></Field></div>
            <Field label="Android app link"><input value={s.appLinks?.android || ''} onChange={(e) => setIn('appLinks', 'android', e.target.value)} className="input" /></Field>
            <Field label="iOS app link"><input value={s.appLinks?.ios || ''} onChange={(e) => setIn('appLinks', 'ios', e.target.value)} className="input" /></Field>
          </div>
          {saveBtn({ siteName: s.siteName, tagline: s.tagline, supportEmail: s.supportEmail, supportPhone: s.supportPhone, address: s.address, appLinks: s.appLinks })}
        </>}

        {tab === 'ads' && <>
          <Toggle checked={s.autoApproveAds} onChange={(v) => set('autoApproveAds', v)} label={<span><b>Auto-approve new ads</b> — when off, every new or edited ad waits in Pending review</span>} />
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Free ads per category (per 30 days)" hint="0 = unlimited. Can be overridden per category."><input type="number" min={0} value={s.freeAdsPerCategory} onChange={(e) => set('freeAdsPerCategory', e.target.value)} className="input" /></Field>
            <Field label="Ad expiry (days)"><input type="number" min={1} value={s.adExpiryDays} onChange={(e) => set('adExpiryDays', e.target.value)} className="input" /></Field>
            <Field label="Max photos per ad"><input type="number" min={1} max={12} value={s.maxImagesPerAd} onChange={(e) => set('maxImagesPerAd', e.target.value)} className="input" /></Field>
          </div>
          {saveBtn({ autoApproveAds: s.autoApproveAds, freeAdsPerCategory: Number(s.freeAdsPerCategory), adExpiryDays: Number(s.adExpiryDays), maxImagesPerAd: Number(s.maxImagesPerAd) })}
        </>}

        {tab === 'payments' && <>
          <div className="grid gap-3 sm:grid-cols-2">
            {[['test', 'Test mode', 'Payments complete instantly without charging money. Use while testing.'], ['razorpay', 'Razorpay (live)', 'Real payments via UPI, cards, net banking and wallets.']].map(([v, l, d]) => (
              <button key={v} onClick={() => setIn('payment', 'mode', v)} className={`rounded-2xl border-2 p-4 text-left ${s.payment.mode === v ? 'border-brand-900 bg-brand-50' : 'border-slate-200'}`}>
                <div className="flex items-center gap-2 font-bold">{s.payment.mode === v && <CheckCircle2 className="h-4 w-4 text-brand-900" />}{l}</div><div className="mt-1 text-sm text-slate-500">{d}</div>
              </button>
            ))}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Razorpay Key ID" hint="Dashboard → Account & Settings → API keys"><input value={s.payment.razorpayKeyId} onChange={(e) => setIn('payment', 'razorpayKeyId', e.target.value.trim())} className="input font-mono" placeholder="rzp_live_xxxxxxxx" /></Field>
            <Field label="Razorpay Key Secret"><input type="password" value={s.payment.razorpayKeySecret} onFocus={(e) => e.target.value === '••••••••' && setIn('payment', 'razorpayKeySecret', '')} onChange={(e) => setIn('payment', 'razorpayKeySecret', e.target.value.trim())} className="input font-mono" /></Field>
            <Field label="Webhook secret" hint="Set the same secret when you add the webhook in Razorpay"><input type="password" value={s.payment.razorpayWebhookSecret} onFocus={(e) => e.target.value === '••••••••' && setIn('payment', 'razorpayWebhookSecret', '')} onChange={(e) => setIn('payment', 'razorpayWebhookSecret', e.target.value.trim())} className="input font-mono" /></Field>
            <Field label="Webhook URL" hint="Events: payment.captured, order.paid">
              <div className="flex gap-2"><input readOnly value={webhook} className="input font-mono text-xs" /><button type="button" onClick={() => { navigator.clipboard.writeText(webhook); toast.success('Copied'); }} className="btn-light" aria-label="Copy"><Copy className="h-4 w-4" /></button></div>
            </Field>
            <Field label="GST %"><input type="number" min={0} max={28} value={s.payment.gstPercent} onChange={(e) => setIn('payment', 'gstPercent', Number(e.target.value))} className="input" /></Field>
            <Field label="GSTIN (on invoices)"><input value={s.payment.gstin} onChange={(e) => setIn('payment', 'gstin', e.target.value)} className="input" /></Field>
            <Field label="Business name (on checkout & invoices)"><input value={s.payment.businessName} onChange={(e) => setIn('payment', 'businessName', e.target.value)} className="input" /></Field>
          </div>
          <div className="flex flex-wrap gap-2">
            {saveBtn({ payment: s.payment })}
            <button disabled={testing} onClick={async () => { setTesting(true); try { const { data } = await api.post('/admin/settings/test-razorpay'); toast.success(data.message); } catch (e) { toast.error(e.message); } finally { setTesting(false); } }} className="btn-light"><PlugZap className="h-4 w-4" />{testing ? 'Testing…' : 'Test connection'}</button>
          </div>
        </>}

        {tab === 'sms' && <>
          <p className="text-sm text-slate-600">Login OTPs are sent by SMS. Without a provider the OTP is shown in the app (testing only, controlled by OTP_DEV_MODE on the server).</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Provider"><select value={s.sms.provider} onChange={(e) => setIn('sms', 'provider', e.target.value)} className="input"><option value="none">None (test mode)</option><option value="msg91">MSG91</option></select></Field>
            <div />
            <Field label="MSG91 Auth key"><input type="password" value={s.sms.msg91AuthKey} onFocus={(e) => e.target.value === '••••••••' && setIn('sms', 'msg91AuthKey', '')} onChange={(e) => setIn('sms', 'msg91AuthKey', e.target.value.trim())} className="input font-mono" /></Field>
            <Field label="MSG91 OTP template ID" hint="DLT approved template with ##OTP## variable"><input value={s.sms.msg91TemplateId} onChange={(e) => setIn('sms', 'msg91TemplateId', e.target.value.trim())} className="input font-mono" /></Field>
          </div>
          {saveBtn({ sms: s.sms })}
        </>}

        {tab === 'seo' && <>
          <div className="grid gap-4">
            <Field label="Meta title"><input value={s.seo.title} onChange={(e) => setIn('seo', 'title', e.target.value)} className="input" /></Field>
            <Field label="Meta description"><textarea rows={3} value={s.seo.description} onChange={(e) => setIn('seo', 'description', e.target.value)} className="input" /></Field>
            <div className="grid gap-4 sm:grid-cols-2">
              {['facebook', 'instagram', 'twitter', 'youtube'].map((k) => <Field key={k} label={`${k[0].toUpperCase()}${k.slice(1)} URL`}><input value={s.social?.[k] || ''} onChange={(e) => setIn('social', k, e.target.value)} className="input" /></Field>)}
            </div>
          </div>
          {saveBtn({ seo: s.seo, social: s.social })}
        </>}

        {tab === 'keywords' && <>
          <p className="text-sm text-slate-600">Ads containing any of these words go to <b>Pending review</b> instead of going live. One word or phrase per line.</p>
          <textarea rows={12} value={kw} onChange={(e) => setKw(e.target.value)} className="input font-mono" placeholder={'advance payment\nwestern union\nloan'} />
          {saveBtn({ blockedKeywords: kw.split('\n').map((x) => x.trim()).filter(Boolean) })}
        </>}

        {tab === 'maintenance' && <>
          <Toggle checked={s.maintenanceMode} onChange={(v) => set('maintenanceMode', v)} label={<span><b>Maintenance mode</b> — website and app show a "back shortly" screen. Admin panel keeps working.</span>} />
          {saveBtn({ maintenanceMode: s.maintenanceMode })}
        </>}
      </div>
    </>
  );
}
