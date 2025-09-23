const express = require('express');
const { db } = require('../database/init');
const router = express.Router();

// Get all locations
router.get('/', (req, res) => {
  try {
    const locations = db.prepare(`
      SELECT l1.*, l2.name as parent_name
      FROM locations l1
      LEFT JOIN locations l2 ON l1.parent_location_id = l2.id
      ORDER BY l1.name
    `).all();

    res.json(locations);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get single location
router.get('/:id', (req, res) => {
  try {
    const location = db.prepare(`
      SELECT l1.*, l2.name as parent_name
      FROM locations l1
      LEFT JOIN locations l2 ON l1.parent_location_id = l2.id
      WHERE l1.id = ?
    `).get(req.params.id);

    if (!location) {
      return res.status(404).json({ error: 'Location not found' });
    }

    res.json(location);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create new location
router.post('/', (req, res) => {
  try {
    const { name, type, parent_location_id, description } = req.body;

    if (!name || !type) {
      return res.status(400).json({ error: 'Name and type are required' });
    }

    const insert = db.prepare(`
      INSERT INTO locations (name, type, parent_location_id, description)
      VALUES (?, ?, ?, ?)
    `);

    const result = insert.run(name, type, parent_location_id, description);

    const newLocation = db.prepare(`
      SELECT l1.*, l2.name as parent_name
      FROM locations l1
      LEFT JOIN locations l2 ON l1.parent_location_id = l2.id
      WHERE l1.id = ?
    `).get(result.lastInsertRowid);

    res.status(201).json(newLocation);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update location
router.put('/:id', (req, res) => {
  try {
    const { name, type, parent_location_id, description } = req.body;

    const update = db.prepare(`
      UPDATE locations
      SET name = ?, type = ?, parent_location_id = ?, description = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);

    const result = update.run(name, type, parent_location_id, description, req.params.id);

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Location not found' });
    }

    const updatedLocation = db.prepare(`
      SELECT l1.*, l2.name as parent_name
      FROM locations l1
      LEFT JOIN locations l2 ON l1.parent_location_id = l2.id
      WHERE l1.id = ?
    `).get(req.params.id);

    res.json(updatedLocation);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete location
router.delete('/:id', (req, res) => {
  try {
    // Check if location has items
    const itemCount = db.prepare('SELECT COUNT(*) as count FROM items WHERE location_id = ?').get(req.params.id);

    if (itemCount.count > 0) {
      return res.status(400).json({ error: 'Cannot delete location with items. Move items first.' });
    }

    // Check if location has child locations
    const childCount = db.prepare('SELECT COUNT(*) as count FROM locations WHERE parent_location_id = ?').get(req.params.id);

    if (childCount.count > 0) {
      return res.status(400).json({ error: 'Cannot delete location with child locations.' });
    }

    const deleteLocation = db.prepare('DELETE FROM locations WHERE id = ?');
    const result = deleteLocation.run(req.params.id);

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Location not found' });
    }

    res.json({ message: 'Location deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;