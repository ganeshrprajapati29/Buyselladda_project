import { useEffect, useState } from 'react';
import { CheckCircle2, Zap } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../lib/api';
import { formatPrice } from '../lib/format';
import { Modal, Spinner } from './ui';

export default function BoostModal({ open, onClose, ad, onDone }) {
  const [pkgs, setPkgs] = useState([]);
  const [sel, setSel] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    api.get('/packages').then(({ data }) => {
      setPkgs(data.packages);
      setSel(data.packages[0]?._id || null);
    }).catch((e) => toast.error(e.message));
  }, [open]);

  const buy = async () => {
    setBusy(true);
    try {
      const { data } = await api.post(`/ads/${ad._id}/boost`, { packageId: sel });
      toast.success('Your ad is now featured!');
      onDone?.(data.ad);
      onClose();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Sell faster with Featured">
      <div className="mb-4 flex items-start gap-3 rounded-xl bg-accent-500/10 p-3 text-sm text-slate-700">
        <Zap className="mt-0.5 h-5 w-5 shrink-0 text-accent-500" />
        Featured ads appear at the top of search results and get up to 10x more buyers.
      </div>
      <div className="space-y-3">
        {pkgs.map((p) => (
          <button key={p._id} onClick={() => setSel(p._id)} className={`flex w-full items-center gap-3 rounded-xl border-2 p-4 text-left transition ${sel === p._id ? 'border-brand-900 bg-brand-50' : 'border-slate-200 hover:border-slate-300'}`}>
            <CheckCircle2 className={`h-6 w-6 shrink-0 ${sel === p._id ? 'text-brand-900' : 'text-slate-300'}`} />
            <div className="flex-1">
              <div className="font-bold">{p.name}</div>
              <div className="text-xs text-slate-500">{p.description}</div>
            </div>
            <div className="text-lg font-extrabold">{formatPrice(p.price)}</div>
          </button>
        ))}
      </div>
      <button disabled={!sel || busy} onClick={buy} className="btn-accent mt-5 w-full py-3">{busy ? <Spinner /> : 'Pay & feature my ad'}</button>
    </Modal>
  );
}
