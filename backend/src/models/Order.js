const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema(
  {
    orderNo: { type: String, unique: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    package: { type: mongoose.Schema.Types.ObjectId, ref: 'Package', required: true },
    packageSnapshot: { name: String, type: { type: String }, durationDays: Number, boostCount: Number, adSlots: Number },
    ad: { type: mongoose.Schema.Types.ObjectId, ref: 'Ad', default: null },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', default: null },
    amount: { type: Number, required: true }, // base price (INR)
    tax: { type: Number, default: 0 },
    total: { type: Number, required: true },
    currency: { type: String, default: 'INR' },
    status: { type: String, enum: ['created', 'paid', 'failed', 'refunded', 'cancelled'], default: 'created', index: true },
    gateway: { type: String, enum: ['razorpay', 'test', 'manual'], default: 'test' },
    gatewayOrderId: { type: String, default: '' },
    paymentId: { type: String, default: '' },
    payToken: { type: String, select: false },
    payTokenExpires: { type: Date, select: false },
    paidAt: { type: Date, default: null },
    applied: { type: Boolean, default: false },
    note: { type: String, default: '' },
  },
  { timestamps: true }
);

orderSchema.pre('save', async function () {
  if (this.orderNo) return;
  const d = new Date();
  const ym = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}`;
  this.orderNo = `BSA${ym}${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
});

module.exports = mongoose.model('Order', orderSchema);
