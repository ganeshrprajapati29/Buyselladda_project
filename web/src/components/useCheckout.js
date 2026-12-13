import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { createOrder, payOrder } from '../lib/checkout';

// Creates an order for a package and opens the payment. On success goes to the invoice.
export default function useCheckout() {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(null);

  const buy = async (pkg, { adId, categoryId } = {}) => {
    setBusy(pkg._id);
    try {
      const { order, checkout } = await createOrder({ packageId: pkg._id, adId, categoryId });
      if (checkout.mode === 'test' && order.status !== 'paid' && !window.confirm(`Test payment mode\n\nPay ₹${order.total} for "${pkg.name}"? (No real money is charged. Admin can enable Razorpay in Settings.)`)) {
        setBusy(null);
        return;
      }
      const paid = await payOrder({ order, checkout });
      toast.success('Payment successful! Package activated.');
      navigate(`/orders/${paid._id}?success=1`);
    } catch (e) {
      if (e.message !== 'cancelled') toast.error(e.message);
      else toast('Payment cancelled');
    } finally {
      setBusy(null);
    }
  };
  return { buy, busy };
}
