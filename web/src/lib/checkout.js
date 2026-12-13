import api from './api';

let rzpLoading = null;
function loadRazorpay() {
  if (window.Razorpay) return Promise.resolve();
  rzpLoading ||= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload = resolve;
    s.onerror = () => { rzpLoading = null; reject(new Error('Could not load the payment window. Check your internet and try again.')); };
    document.body.appendChild(s);
  });
  return rzpLoading;
}

/*
 * Opens the payment for an existing order.
 * mode "razorpay": Razorpay Checkout; mode "test": resolves with { test: true } so the UI can confirm a test payment.
 * Resolves with the paid order, or rejects with Error('cancelled') when the user closes the window.
 */
export async function payOrder({ order, checkout, token }) {
  if (order.status === 'paid') return order;
  if (checkout?.mode !== 'razorpay') {
    const { data } = await api.post(`/payments/orders/${order._id}/test-pay${token ? `?t=${token}` : ''}`);
    return data.order;
  }
  await loadRazorpay();
  return new Promise((resolve, reject) => {
    const rzp = new window.Razorpay({
      key: checkout.keyId,
      order_id: checkout.razorpayOrderId,
      amount: checkout.amount,
      currency: checkout.currency,
      name: checkout.name,
      description: checkout.description,
      image: `${window.location.origin}/icon-192.png`,
      prefill: checkout.prefill,
      theme: { color: '#0057e0' },
      handler: async (resp) => {
        try {
          const { data } = await api.post(`/payments/orders/${order._id}/verify${token ? `?t=${token}` : ''}`, resp);
          resolve(data.order);
        } catch (e) {
          reject(e);
        }
      },
      modal: { ondismiss: () => reject(new Error('cancelled')) },
    });
    rzp.on('payment.failed', (r) => reject(new Error(r?.error?.description || 'Payment failed')));
    rzp.open();
  });
}

export async function createOrder({ packageId, adId, categoryId }) {
  const { data } = await api.post('/payments/orders', { packageId, adId, categoryId });
  return data;
}

export const PACKAGE_TYPES = {
  featured: { label: 'Featured', color: 'from-accent-500 to-amber-400' },
  boost: { label: 'Boost to Top', color: 'from-brand-900 to-sky-500' },
  bundle: { label: 'Sell Faster Bundle', color: 'from-leaf-500 to-emerald-400' },
  ad_slots: { label: 'Extra Ads', color: 'from-violet-600 to-fuchsia-500' },
};
