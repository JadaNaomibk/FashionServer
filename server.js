// server.js — one-page app, no EJS. keep it tiny + working.
const express = require('express');
const path = require('path');
const app = express();
const port = Number(process.env.PORT) || 3000;

// body parsers so form + JSON both work
app.use(express.urlencoded({ extended: true })); // handles <form method="POST">
app.use(express.json());                         // handles JSON bodies

// serve my static site
app.use(express.static(path.join(__dirname, 'public')));

// baby logger so i can see traffic
app.use((req, _res, next) => {
  console.log(new Date().toISOString(), req.method, req.originalUrl);
  next();
});

// in-memory “db” — good enough for SBA
let nextId = 3;
const items = [
  { id: 1, name: 'Chrome Hoodie', brand: 'JadaNaomi', price: 120, category: 'tops',    dropDate: '2025-10-01' },
  { id: 2, name: 'Metallic Pastel Skirt', brand: 'JadaNaomi', price: 180, category: 'bottoms', dropDate: '2025-10-05' }
];

// tiny validator — required name/brand, price must be >= 0 if provided
function validateItem(req, res, next) {
  const b = req.body || {};
  const name = (b.name || '').toString().trim();
  const brand = (b.brand || '').toString().trim();
  const category = (b.category || '').toString().trim();
  const dropDate = (b.dropDate || '').toString().trim();

  let price = b.price;
  const errors = [];
  if (!name) errors.push('name is required');
  if (!brand) errors.push('brand is required');

  if (price === '' || price === undefined || price === null) {
    price = null;
  } else {
    const n = Number.parseFloat(price);
    if (Number.isNaN(n) || n < 0) errors.push('price must be a non-negative number (or leave it blank)');
    else price = n;
  }

  if (errors.length) {
    // since i’m not using templates, i’ll just send JSON on error
    return res.status(400).json({ ok: false, errors });
  }

  req.validItem = { name, brand, price, category, dropDate };
  next();
}

// API: list all items
app.get('/api/items', (_req, res) => {
  res.json({ ok: true, count: items.length, data: items });
});

// API: create item (AJAX path)
app.post('/api/items', validateItem, (req, res) => {
  const newItem = { id: nextId++, ...req.validItem };
  items.push(newItem);
  res.status(201).json({ ok: true, data: newItem });
});

// classic HTML form submit path (no JS needed on front-end)
app.post('/items', validateItem, (req, res) => {
  const newItem = { id: nextId++, ...req.validItem };
  items.push(newItem);
  // good old redirect back to the page so i see the new list
  res.redirect('/');
});

// fallback 404
app.use((_req, res) => res.status(404).send('<h1>404 Not Found</h1>'));

// centralized error safety net
app.use((err, _req, res, _next) => {
  console.error('unexpected error:', err);
  res.status(500).send('<h1>500 Internal Server Error</h1>');
});

app.listen(port, () => {
  console.log(`server listening at http://localhost:${port}`);
});
