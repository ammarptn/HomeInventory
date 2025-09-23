const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, '..', '..', 'database.sqlite');
const db = new Database(dbPath);

// Create tables
const createTables = () => {
  // Categories table
  db.exec(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      description TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Brands table
  db.exec(`
    CREATE TABLE IF NOT EXISTS brands (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      description TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Locations table
  db.exec(`
    CREATE TABLE IF NOT EXISTS locations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      parent_location_id INTEGER,
      description TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (parent_location_id) REFERENCES locations(id)
    )
  `);

  // Items table
  db.exec(`
    CREATE TABLE IF NOT EXISTS items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      brand_id INTEGER,
      category_id INTEGER,
      location_id INTEGER NOT NULL,
      value DECIMAL(10,2),
      purchase_date DATE,
      photo_url TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (brand_id) REFERENCES brands(id),
      FOREIGN KEY (category_id) REFERENCES categories(id),
      FOREIGN KEY (location_id) REFERENCES locations(id)
    )
  `);

  // Migration: Add brand_id column and migrate existing brand data
  try {
    db.exec(`ALTER TABLE items ADD COLUMN brand_id INTEGER`);
  } catch (error) {
    // Column already exists, ignore error
  }

  // Migrate existing brand text data to brands table and update items
  const migrateExistingBrands = () => {
    try {
      // Check if old brand column exists
      const checkColumn = db.prepare(`PRAGMA table_info(items)`);
      const columns = checkColumn.all();
      const hasBrandColumn = columns.some(col => col.name === 'brand');

      if (hasBrandColumn) {
        // Get unique brands from items
        const uniqueBrands = db.prepare(`
          SELECT DISTINCT brand FROM items
          WHERE brand IS NOT NULL AND brand != ''
        `).all();

        // Insert brands into brands table
        const insertBrand = db.prepare(`
          INSERT OR IGNORE INTO brands (name) VALUES (?)
        `);

        uniqueBrands.forEach(row => {
          insertBrand.run(row.brand);
        });

        // Update items to use brand_id
        const updateItem = db.prepare(`
          UPDATE items
          SET brand_id = (SELECT id FROM brands WHERE name = items.brand)
          WHERE brand IS NOT NULL AND brand != ''
        `);
        updateItem.run();

        // Remove old brand column
        db.exec(`
          CREATE TABLE items_new (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            description TEXT,
            brand_id INTEGER,
            category_id INTEGER,
            location_id INTEGER NOT NULL,
            value DECIMAL(10,2),
            purchase_date DATE,
            photo_url TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (brand_id) REFERENCES brands(id),
            FOREIGN KEY (category_id) REFERENCES categories(id),
            FOREIGN KEY (location_id) REFERENCES locations(id)
          );

          INSERT INTO items_new (id, name, description, brand_id, category_id, location_id, value, purchase_date, photo_url, created_at, updated_at)
          SELECT id, name, description, brand_id, category_id, location_id, value, purchase_date, photo_url, created_at, updated_at
          FROM items;

          DROP TABLE items;
          ALTER TABLE items_new RENAME TO items;
        `);
      }
    } catch (error) {
      console.log('Brand migration completed or not needed');
    }
  };

  migrateExistingBrands();

  // Create indexes for search optimization
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_items_name ON items(name);
    CREATE INDEX IF NOT EXISTS idx_items_location ON items(location_id);
    CREATE INDEX IF NOT EXISTS idx_items_category ON items(category_id);
  `);

  console.log('Database tables created successfully');
};

// Seed initial data
const seedData = () => {
  // Check if data already exists
  const categoryCount = db.prepare('SELECT COUNT(*) as count FROM categories').get();
  const brandCount = db.prepare('SELECT COUNT(*) as count FROM brands').get();

  if (categoryCount.count === 0) {
    // Insert default categories
    const insertCategory = db.prepare('INSERT INTO categories (name, description) VALUES (?, ?)');
    const categories = [
      ['Electronics', 'Electronic devices and gadgets'],
      ['Clothing', 'Clothes and accessories'],
      ['Kitchen', 'Kitchen items and appliances'],
      ['Books', 'Books and documents'],
      ['Tools', 'Tools and equipment'],
      ['Furniture', 'Furniture and home decor'],
      ['Sports', 'Sports and fitness equipment'],
      ['Toys', 'Toys and games'],
      ['Other', 'Miscellaneous items']
    ];

    categories.forEach(([name, description]) => {
      insertCategory.run(name, description);
    });

    console.log('Database seeded with initial categories');
  }

  if (brandCount.count === 0) {
    // Insert default brands
    const insertBrand = db.prepare('INSERT INTO brands (name, description) VALUES (?, ?)');
    const brands = [
      ['Apple', 'Consumer electronics and software'],
      ['Samsung', 'Electronics and appliances'],
      ['Sony', 'Electronics and entertainment'],
      ['LG', 'Electronics and appliances'],
      ['Nike', 'Sportswear and footwear'],
      ['Adidas', 'Sportswear and footwear'],
      ['IKEA', 'Furniture and home goods'],
      ['Generic', 'No specific brand']
    ];

    brands.forEach(([name, description]) => {
      insertBrand.run(name, description);
    });

    console.log('Database seeded with initial brands');
  }

  const locationCount = db.prepare('SELECT COUNT(*) as count FROM locations').get();
  if (locationCount.count === 0) {

    // Insert default locations
    const insertLocation = db.prepare('INSERT INTO locations (name, type, description) VALUES (?, ?, ?)');
    const locations = [
      ['Living Room', 'room', 'Main living area'],
      ['Bedroom', 'room', 'Master bedroom'],
      ['Kitchen', 'room', 'Kitchen area'],
      ['Garage', 'room', 'Storage garage'],
      ['Basement', 'room', 'Basement storage']
    ];

    locations.forEach(([name, type, description]) => {
      insertLocation.run(name, type, description);
    });

    console.log('Database seeded with initial locations');
  }
};

// Initialize database
const initDatabase = () => {
  createTables();
  seedData();
};

module.exports = { db, initDatabase };