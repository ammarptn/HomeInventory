const express = require('express');
const cors = require('cors');
const path = require('path');
const { initDatabase } = require('./src/database/init');

// Import routes
const itemsRouter = require('./src/routes/items');
const locationsRouter = require('./src/routes/locations');
const categoriesRouter = require('./src/routes/categories');
const brandsRouter = require('./src/routes/brands');
const uploadRouter = require('./src/routes/upload');
const backupRouter = require('./src/routes/backup');

const app = express();
const PORT = process.env.PORT || 3001;

// Initialize database
initDatabase();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
app.use('/api/items', itemsRouter);
app.use('/api/locations', locationsRouter);
app.use('/api/categories', categoriesRouter);
app.use('/api/brands', brandsRouter);
app.use('/api/upload', uploadRouter);
app.use('/api/backup', backupRouter);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Home Inventory API is running' });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/api/health`);
  console.log(`Mobile access: http://192.168.0.129:${PORT}/api/health`);
});