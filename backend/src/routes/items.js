const express = require('express');
const { db } = require('../database/init');
const router = express.Router();

// Get all items with pagination and search
router.get('/', (req, res) => {
  try {
    const { page = 1, limit = 20, search = '', category_id, location_id } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT i.*, c.name as category_name, l.name as location_name, b.name as brand_name
      FROM items i
      LEFT JOIN categories c ON i.category_id = c.id
      LEFT JOIN locations l ON i.location_id = l.id
      LEFT JOIN brands b ON i.brand_id = b.id
      WHERE 1=1
    `;
    const params = [];

    if (search) {
      query += ` AND (i.name LIKE ? OR b.name LIKE ?)`;
      params.push(`%${search}%`, `%${search}%`);
    }

    if (category_id) {
      query += ` AND i.category_id = ?`;
      params.push(category_id);
    }

    if (location_id) {
      query += ` AND i.location_id = ?`;
      params.push(location_id);
    }

    query += ` ORDER BY i.name LIMIT ? OFFSET ?`;
    params.push(parseInt(limit), parseInt(offset));

    const items = db.prepare(query).all(...params);

    // Get total count for pagination
    let countQuery = 'SELECT COUNT(*) as total FROM items i LEFT JOIN brands b ON i.brand_id = b.id WHERE 1=1';
    const countParams = [];

    if (search) {
      countQuery += ` AND (i.name LIKE ? OR b.name LIKE ?)`;
      countParams.push(`%${search}%`, `%${search}%`);
    }

    if (category_id) {
      countQuery += ` AND category_id = ?`;
      countParams.push(category_id);
    }

    if (location_id) {
      countQuery += ` AND location_id = ?`;
      countParams.push(location_id);
    }

    const { total } = db.prepare(countQuery).get(...countParams);

    res.json({
      items,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get single item
router.get('/:id', (req, res) => {
  try {
    const item = db.prepare(`
      SELECT i.*, c.name as category_name, l.name as location_name, b.name as brand_name
      FROM items i
      LEFT JOIN categories c ON i.category_id = c.id
      LEFT JOIN locations l ON i.location_id = l.id
      LEFT JOIN brands b ON i.brand_id = b.id
      WHERE i.id = ?
    `).get(req.params.id);

    if (!item) {
      return res.status(404).json({ error: 'Item not found' });
    }

    res.json(item);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create new item
router.post('/', (req, res) => {
  try {
    const { name, description, brand_id, category_id, location_id, value, purchase_date, photo_url } = req.body;

    if (!name || !location_id) {
      return res.status(400).json({ error: 'Name and location are required' });
    }

    const insert = db.prepare(`
      INSERT INTO items (name, description, brand_id, category_id, location_id, value, purchase_date, photo_url)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const result = insert.run(name, description, brand_id, category_id, location_id, value, purchase_date, photo_url);

    const newItem = db.prepare(`
      SELECT i.*, c.name as category_name, l.name as location_name, b.name as brand_name
      FROM items i
      LEFT JOIN categories c ON i.category_id = c.id
      LEFT JOIN locations l ON i.location_id = l.id
      LEFT JOIN brands b ON i.brand_id = b.id
      WHERE i.id = ?
    `).get(result.lastInsertRowid);

    res.status(201).json(newItem);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update item
router.put('/:id', (req, res) => {
  try {
    const { name, description, brand_id, category_id, location_id, value, purchase_date, photo_url } = req.body;

    const update = db.prepare(`
      UPDATE items
      SET name = ?, description = ?, brand_id = ?, category_id = ?, location_id = ?,
          value = ?, purchase_date = ?, photo_url = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);

    const result = update.run(name, description, brand_id, category_id, location_id, value, purchase_date, photo_url, req.params.id);

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Item not found' });
    }

    const updatedItem = db.prepare(`
      SELECT i.*, c.name as category_name, l.name as location_name, b.name as brand_name
      FROM items i
      LEFT JOIN categories c ON i.category_id = c.id
      LEFT JOIN locations l ON i.location_id = l.id
      LEFT JOIN brands b ON i.brand_id = b.id
      WHERE i.id = ?
    `).get(req.params.id);

    res.json(updatedItem);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete item
router.delete('/:id', (req, res) => {
  try {
    const deleteItem = db.prepare('DELETE FROM items WHERE id = ?');
    const result = deleteItem.run(req.params.id);

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Item not found' });
    }

    res.json({ message: 'Item deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;