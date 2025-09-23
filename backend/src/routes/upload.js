const express = require('express');
const multer = require('multer');
const upload = require('../middleware/upload');
const router = express.Router();

// Upload image endpoint
router.post('/image', upload.single('image'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No image file uploaded' });
    }

    // Return the file path relative to the uploads directory
    const imagePath = `/uploads/${req.file.filename}`;

    res.json({
      message: 'Image uploaded successfully',
      imagePath: imagePath,
      originalName: req.file.originalname,
      size: req.file.size
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Error handling middleware for multer
router.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'File too large. Maximum size is 5MB.' });
    }
  }

  if (error.message === 'Only image files are allowed!') {
    return res.status(400).json({ error: 'Only image files are allowed!' });
  }

  res.status(500).json({ error: error.message });
});

module.exports = router;