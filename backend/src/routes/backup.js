const express = require('express');
const { db } = require('../database/init');
const archiver = require('archiver');
const extract = require('extract-zip');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const router = express.Router();

// Configure multer for zip file uploads
const upload = multer({
  dest: 'uploads/temp/',
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/zip' || file.originalname.endsWith('.zip')) {
      cb(null, true);
    } else {
      cb(new Error('Only ZIP files are allowed'), false);
    }
  },
  limits: {
    fileSize: 100 * 1024 * 1024 // 100MB limit
  }
});

// Export all data as ZIP
router.get('/export', async (req, res) => {
  try {
    // Get all data from database
    const items = db.prepare(`
      SELECT i.*, c.name as category_name, l.name as location_name, b.name as brand_name
      FROM items i
      LEFT JOIN categories c ON i.category_id = c.id
      LEFT JOIN locations l ON i.location_id = l.id
      LEFT JOIN brands b ON i.brand_id = b.id
      ORDER BY i.created_at
    `).all();

    const categories = db.prepare('SELECT * FROM categories ORDER BY name').all();
    const locations = db.prepare('SELECT * FROM locations ORDER BY name').all();
    const brands = db.prepare('SELECT * FROM brands ORDER BY name').all();

    // Create export data structure
    const exportData = {
      version: '1.0',
      exportDate: new Date().toISOString(),
      data: {
        items,
        categories,
        locations,
        brands
      }
    };

    // Set response headers for zip download
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="inventory-backup-${new Date().toISOString().split('T')[0]}.zip"`);

    // Create archiver instance
    const archive = archiver('zip', {
      zlib: { level: 9 } // Maximum compression
    });

    // Handle archiver errors
    archive.on('error', (err) => {
      console.error('Archive error:', err);
      res.status(500).json({ error: 'Failed to create backup archive' });
    });

    // Pipe archive to response
    archive.pipe(res);

    // Add JSON data to archive
    archive.append(JSON.stringify(exportData, null, 2), { name: 'data.json' });

    // Add images to archive
    const uploadsDir = path.join(__dirname, '../../uploads');
    if (fs.existsSync(uploadsDir)) {
      // Get all unique image paths from items
      const imagePaths = [...new Set(items
        .filter(item => item.photo_url && item.photo_url.startsWith('/uploads/'))
        .map(item => item.photo_url.substring(1)) // Remove leading slash
      )];

      // Add each image file to the archive
      for (const imagePath of imagePaths) {
        const fullPath = path.join(__dirname, '../../', imagePath);
        if (fs.existsSync(fullPath)) {
          archive.file(fullPath, { name: imagePath });
        }
      }
    }

    // Finalize the archive
    archive.finalize();

  } catch (error) {
    console.error('Export error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Import data from ZIP
router.post('/import', upload.single('backup'), async (req, res) => {
  try {
    const { mode = 'add' } = req.body; // 'overwrite' or 'add'

    if (!req.file) {
      return res.status(400).json({ error: 'No backup file provided' });
    }

    const tempDir = path.join(__dirname, '../../uploads/temp/extract-' + Date.now());
    const zipPath = req.file.path;

    // Extract ZIP file
    await extract(zipPath, { dir: tempDir });

    // Read data.json
    const dataPath = path.join(tempDir, 'data.json');
    if (!fs.existsSync(dataPath)) {
      throw new Error('Invalid backup file: data.json not found');
    }

    const importData = JSON.parse(fs.readFileSync(dataPath, 'utf8'));

    // Start transaction
    const transaction = db.transaction(() => {
      if (mode === 'overwrite') {
        // Clear existing data
        db.prepare('DELETE FROM items').run();
        db.prepare('DELETE FROM categories').run();
        db.prepare('DELETE FROM locations').run();
        db.prepare('DELETE FROM brands').run();

        // Reset auto-increment counters
        db.prepare('DELETE FROM sqlite_sequence WHERE name IN (?, ?, ?, ?)').run('items', 'categories', 'locations', 'brands');
      }

      // Import brands first (to get IDs for items)
      const brandMap = new Map();
      if (importData.data.brands) {
        for (const brand of importData.data.brands) {
          try {
            const result = db.prepare('INSERT INTO brands (name, description) VALUES (?, ?)')
              .run(brand.name, brand.description || '');
            brandMap.set(brand.id, result.lastInsertRowid);
          } catch (err) {
            if (!err.message.includes('UNIQUE constraint failed')) {
              throw err;
            }
            // Brand already exists, get its ID
            const existing = db.prepare('SELECT id FROM brands WHERE name = ?').get(brand.name);
            if (existing) {
              brandMap.set(brand.id, existing.id);
            }
          }
        }
      }

      // Import categories
      const categoryMap = new Map();
      if (importData.data.categories) {
        for (const category of importData.data.categories) {
          try {
            const result = db.prepare('INSERT INTO categories (name, description) VALUES (?, ?)')
              .run(category.name, category.description || '');
            categoryMap.set(category.id, result.lastInsertRowid);
          } catch (err) {
            if (!err.message.includes('UNIQUE constraint failed')) {
              throw err;
            }
            // Category already exists, get its ID
            const existing = db.prepare('SELECT id FROM categories WHERE name = ?').get(category.name);
            if (existing) {
              categoryMap.set(category.id, existing.id);
            }
          }
        }
      }

      // Import locations
      const locationMap = new Map();
      if (importData.data.locations) {
        for (const location of importData.data.locations) {
          try {
            const result = db.prepare('INSERT INTO locations (name, type, parent_location_id, description) VALUES (?, ?, ?, ?)')
              .run(
                location.name,
                location.type || 'room', // Default to 'room' if not specified
                location.parent_location_id || null,
                location.description || ''
              );
            locationMap.set(location.id, result.lastInsertRowid);
          } catch (err) {
            if (!err.message.includes('UNIQUE constraint failed')) {
              throw err;
            }
            // Location already exists, get its ID
            const existing = db.prepare('SELECT id FROM locations WHERE name = ?').get(location.name);
            if (existing) {
              locationMap.set(location.id, existing.id);
            }
          }
        }
      }

      // Copy images from extracted folder to uploads directory
      const uploadsDir = path.join(__dirname, '../../uploads');
      const extractedUploadsDir = path.join(tempDir, 'uploads');

      if (fs.existsSync(extractedUploadsDir)) {
        // Ensure uploads directory exists
        if (!fs.existsSync(uploadsDir)) {
          fs.mkdirSync(uploadsDir, { recursive: true });
        }

        // Copy all image files
        const copyImages = (sourceDir, targetDir) => {
          const items = fs.readdirSync(sourceDir);
          for (const item of items) {
            const sourcePath = path.join(sourceDir, item);
            const targetPath = path.join(targetDir, item);

            if (fs.statSync(sourcePath).isDirectory()) {
              if (!fs.existsSync(targetPath)) {
                fs.mkdirSync(targetPath, { recursive: true });
              }
              copyImages(sourcePath, targetPath);
            } else {
              fs.copyFileSync(sourcePath, targetPath);
            }
          }
        };

        copyImages(extractedUploadsDir, uploadsDir);
      }

      // Import items
      let importedItemsCount = 0;
      if (importData.data.items) {
        for (const item of importData.data.items) {
          try {
            const newBrandId = item.brand_id ? brandMap.get(item.brand_id) : null;
            const newCategoryId = item.category_id ? categoryMap.get(item.category_id) : null;
            const newLocationId = item.location_id ? locationMap.get(item.location_id) : null;

            db.prepare(`
              INSERT INTO items (name, description, brand_id, category_id, location_id, value, purchase_date, photo_url)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            `).run(
              item.name,
              item.description || '',
              newBrandId,
              newCategoryId,
              newLocationId,
              item.value,
              item.purchase_date,
              item.photo_url || ''
            );
            importedItemsCount++;
          } catch (err) {
            console.error('Error importing item:', item.name, err.message);
            // Continue with next item
          }
        }
      }

      return {
        items: importedItemsCount,
        categories: categoryMap.size,
        locations: locationMap.size,
        brands: brandMap.size
      };
    });

    const stats = transaction();

    // Cleanup
    fs.unlinkSync(zipPath);
    fs.rmSync(tempDir, { recursive: true, force: true });

    res.json({
      message: 'Import completed successfully',
      mode,
      stats
    });

  } catch (error) {
    console.error('Import error:', error);

    // Cleanup on error
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }

    res.status(500).json({ error: error.message });
  }
});

module.exports = router;