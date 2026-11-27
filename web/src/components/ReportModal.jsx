import { useState } from 'react';
import toast from 'react-hot-toast';
import api from '../lib/api';
import { Modal, Spinner } from './ui';

const REASONS = [
  ['fraud', 'Fraud / Scam'],
  ['offensive', 'Offensive content'],
  ['duplicate', 'Duplicate ad'],
  ['wrong_category', 'Wrong category'],
  ['sold', 'Product already sold'],
  ['other', 'Other'],
];

export default function ReportModal({ open, onClose, adId, userId }) {
  const [reason, setReason] = useState('');
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.post('/reports', { adId, userId, reason, comment });
      toast.success(data.message);
      onClose();
      setReason('');
      setComment('');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Report">
      <form onSubmit={submit} className="space-y-2">
        {REASONS.map(([v, l]) => (
          <label key={v} className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2 hover:bg-slate-50">
            <input type="radio" name="reason" value={v} checked={reason === v} onChange={() => setReason(v)} className="h-4 w-4 accent-brand-900" />
            <span className="text-sm">{l}</span>
          </label>
        ))}
        <textarea value={comment} onChange={(e) => setComment(e.target.value)} maxLength={500} rows={3} className="input mt-2" placeholder="Add a comment (optional)" />
        <button disabled={!reason || busy} className="btn-primary w-full">{busy ? <Spinner /> : 'Send report'}</button>
      </form>
    </Modal>
  );
}
