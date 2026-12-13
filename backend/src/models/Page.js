const mongoose = require('mongoose');

// CMS pages (about, terms, privacy, safety...) editable from admin
const pageSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    title: { type: String, required: true },
    content: { type: String, default: '' }, // simple markdown-ish text, paragraphs split by blank lines
    showInFooter: { type: Boolean, default: true },
    isPublished: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Page', pageSchema);
