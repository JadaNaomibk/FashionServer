// server.js — Express + EJS + tiny REST API, beginner-safe

const path = require('path');
const express = require('express');

const app = express();
const port = Number(process.env.PORT) || 3000;

/* =========================
   1) GLOBAL MIDDLEWARE (order matters)
   ========================= */

// Parse HTML form bodies: <form method="POST">
app.use(express.urlencoded({ extended: true }));
// Parse JSON request bodies: { "name": "...", ... }
app.use(express.json());

// Serve static files (CSS, client JS, images) from /public
app.use(express.static(path.join(__dirname, 'public')));

// Simple logger middleware (you “created” middleware ✅)
app.use((req, res, next) => {
  const t = new Date().toISOString();
  console.log(`[${t}] ${req.method} ${req.url}`);
  req.requestTime = t; // example of adding data onto req object
  next();
});

/* =========================
   2) VIEW ENGINE (EJS)
   ========================= */

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

/* =========================
   3) IN-MEMORY DATA STORE
   ========================= */

const items = [
  // starter example (optional): { id: '1', name:'Tee', brand:'Venus', price:29.99, category:'tops', dropDate:'2025-10-09' }
];

/* =========================
   4) VALIDATION MIDDLEWARE (you created & will use it ✅)
   ========================= */

function validateItem(req, res, next) {
  // Works for both HTML form posts and JSON posts
  const { name, brand, price, category, dropDate } = req.body;

  // Required fields
  if (!name || !brand) {
    // If the form posted here, respond like HTML; if API, respond JSON.
    const wantsJSON = req.headers.accept?.includes('application/json') || req.path.startsWith('/api/');
    const msg = 'name and brand are required';
    return wantsJSON
      ? res.status(400).json({ error: msg })
      : res.status(400).send(`<p>${msg}. <a href="/">Back</a></p>`);
  }

  // price must be non-negative number if provided
  if (price !== undefined && price !== '') {
    const n = Number(price);
    if (!Number.isFinite(n) || n < 0) {
      const wantsJSON = req.headers.accept?.includes('application/json') || req.path.startsWith('/api/');
      const msg = 'price must be a non-negative number (e.g., 49.99)';
      return wantsJSON
        ? res.status(400).json({ error: msg })
        : res.status(400).send(`<p>${msg}. <a href="/">Back</a></p>`);
    }
    // normalize price to a Number for storage
    req.body.price = n;
  }

  // dropDate pattern check if provided
  if (dropDate && !/^\d{4}-\d{2}-\d{2}$/.test(String(dropDate))) {
    const wantsJSON = req.headers.accept?.includes('application/json') || req.path.startsWith('/api/');
    const msg = 'dropDate must look like YYYY-MM-DD (e.g., 2025-10-09)';
    return wantsJSON
      ? res.status(400).json({ error: msg })
      : res.status(400).send(`<p>${msg}. <a href="/">Back</a></p>`);
  }

  next();
}

/* =========================
   5) ROUTES
   ========================= */

// View: render page with server-side EJS (satisfies "template engine")
app.get('/', (req, res) => {
  res.render('index', { items }); // pass items to the template
});

// REST API: list items
app.get('/api/items', (req, res) => {
  res.json({ data: items, count: items.length, at: req.requestTime });
});

// REST API: create item (JSON clients)
app.post('/api/items', validateItem, (req, res) => {
  const { name, brand, price, category, dropDate } = req.body;
  const item = {
    id: Date.now().toString(), // simple unique-ish id for beginners
    name: String(name).trim(),
    brand: String(brand).trim(),
    // only set optional fields if provided
    ...(price !== undefined && price !== '' ? { price: Number(price) } : {}),
    ...(category ? { category: String(category).trim() } : {}),
    ...(dropDate ? { dropDate: String(dropDate).trim() } : {}),
  };
  items.push(item);
  res.status(201).json({ data: item });
});

// HTML form submit: uses same validation, then redirect back to "/"
app.post('/items', validateItem, (req, res) => {
  const { name, brand, price, category, dropDate } = req.body;
  const item = {
    id: Date.now().toString(),
    name: String(name).trim(),
    brand: String(brand).trim(),
    ...(price !== undefined && price !== '' ? { price: Number(price) } : {}),
    ...(category ? { category: String(category).trim() } : {}),
    ...(dropDate ? { dropDate: String(dropDate).trim() } : {}),
  };
  items.push(item);
  return res.redirect('/'); // good UX for classic form post
});

/* =========================
   6) 404 + ERROR HANDLERS (best practice)
   ========================= */

app.use((req, res) => {
  res.status(404).send('<h1>404 Not Found</h1>');
});

app.use((err, _req, res, _next) => {
  console.error('unexpected error:', err);
  res.status(500).send('<h1>500 Internal Server Error</h1>');
});

/* =========================
   7) START SERVER
   ========================= */

app.listen(port, () => {
  console.log(`server listening at http://localhost:${port}`);
});
