import express from 'express';
import { createServer as createViteServer } from 'vite';
import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database('streetsetu.db');

// Initialize Database with Expanded Models
db.exec(`
  CREATE TABLE IF NOT EXISTS vendors (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE,
    password TEXT,
    shop_name TEXT,
    category TEXT,
    latitude REAL,
    longitude REAL,
    is_verified INTEGER DEFAULT 0,
    is_open INTEGER DEFAULT 1,
    opening_time TEXT DEFAULT '09:00',
    closing_time TEXT DEFAULT '21:00',
    services_description TEXT,
    is_active INTEGER DEFAULT 1,
    tags TEXT
  );

  CREATE TABLE IF NOT EXISTS menu_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    vendor_id INTEGER,
    name TEXT,
    description TEXT,
    price REAL,
    category TEXT,
    is_available INTEGER DEFAULT 1,
    FOREIGN KEY(vendor_id) REFERENCES vendors(id)
  );

  CREATE TABLE IF NOT EXISTS reviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    vendor_id INTEGER,
    user_id INTEGER,
    rating INTEGER,
    comment TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(vendor_id) REFERENCES vendors(id)
  );

  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    vendor_id INTEGER,
    user_id INTEGER,
    total_price REAL,
    pickup_time TEXT,
    status TEXT DEFAULT 'Pending', -- Pending, Accepted, Ready, Completed
    items_json TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(vendor_id) REFERENCES vendors(id)
  );

  CREATE TABLE IF NOT EXISTS favorites (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    vendor_id INTEGER,
    user_id INTEGER,
    UNIQUE(vendor_id, user_id),
    FOREIGN KEY(vendor_id) REFERENCES vendors(id)
  );

  CREATE TABLE IF NOT EXISTS ledger (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    vendor_id INTEGER,
    income REAL DEFAULT 0,
    expenses REAL DEFAULT 0,
    date TEXT,
    FOREIGN KEY(vendor_id) REFERENCES vendors(id)
  );
`);

// Migration: Ensure all columns exist in vendors table
const columns = db.prepare("PRAGMA table_info(vendors)").all() as any[];
const columnNames = columns.map(c => c.name);

const missingColumns = [
  { name: 'is_open', type: 'INTEGER DEFAULT 1' },
  { name: 'opening_time', type: "TEXT DEFAULT '09:00'" },
  { name: 'closing_time', type: "TEXT DEFAULT '21:00'" },
  { name: 'services_description', type: 'TEXT' },
  { name: 'is_active', type: 'INTEGER DEFAULT 1' },
  { name: 'tags', type: 'TEXT' }
];

missingColumns.forEach(col => {
  if (!columnNames.includes(col.name)) {
    try {
      db.prepare(`ALTER TABLE vendors ADD COLUMN ${col.name} ${col.type}`).run();
    } catch (e) {
      console.error(`Error adding column ${col.name}:`, e);
    }
  }
});

// Migration: Ensure menu_items has description
const menuColumns = db.prepare("PRAGMA table_info(menu_items)").all() as any[];
if (!menuColumns.map(c => c.name).includes('description')) {
  db.prepare("ALTER TABLE menu_items ADD COLUMN description TEXT").run();
}

