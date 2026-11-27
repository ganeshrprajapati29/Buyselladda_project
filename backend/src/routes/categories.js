const router = require('express').Router();
const Category = require('../models/Category');
const Ad = require('../models/Ad');
const { HttpError } = require('../utils/http');

// Full category tree with active ad counts
router.get('/', async (_req, res) => {
  const [cats, counts] = await Promise.all([
    Category.find({ isActive: true }).sort({ order: 1, name: 1 }).lean(),
    Ad.aggregate([{ $match: { status: 'active' } }, { $group: { _id: '$category', n: { $sum: 1 } } }]),
  ]);
  const countMap = Object.fromEntries(counts.map((c) => [String(c._id), c.n]));
  const roots = cats.filter((c) => !c.parent).map((c) => ({
    ...c,
    adCount: countMap[String(c._id)] || 0,
    children: cats.filter((s) => String(s.parent) === String(c._id)),
  }));
  res.json({ categories: roots });
});

router.get('/:slug', async (req, res) => {
  const cat = await Category.findOne({ slug: req.params.slug, isActive: true }).lean();
  if (!cat) throw new HttpError(404, 'Category not found');
  const [children, parent] = await Promise.all([
    Category.find({ parent: cat._id, isActive: true }).sort({ order: 1 }).lean(),
    cat.parent ? Category.findById(cat.parent).lean() : null,
  ]);
  res.json({ category: { ...cat, children, parentCategory: parent } });
});

module.exports = router;
