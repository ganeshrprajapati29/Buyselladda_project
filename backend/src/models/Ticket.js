const mongoose = require('mongoose');

const ticketSchema = new mongoose.Schema(
  {
    ticketNo: { type: String, unique: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    subject: { type: String, required: true, trim: true, maxlength: 150 },
    category: { type: String, enum: ['account', 'ads', 'payments', 'safety', 'other'], default: 'other' },
    priority: { type: String, enum: ['low', 'normal', 'high'], default: 'normal' },
    status: { type: String, enum: ['open', 'pending', 'resolved', 'closed'], default: 'open', index: true },
    messages: [
      {
        from: { type: String, enum: ['user', 'admin'], required: true },
        author: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        text: { type: String, required: true, maxlength: 4000 },
        at: { type: Date, default: Date.now },
      },
    ],
    lastReplyAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

ticketSchema.pre('save', async function () {
  if (!this.ticketNo) this.ticketNo = `T${Date.now().toString(36).toUpperCase()}`;
});

module.exports = mongoose.model('Ticket', ticketSchema);