// Seed some data if empty
const vendorCount = db.prepare('SELECT count(*) as count FROM vendors').get() as { count: number };
if (vendorCount.count === 0) {
  const vendors = [
    ['chai_point', 'pass123', 'Chai Point', 'Beverages', 28.6139, 77.2090, 1, 'Fresh ginger tea and snacks.', '07:00', '21:00', 'UPI Accepted, Seating'],
    ['royal_snacks', 'pass123', 'Royal Snacks', 'Food', 28.6145, 77.2085, 1, 'Famous Samosas and Kachoris.', '09:00', '22:00', 'Evening Only, UPI Accepted'],
    ['local_florals', 'pass123', 'Local Florals', 'Flowers', 28.6150, 77.2100, 0, 'Fresh seasonal flowers.', '06:00', '18:00', 'Morning Only'],
    ['mumbai_vada', 'pass123', 'Mumbai Vada Pav', 'Food', 28.6120, 77.2070, 1, 'Spicy Vada Pav and Bhajias.', '10:00', '21:00', 'UPI Accepted'],
    ['south_delight', 'pass123', 'South Delight', 'Food', 28.6160, 77.2110, 1, 'Authentic Dosa and Idli.', '08:00', '20:00', 'Seating, UPI Accepted'],
    ['punjabi_tadka', 'pass123', 'Punjabi Tadka', 'Food', 28.6110, 77.2060, 0, 'Chole Bhature and Lassi.', '09:00', '19:00', 'UPI Accepted'],
    ['sweet_treats', 'pass123', 'Sweet Treats', 'Sweets', 28.6170, 77.2120, 1, 'Traditional Indian sweets.', '10:00', '22:00', 'UPI Accepted']
  ];

  const insertVendor = db.prepare('INSERT INTO vendors (username, password, shop_name, category, latitude, longitude, is_verified, services_description, opening_time, closing_time, tags) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
  vendors.forEach(v => insertVendor.run(...v));
  
  // Seed Menu Items
  const insertMenu = db.prepare('INSERT INTO menu_items (vendor_id, name, description, price, category) VALUES (?, ?, ?, ?, ?)');
  insertMenu.run(1, 'Masala Chai', 'Freshly Prepared with ginger', 20, 'Tea');
  insertMenu.run(1, 'Ginger Tea', 'Organic ginger and tea leaves', 25, 'Tea');
  insertMenu.run(2, 'Special Samosa', 'Crispy and freshly fried', 15, 'Snacks');
  insertMenu.run(2, 'Paneer Kachori', 'Stuffed with fresh paneer', 25, 'Snacks');
  insertMenu.run(4, 'Classic Vada Pav', 'Spicy and freshly made', 30, 'Snacks');
  insertMenu.run(5, 'Masala Dosa', 'Crispy dosa with potato filling', 80, 'Main');

  // Seed Reviews (15 mock reviews)
  const insertReview = db.prepare('INSERT INTO reviews (vendor_id, rating, comment) VALUES (?, ?, ?)');
  const mockReviews = [
    [1, 5, 'Best tea in the morning!'], [1, 4, 'Very refreshing.'], [1, 5, 'Love the ginger flavor.'],
    [2, 5, 'Crispy and hot samosas!'], [2, 4, 'Great evening snack.'],
    [4, 5, 'Reminds me of Mumbai.'], [4, 5, 'Spicy and delicious.'],
    [5, 4, 'Good Dosa, but crowded.'], [5, 5, 'Authentic taste.'],
    [6, 3, 'Average taste.'], [6, 4, 'Good portions.'],
    [7, 5, 'Best Gulab Jamun!'], [7, 5, 'Very fresh sweets.'],
    [1, 4, 'Quick service.'], [2, 5, 'Highly recommended.']
  ];
  mockReviews.forEach(r => insertReview.run(...r));

  // Seed Mock Orders for User 1
  const insertOrder = db.prepare('INSERT INTO orders (vendor_id, user_id, total_price, pickup_time, status, items_json) VALUES (?, ?, ?, ?, ?, ?)');
  insertOrder.run(1, 1, 45, '09:30', 'Completed', JSON.stringify([{ name: 'Masala Chai', price: 20 }, { name: 'Ginger Tea', price: 25 }]));
  insertOrder.run(2, 1, 40, '18:00', 'Ready', JSON.stringify([{ name: 'Special Samosa', price: 15 }, { name: 'Paneer Kachori', price: 25 }]));
  insertOrder.run(4, 1, 30, '13:00', 'Accepted', JSON.stringify([{ name: 'Classic Vada Pav', price: 30 }]));
}

// Distance calculation helper (Haversine)
function getDistance(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371; // Radius of the earth in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

async function startServer() {
  const app = express();
  app.use(express.json());

  // API Routes
  app.get('/api/marketplace', (req, res) => {
    const { lat, lon, radius = 5, sort = 'nearest' } = req.query;
    const userLat = parseFloat(lat as string);
    const userLon = parseFloat(lon as string);

    const vendors = db.prepare(`
      SELECT v.*, 
             (SELECT AVG(rating) FROM reviews WHERE vendor_id = v.id) as avg_rating,
             (SELECT COUNT(*) FROM reviews WHERE vendor_id = v.id) as review_count
      FROM vendors v 
      WHERE v.is_active = 1
    `).all() as any[];

    let results = vendors.map(v => {
      const distance = (userLat && userLon) ? getDistance(userLat, userLon, v.latitude, v.longitude) : 0;
      return { ...v, distance };
    });

    // Filter by radius if location provided
    if (userLat && userLon) {
      results = results.filter(v => v.distance <= parseFloat(radius as string));
    }

    // Sort
    if (sort === 'nearest' && userLat && userLon) {
      results.sort((a, b) => a.distance - b.distance);
    } else if (sort === 'popularity') {
      results.sort((a, b) => (b.avg_rating || 0) - (a.avg_rating || 0));
    }

    res.json(results);
  });

  app.get('/api/vendor/:id/details', (req, res) => {
    const { id } = req.params;
    const vendor = db.prepare(`
      SELECT v.*, 
             (SELECT AVG(rating) FROM reviews WHERE vendor_id = v.id) as avg_rating
      FROM vendors v WHERE v.id = ?
    `).get(id) as any;
    
    const menu = db.prepare('SELECT * FROM menu_items WHERE vendor_id = ?').all(id);
    const reviews = db.prepare('SELECT * FROM reviews WHERE vendor_id = ? ORDER BY timestamp DESC').all(id);
    
    res.json({ vendor, menu, reviews });
  });

  app.get('/api/user/:id/orders', (req, res) => {
    const { id } = req.params;
    const orders = db.prepare(`
      SELECT o.*, v.shop_name 
      FROM orders o 
      JOIN vendors v ON o.vendor_id = v.id 
      WHERE o.user_id = ? 
      ORDER BY o.created_at DESC
    `).all(id);
    res.json(orders);
  });

  app.post('/api/orders', (req, res) => {
    const { vendor_id, user_id, total_price, pickup_time, items } = req.body;
    const result = db.prepare('INSERT INTO orders (vendor_id, user_id, total_price, pickup_time, items_json) VALUES (?, ?, ?, ?, ?)')
      .run(vendor_id, user_id || 1, total_price, pickup_time, JSON.stringify(items));
    res.json({ success: true, order_id: result.lastInsertRowid });
  });

  app.get('/api/vendor/:id/orders', (req, res) => {
    const { id } = req.params;
    const orders = db.prepare('SELECT * FROM orders WHERE vendor_id = ? ORDER BY created_at DESC').all(id);
    res.json(orders);
  });

  app.post('/api/orders/:id/status', (req, res) => {
    const { id } = req.params;
    const { status } = req.body;
    db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, id);
    res.json({ success: true });
  });

  app.post('/api/reviews', (req, res) => {
    const { vendor_id, rating, comment } = req.body;
    db.prepare('INSERT INTO reviews (vendor_id, rating, comment) VALUES (?, ?, ?)').run(vendor_id, rating, comment);
    res.json({ success: true });
  });

  app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    const vendor = db.prepare('SELECT * FROM vendors WHERE username = ? AND password = ?').get(username, password) as any;
    if (vendor) {
      res.json({ success: true, vendor: { id: vendor.id, shop_name: vendor.shop_name, username: vendor.username } });
    } else {
      res.status(401).json({ success: false, message: 'Invalid credentials' });
    }
  });

  app.get('/api/vendor/:id/dashboard', (req, res) => {
    const { id } = req.params;
    const vendor = db.prepare('SELECT * FROM vendors WHERE id = ?').get(id) as any;
    const ledger = db.prepare('SELECT * FROM ledger WHERE vendor_id = ? ORDER BY date DESC').all(id);
    const totals = db.prepare('SELECT SUM(income) as total_income, SUM(expenses) as total_expenses FROM ledger WHERE vendor_id = ?').get(id) as any;
    
    res.json({
      vendor,
      ledger,
      totals: {
        income: totals.total_income || 0,
        expenses: totals.total_expenses || 0,
        profit: (totals.total_income || 0) - (totals.total_expenses || 0)
      }
    });
  });

  app.post('/api/vendor/:id/status', (req, res) => {
    const { id } = req.params;
    const { is_open } = req.body;
    db.prepare('UPDATE vendors SET is_open = ? WHERE id = ?').run(is_open ? 1 : 0, id);
    res.json({ success: true });
  });

  app.post('/api/vendor/:id/ledger', (req, res) => {
    const { id } = req.params;
    const { income, expenses, date } = req.body;
    db.prepare('INSERT INTO ledger (vendor_id, income, expenses, date) VALUES (?, ?, ?, ?)').run(id, income, expenses, date);
    res.json({ success: true });
  });

  // Admin: Verify Vendor
  app.post('/api/admin/verify/:id', (req, res) => {
    const { id } = req.params;
    const { is_verified } = req.body;
    db.prepare('UPDATE vendors SET is_verified = ? WHERE id = ?').run(is_verified ? 1 : 0, id);
    res.json({ success: true });
  });

  // Vite integration
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = 3000;
  app.post('/api/favorites/toggle', (req, res) => {
  const { vendor_id, user_id } = req.body;
  const existing = db.prepare('SELECT id FROM favorites WHERE vendor_id = ? AND user_id = ?').get(vendor_id, user_id);
  if (existing) {
    db.prepare('DELETE FROM favorites WHERE vendor_id = ? AND user_id = ?').run(vendor_id, user_id);
    res.json({ status: 'removed' });
  } else {
    db.prepare('INSERT INTO favorites (vendor_id, user_id) VALUES (?, ?)').run(vendor_id, user_id);
    res.json({ status: 'added' });
  }
});

app.get('/api/favorites/:user_id', (req, res) => {
  const favorites = db.prepare('SELECT vendor_id FROM favorites WHERE user_id = ?').all(req.params.user_id);
  res.json(favorites.map((f: any) => f.vendor_id));
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`Street Setu Server running on http://localhost:${PORT}`);
  });
}

startServer();
