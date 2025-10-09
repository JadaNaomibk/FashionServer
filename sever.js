// server.js
// my tiny fashion inventory server — keep it simple, pass the SBA, upgrade later
const express = require('express');
const path = require('path');
const app = express();
const port = process.env.PORT || 3000;

// i want EJS pages
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// let me parse JSON + form bodies
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// serve static files if i add css later
app.use(express.static(path.join(__dirname, 'public')));

// my cute logger so i can see what hits my server
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.originalUrl}`);
  next();
});

// my in-memory "database" — good enough for SBA, Mongo comes later
let nextId = 3;
const items = [
  { id: 1, name: 'Chrome Hoodie', brand: 'JadaNaomi', price: 120, category: 'tops',   dropDate: '2025-10-01' },
  { id: 2, name: 'Metallic Pastel Skirt', brand: 'JadaNaomi', price: 180, category: 'bottoms', dropDate: '2025-10-05' }
];

// quick helper: find item by id
function findItem(id) {
  const n = Number(id);
  if (Number.isNaN(n)) return null;
  return items.find(i => i.id === n) || null;
}

// baby validator — i just want required fields + non-negative price
function validateItem(req, res, next) {
  const { name = '', brand = '', price = '', category = '', dropDate = '' } = req.body || {};
  const clean = {
    name: String(name).trim(),
    brand: String(brand).trim(),
    category: String(category).trim(),
    dropDate: String(dropDate).trim(),
    price: price === '' || price === undefined ? null : Number.parseFloat(price)
  };

  const errors = [];
  if (!clean.name) errors.push('name is required');
  if (!clean.brand) errors.push('brand is required');
  if (clean.price !== null && (Number.isNaN(clean.price) || clean.price < 0)) {
    errors.push('price must be a non-negative number (or leave it blank)');
  }

  if (errors.length) {
    // if the request came from the HTML form, re-render the form with errors
    const wantsHTML = (req.headers.accept || '').includes('text/html');
    if (wantsHTML) {
      return res.status(400).render('newItemForm', { errors, values: req.body });
    }
    // otherwise send JSON errors
    return res.status(400).json({ ok: false, errors });
  }

  req.validItem = clean;
  next();
}

/* --------------------- HTML PAGES --------------------- */

// home page — list my items
app.get('/', (req, res) => {
  res.render('list', { items, created: req.query.created === '1' });
});

// show the "add a new item" form
app.get('/items/new', (req, res) => {
  res.render('newItemForm', { errors: [], values: {} });
});

// handle form submit -> add item -> bounce back to home
app.post('/items', validateItem, (req, res) => {
  const newItem = { id: nextId++, ...req.validItem };
  items.push(newItem);
  res.redirect('/?created=1'); // little success flash on list page
});

/* ---------------------- JSON API ---------------------- */

// list all items
app.get('/api/items', (req, res) => {
  res.json({ ok: true, count: items.length, data: items });
});

// get one item
app.get('/api/items/:id', (req, res) => {
  const found = findItem(req.params.id);
  if (!found) return res.status(404).json({ ok: false, error: 'Item not found' });
  res.json({ ok: true, data: found });
});

// create via JSON (for Postman/fetch)
app.post('/api/items', validateItem, (req, res) => {
  const newItem = { id: nextId++, ...req.validItem };
  items.push(newItem);
  res.status(201).json({ ok: true, data: newItem });
});

/* -------------- 404 + error handlers ----------------- */

app.use((req, res) => {
  const wantsHTML = (req.headers.accept || '').includes('text/html');
  if (wantsHTML) return res.status(404).send('<h1>404 Not Found</h1>');
  return res.status(404).json({ ok: false, error: 'Not Found' });
});

app.use((err, req, res, next) => {
  console.error('unexpected error:', err);
  const wantsHTML = (req.headers.accept || '').includes('text/html');
  if (wantsHTML) return res.status(500).send('<h1>500 Internal Server Error</h1>');
  res.status(500).json({ ok: false, error: 'Internal Server Error' });
});

// let me run it
app.listen(port, () => {
  console.log(`server listening at http://localhost:${port}`);
});
