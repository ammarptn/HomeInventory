const express = require('express');
const { db } = require('../database/init');
const router = express.Router();

// Get all brands
router.get('/', (req, res) => {
  try {
    const { search = '' } = req.query;

    let query = 'SELECT * FROM brands WHERE 1=1';
    const params = [];

    if (search) {
      query += ' AND name LIKE ?';
      params.push(`%${search}%`);
    }

    query += ' ORDER BY name';

    const brands = db.prepare(query).all(...params);
    res.json(brands);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get single brand
router.get('/:id', (req, res) => {
  try {
    const brand = db.prepare('SELECT * FROM brands WHERE id = ?').get(req.params.id);

    if (!brand) {
      return res.status(404).json({ error: 'Brand not found' });
    }

    res.json(brand);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create new brand
router.post('/', (req, res) => {
  try {
    const { name, description } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'Brand name is required' });
    }

    const insert = db.prepare('INSERT INTO brands (name, description) VALUES (?, ?)');
    const result = insert.run(name, description);

    const newBrand = db.prepare('SELECT * FROM brands WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(newBrand);
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      res.status(400).json({ error: 'Brand name already exists' });
    } else {
      res.status(500).json({ error: error.message });
    }
  }
});

// Update brand
router.put('/:id', (req, res) => {
  try {
    const { name, description } = req.body;

    const update = db.prepare('UPDATE brands SET name = ?, description = ? WHERE id = ?');
    const result = update.run(name, description, req.params.id);

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Brand not found' });
    }

    const updatedBrand = db.prepare('SELECT * FROM brands WHERE id = ?').get(req.params.id);
    res.json(updatedBrand);
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      res.status(400).json({ error: 'Brand name already exists' });
    } else {
      res.status(500).json({ error: error.message });
    }
  }
});

// Delete brand
router.delete('/:id', (req, res) => {
  try {
    // Check if brand is being used by any items
    const itemsUsingBrand = db.prepare('SELECT COUNT(*) as count FROM items WHERE brand_id = ?').get(req.params.id);

    if (itemsUsingBrand.count > 0) {
      return res.status(400).json({
        error: `Cannot delete brand. It is being used by ${itemsUsingBrand.count} item(s).`
      });
    }

    const deleteBrand = db.prepare('DELETE FROM brands WHERE id = ?');
    const result = deleteBrand.run(req.params.id);

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Brand not found' });
    }

    res.json({ message: 'Brand deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;