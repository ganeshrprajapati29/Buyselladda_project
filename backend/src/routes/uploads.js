const router = require('express').Router();
const { protect } = require('../middleware/auth');
const { upload } = require('../middleware/upload');
const { HttpError } = require('../utils/http');

// Upload up to 12 images; returns relative URLs to store on ads / profiles
router.post('/', protect, upload.array('images', 12), (req, res) => {
  if (!req.files?.length) throw new HttpError(400, 'No images uploaded');
  res.status(201).json({ urls: req.files.map((f) => `/uploads/${f.filename}`) });
});

module.exports = router;
