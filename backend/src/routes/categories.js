const express = require('express');
const { db } = require('../database/init');
const router = express.Router();

// Get all categories
router.get('/', (req, res) => {
  try {
    const categories = db.prepare('SELECT * FROM categories ORDER BY name').all();
    res.json(categories);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get single category
router.get('/:id', (req, res) => {
  try {
    const category = db.prepare('SELECT * FROM categories WHERE id = ?').get(req.params.id);

    if (!category) {
      return res.status(404).json({ error: 'Category not found' });
    }

    res.json(category);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create new category
router.post('/', (req, res) => {
  try {
    const { name, description } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'Name is required' });
    }

    const insert = db.prepare('INSERT INTO categories (name, description) VALUES (?, ?)');
    const result = insert.run(name, description);

    const newCategory = db.prepare('SELECT * FROM categories WHERE id = ?').get(result.lastInsertRowid);

    res.status(201).json(newCategory);
  } catch (error) {
    if (error.message.includes('UNIQUE constraint failed')) {
      res.status(400).json({ error: 'Category name already exists' });
    } else {
      res.status(500).json({ error: error.message });
    }
  }
});

// Update category
router.put('/:id', (req, res) => {
  try {
    const { name, description } = req.body;

    const update = db.prepare('UPDATE categories SET name = ?, description = ? WHERE id = ?');
    const result = update.run(name, description, req.params.id);

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Category not found' });
    }

    const updatedCategory = db.prepare('SELECT * FROM categories WHERE id = ?').get(req.params.id);

    res.json(updatedCategory);
  } catch (error) {
    if (error.message.includes('UNIQUE constraint failed')) {
      res.status(400).json({ error: 'Category name already exists' });
    } else {
      res.status(500).json({ error: error.message });
    }
  }
});

// Delete category
router.delete('/:id', (req, res) => {
  try {
    // Check if category has items
    const itemCount = db.prepare('SELECT COUNT(*) as count FROM items WHERE category_id = ?').get(req.params.id);

    if (itemCount.count > 0) {
      return res.status(400).json({ error: 'Cannot delete category with items. Reassign items first.' });
    }

    const deleteCategory = db.prepare('DELETE FROM categories WHERE id = ?');
    const result = deleteCategory.run(req.params.id);

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Category not found' });
    }

    res.json({ message: 'Category deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;