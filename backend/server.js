// server.js — application entry point: middleware, routes, static frontend, start-up.
require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');

const connectDB = require('./config/db');
const sanitize = require('./middleware/sanitize');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');
const { userFromRequest } = require('./middleware/authMiddleware');

const authRoutes = require('./routes/authRoutes');
const productRoutes = require('./routes/productRoutes');
const orderRoutes = require('./routes/orderRoutes');

const PORT = process.env.PORT || 5000;
const FRONTEND_DIR = path.join(__dirname, '..', 'frontend');
const app = express();

app.disable('x-powered-by');

const allowedOrigins = (process.env.CLIENT_ORIGINS || 'http://localhost:5000,http://127.0.0.1:5000,http://localhost:5500,http://127.0.0.1:5500,http://localhost:3000')
  .split(',').map((s) => s.trim()).filter(Boolean);
app.use(cors({ origin: (origin, cb) => cb(null, !origin || allowedOrigins.includes(origin)), credentials: true }));

// ---------- basic hardening + body parsing ----------
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());
app.use(sanitize);

// ---------- API ----------
app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api', notFound);

// ---------- Admin page guard ----------
async function adminPage(req, res, next) {
  try {
    const user = await userFromRequest(req);
    if (user.role !== 'admin') {
      return res.status(403).send('<!doctype html><meta charset="utf-8"><title>Access denied</title><body style="font-family:sans-serif;text-align:center;padding:12vh 20px"><h1>403 — Access denied</h1><p>This page is for administrators only.</p><p><a href="/index.html">Back to the store</a></p></body>');
    }
    res.sendFile(path.join(FRONTEND_DIR, 'admin.html'));
  } catch (err) {
    if (err.status === 401) return res.redirect('/login.html?next=admin.html');
    next(err);
  }
}
app.get(['/admin', '/admin.html'], adminPage);

// ---------- Frontend (static files) ----------
app.use(express.static(FRONTEND_DIR));
app.use((req, res) => res.status(404).send('Page not found'));

app.use(errorHandler);

// ---------- Start ----------
async function start() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 16) {
    console.error('JWT_SECRET is missing or too short (min 16 characters). Copy .env.example to .env and set it.');
    process.exit(1);
  }
  try {
    await connectDB();
  } catch {
    process.exit(1); 
  }
  app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}  (API: /api, site: /)`));
}

if (require.main === module) start();
module.exports = app;
