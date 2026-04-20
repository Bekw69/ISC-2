require('dotenv').config()
const express = require('express')
const cors = require('cors')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const { Pool } = require('pg')

const app = express()
const PORT = process.env.PORT || 4000
const JWT_SECRET = process.env.JWT_SECRET

// Support both DATABASE_URL (Neon/Render) and individual env vars (local)
const db = process.env.DATABASE_URL
  ? new Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } })
  : new Pool({
      host: process.env.DB_HOST,
      port: process.env.DB_PORT,
      database: process.env.DB_NAME,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
    })

// Full schema creation — safe to run on both fresh and existing databases
async function initDB() {
  await db.query(`
    CREATE TABLE IF NOT EXISTS users (
      id               SERIAL PRIMARY KEY,
      email            VARCHAR(255) UNIQUE NOT NULL,
      password         TEXT NOT NULL,
      name             VARCHAR(255) NOT NULL,
      role             VARCHAR(20) DEFAULT 'client',
      payment_details  TEXT,
      is_banned        BOOLEAN DEFAULT FALSE,
      created_at       TIMESTAMPTZ DEFAULT NOW()
    )
  `)
  await db.query(`
    CREATE TABLE IF NOT EXISTS services (
      id          SERIAL PRIMARY KEY,
      title       VARCHAR(500) NOT NULL,
      description TEXT NOT NULL,
      price       NUMERIC NOT NULL,
      category    VARCHAR(100) DEFAULT 'Other',
      seller_id   INT REFERENCES users(id) ON DELETE CASCADE,
      created_at  TIMESTAMPTZ DEFAULT NOW()
    )
  `)
  await db.query(`
    CREATE TABLE IF NOT EXISTS orders (
      id             SERIAL PRIMARY KEY,
      service_id     INT REFERENCES services(id),
      buyer_id       INT REFERENCES users(id),
      requirements   TEXT DEFAULT '',
      status         VARCHAR(30) DEFAULT 'pending',
      dispute_reason TEXT,
      created_at     TIMESTAMPTZ DEFAULT NOW()
    )
  `)
  await db.query(`
    CREATE TABLE IF NOT EXISTS reviews (
      id           SERIAL PRIMARY KEY,
      order_id     INT UNIQUE REFERENCES orders(id) ON DELETE CASCADE,
      reviewer_id  INT REFERENCES users(id),
      service_id   INT REFERENCES services(id) ON DELETE CASCADE,
      rating       INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
      comment      TEXT DEFAULT '',
      created_at   TIMESTAMPTZ DEFAULT NOW()
    )
  `)
  // Safe migrations for existing databases
  await db.query(`ALTER TABLE orders ADD COLUMN IF NOT EXISTS dispute_reason TEXT`)
  await db.query(`ALTER TABLE users  ADD COLUMN IF NOT EXISTS payment_details TEXT`)
  await db.query(`ALTER TABLE users  ADD COLUMN IF NOT EXISTS is_banned BOOLEAN DEFAULT FALSE`)
}
initDB().catch(e => console.error('DB init error:', e.message))

// CORS: allow localhost dev + any Vercel/custom domain from env
const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',').map(s => s.trim())
  : ['http://localhost:5173', 'http://localhost:5174']

app.use(cors({
  origin: (origin, cb) => {
    if (!origin || allowedOrigins.includes(origin)) cb(null, true)
    else cb(new Error('Not allowed by CORS'))
  },
  credentials: true,
}))
app.use(express.json())

function auth(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1]
  if (!token) return res.status(401).json({ message: 'No token' })
  try { req.user = jwt.verify(token, JWT_SECRET); next() }
  catch { res.status(401).json({ message: 'Invalid token' }) }
}

function adminOnly(req, res, next) {
  if (req.user.role !== 'admin') return res.status(403).json({ message: 'Forbidden' })
  next()
}

// ─── Auth ────────────────────────────────────────────────────────────────────

app.post('/api/auth/register', async (req, res) => {
  const { email, password, name, role } = req.body
  if (!email || !password || !name) return res.status(400).json({ message: 'All fields required' })
  try {
    const hash = await bcrypt.hash(password, 10)
    const { rows } = await db.query(
      'INSERT INTO users (email, password, name, role) VALUES ($1,$2,$3,$4) RETURNING id, email, name, role',
      [email, hash, name, role || 'client']
    )
    const user = rows[0]
    const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '7d' })
    res.json({ token, user })
  } catch (e) {
    if (e.code === '23505') return res.status(409).json({ message: 'Email already exists' })
    res.status(500).json({ message: 'Server error' })
  }
})

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body
  try {
    const { rows } = await db.query('SELECT * FROM users WHERE email=$1', [email])
    if (!rows.length) return res.status(401).json({ message: 'Invalid credentials' })
    const user = rows[0]
    if (user.is_banned) return res.status(403).json({ message: 'Аккаунтыңыз бұғатталған. Әкімшіге хабарласыңыз.' })
    if (!await bcrypt.compare(password, user.password)) return res.status(401).json({ message: 'Invalid credentials' })
    const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '7d' })
    res.json({ token, user: { id: user.id, email: user.email, name: user.name, role: user.role } })
  } catch { res.status(500).json({ message: 'Server error' }) }
})

app.get('/api/me', auth, async (req, res) => {
  try {
    const { rows } = await db.query('SELECT id, email, name, role, payment_details FROM users WHERE id=$1', [req.user.id])
    res.json(rows[0])
  } catch { res.status(500).json({ message: 'Server error' }) }
})

app.put('/api/me/name', auth, async (req, res) => {
  const { name } = req.body
  if (!name?.trim()) return res.status(400).json({ message: 'Аты бос болмауы керек' })
  try {
    await db.query('UPDATE users SET name=$1 WHERE id=$2', [name.trim(), req.user.id])
    res.json({ message: 'Saved', name: name.trim() })
  } catch { res.status(500).json({ message: 'Server error' }) }
})

app.put('/api/me/payment', auth, async (req, res) => {
  if (req.user.role !== 'student') return res.status(403).json({ message: 'Only students' })
  const { payment_details } = req.body
  if (!payment_details?.bank || !payment_details?.card || !payment_details?.holder)
    return res.status(400).json({ message: 'Барлық өрістерді толтырыңыз' })
  try {
    await db.query('UPDATE users SET payment_details=$1 WHERE id=$2', [JSON.stringify(payment_details), req.user.id])
    res.json({ message: 'Saved' })
  } catch { res.status(500).json({ message: 'Server error' }) }
})

// ─── Services ────────────────────────────────────────────────────────────────

app.get('/api/services', async (req, res) => {
  const { category, search, minPrice, maxPrice, minRating } = req.query
  let query = `
    SELECT s.*, u.name AS seller_name,
      COALESCE(ROUND(AVG(r.rating)::numeric, 1), 0) AS avg_rating,
      COUNT(r.id)::int AS review_count
    FROM services s
    JOIN users u ON s.seller_id = u.id
    LEFT JOIN reviews r ON r.service_id = s.id
    WHERE u.is_banned = FALSE
  `
  const params = []
  if (category)  { params.push(category);        query += ` AND s.category=$${params.length}` }
  if (search)    { params.push(`%${search}%`);   query += ` AND (s.title ILIKE $${params.length} OR s.description ILIKE $${params.length})` }
  if (minPrice)  { params.push(Number(minPrice)); query += ` AND s.price >= $${params.length}` }
  if (maxPrice)  { params.push(Number(maxPrice)); query += ` AND s.price <= $${params.length}` }
  query += ' GROUP BY s.id, u.name'
  if (minRating) { params.push(Number(minRating)); query += ` HAVING COALESCE(AVG(r.rating), 0) >= $${params.length}` }
  query += ' ORDER BY s.created_at DESC'
  try {
    const { rows } = await db.query(query, params)
    res.json(rows)
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }) }
})

app.get('/api/services/:id', async (req, res) => {
  try {
    const { rows } = await db.query(`
      SELECT s.*, u.name AS seller_name,
        COALESCE(ROUND(AVG(r.rating)::numeric, 1), 0) AS avg_rating,
        COUNT(r.id)::int AS review_count
      FROM services s
      JOIN users u ON s.seller_id = u.id
      LEFT JOIN reviews r ON r.service_id = s.id
      WHERE s.id = $1
      GROUP BY s.id, u.name
    `, [req.params.id])
    if (!rows.length) return res.status(404).json({ message: 'Not found' })
    res.json(rows[0])
  } catch { res.status(500).json({ message: 'Server error' }) }
})

app.post('/api/services', auth, async (req, res) => {
  if (req.user.role !== 'student') return res.status(403).json({ message: 'Only students can post services' })
  const { title, description, price, category } = req.body
  if (!title || !description || !price) return res.status(400).json({ message: 'All fields required' })
  try {
    const { rows } = await db.query(
      'INSERT INTO services (title, description, price, category, seller_id) VALUES ($1,$2,$3,$4,$5) RETURNING *',
      [title, description, price, category || 'Other', req.user.id]
    )
    res.status(201).json(rows[0])
  } catch { res.status(500).json({ message: 'Server error' }) }
})

app.put('/api/services/:id', auth, async (req, res) => {
  const { title, description, price, category } = req.body
  try {
    const { rows } = await db.query(
      'UPDATE services SET title=$1, description=$2, price=$3, category=$4 WHERE id=$5 AND seller_id=$6 RETURNING *',
      [title, description, price, category, req.params.id, req.user.id]
    )
    if (!rows.length) return res.status(403).json({ message: 'Not allowed' })
    res.json(rows[0])
  } catch { res.status(500).json({ message: 'Server error' }) }
})

app.delete('/api/services/:id', auth, async (req, res) => {
  try {
    await db.query('DELETE FROM services WHERE id=$1 AND seller_id=$2', [req.params.id, req.user.id])
    res.json({ message: 'Deleted' })
  } catch { res.status(500).json({ message: 'Server error' }) }
})

// ─── Orders ──────────────────────────────────────────────────────────────────

app.post('/api/orders', auth, async (req, res) => {
  const { service_id, requirements } = req.body
  if (!service_id) return res.status(400).json({ message: 'service_id required' })
  try {
    const { rows } = await db.query(
      'INSERT INTO orders (service_id, buyer_id, requirements) VALUES ($1,$2,$3) RETURNING *',
      [service_id, req.user.id, requirements || '']
    )
    res.status(201).json(rows[0])
  } catch { res.status(500).json({ message: 'Server error' }) }
})

app.get('/api/orders', auth, async (req, res) => {
  try {
    const { rows } = await db.query(`
      SELECT o.*, s.title AS service_title, s.price, u.name AS seller_name,
        EXISTS(SELECT 1 FROM reviews r WHERE r.order_id = o.id) AS has_review
      FROM orders o
      JOIN services s ON o.service_id = s.id
      JOIN users u ON s.seller_id = u.id
      WHERE o.buyer_id = $1
      ORDER BY o.created_at DESC
    `, [req.user.id])
    res.json(rows)
  } catch { res.status(500).json({ message: 'Server error' }) }
})

app.get('/api/orders/incoming', auth, async (req, res) => {
  try {
    const { rows } = await db.query(`
      SELECT o.*, s.title AS service_title, s.price, u.name AS buyer_name
      FROM orders o
      JOIN services s ON o.service_id = s.id
      JOIN users u ON o.buyer_id = u.id
      WHERE s.seller_id = $1
      ORDER BY o.created_at DESC
    `, [req.user.id])
    res.json(rows)
  } catch { res.status(500).json({ message: 'Server error' }) }
})

app.get('/api/orders/:id/seller-payment', auth, async (req, res) => {
  try {
    const { rows } = await db.query(`
      SELECT u.payment_details, u.name AS seller_name, s.price
      FROM orders o
      JOIN services s ON o.service_id = s.id
      JOIN users u ON s.seller_id = u.id
      WHERE o.id = $1 AND o.buyer_id = $2 AND o.status = 'work_done'
    `, [req.params.id, req.user.id])
    if (!rows.length) return res.status(403).json({ message: 'Not allowed or order not ready' })
    if (!rows[0].payment_details) return res.status(404).json({ message: 'Продавец реквизиттерін қоспаған' })
    let details
    try { details = JSON.parse(rows[0].payment_details) }
    catch { details = { bank: rows[0].payment_details } }
    res.json({ details, seller_name: rows[0].seller_name, price: rows[0].price })
  } catch { res.status(500).json({ message: 'Server error' }) }
})

app.delete('/api/orders/:id', auth, async (req, res) => {
  try {
    await db.query(`DELETE FROM orders WHERE id=$1 AND buyer_id=$2 AND status='pending'`, [req.params.id, req.user.id])
    res.json({ message: 'Deleted' })
  } catch { res.status(500).json({ message: 'Server error' }) }
})

app.patch('/api/orders/:id/status', auth, async (req, res) => {
  const { status } = req.body
  try {
    if (req.user.role === 'admin') {
      const { rows } = await db.query('UPDATE orders SET status=$1 WHERE id=$2 RETURNING id', [status, req.params.id])
      if (!rows.length) return res.status(404).json({ message: 'Not found' })
      return res.json({ message: 'Updated' })
    }
    const sellerTransitions = { accepted: 'pending', rejected: 'pending', work_done: 'accepted', completed: 'payment_sent' }
    if (sellerTransitions[status] !== undefined) {
      if (status === 'work_done') {
        const { rows: u } = await db.query('SELECT payment_details FROM users WHERE id=$1', [req.user.id])
        if (!u[0]?.payment_details) return res.status(400).json({ message: 'Алдымен реквизиттерді қосыңыз' })
      }
      const { rows } = await db.query(`
        UPDATE orders SET status=$1
        WHERE id=$2 AND service_id IN (SELECT id FROM services WHERE seller_id=$3) AND status=$4
        RETURNING id
      `, [status, req.params.id, req.user.id, sellerTransitions[status]])
      if (!rows.length) return res.status(403).json({ message: 'Not allowed' })
      return res.json({ message: 'Updated' })
    }
    if (status === 'payment_sent') {
      const { rows } = await db.query(
        `UPDATE orders SET status='payment_sent' WHERE id=$1 AND buyer_id=$2 AND status='work_done' RETURNING id`,
        [req.params.id, req.user.id]
      )
      if (!rows.length) return res.status(403).json({ message: 'Not allowed' })
      return res.json({ message: 'Updated' })
    }
    res.status(400).json({ message: 'Invalid transition' })
  } catch { res.status(500).json({ message: 'Server error' }) }
})

app.post('/api/orders/:id/dispute', auth, async (req, res) => {
  const { reason } = req.body
  if (!reason?.trim()) return res.status(400).json({ message: 'Reason required' })
  try {
    const { rows } = await db.query(`
      UPDATE orders SET status='disputed', dispute_reason=$1
      WHERE id=$2 AND buyer_id=$3 AND status IN ('work_done','payment_sent')
      RETURNING id
    `, [reason, req.params.id, req.user.id])
    if (!rows.length) return res.status(403).json({ message: 'Not allowed' })
    res.json({ message: 'Dispute opened' })
  } catch { res.status(500).json({ message: 'Server error' }) }
})

// ─── Reviews ─────────────────────────────────────────────────────────────────

app.post('/api/reviews', auth, async (req, res) => {
  const { order_id, rating, comment } = req.body
  if (!order_id || !rating) return res.status(400).json({ message: 'order_id and rating required' })
  try {
    const { rows: orderRows } = await db.query(
      `SELECT service_id FROM orders WHERE id=$1 AND buyer_id=$2 AND status='completed'`,
      [order_id, req.user.id]
    )
    if (!orderRows.length) return res.status(403).json({ message: 'Not allowed' })
    const { rows } = await db.query(
      `INSERT INTO reviews (order_id, reviewer_id, service_id, rating, comment)
       VALUES ($1,$2,$3,$4,$5)
       ON CONFLICT (order_id) DO UPDATE SET rating=$4, comment=$5 RETURNING *`,
      [order_id, req.user.id, orderRows[0].service_id, rating, comment || '']
    )
    res.status(201).json(rows[0])
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }) }
})

app.get('/api/reviews/service/:id', async (req, res) => {
  try {
    const { rows } = await db.query(`
      SELECT r.*, u.name AS reviewer_name
      FROM reviews r JOIN users u ON r.reviewer_id = u.id
      WHERE r.service_id = $1 ORDER BY r.created_at DESC
    `, [req.params.id])
    res.json(rows)
  } catch { res.status(500).json({ message: 'Server error' }) }
})

// ─── User Profiles ────────────────────────────────────────────────────────────

app.get('/api/users/:id', async (req, res) => {
  try {
    const { rows } = await db.query(`
      SELECT u.id, u.name, u.role, u.created_at, u.is_banned,
        COUNT(DISTINCT s.id)::int AS service_count,
        COALESCE(ROUND(AVG(r.rating)::numeric, 1), 0) AS avg_rating,
        COUNT(r.id)::int AS review_count
      FROM users u
      LEFT JOIN services s ON s.seller_id = u.id
      LEFT JOIN reviews r ON r.service_id = s.id
      WHERE u.id = $1 GROUP BY u.id
    `, [req.params.id])
    if (!rows.length) return res.status(404).json({ message: 'Not found' })
    res.json(rows[0])
  } catch { res.status(500).json({ message: 'Server error' }) }
})

app.get('/api/users/:id/services', async (req, res) => {
  try {
    const { rows } = await db.query(`
      SELECT s.*, u.name AS seller_name,
        COALESCE(ROUND(AVG(r.rating)::numeric, 1), 0) AS avg_rating,
        COUNT(r.id)::int AS review_count
      FROM services s
      JOIN users u ON s.seller_id = u.id
      LEFT JOIN reviews r ON r.service_id = s.id
      WHERE s.seller_id = $1
      GROUP BY s.id, u.name ORDER BY s.created_at DESC
    `, [req.params.id])
    res.json(rows)
  } catch { res.status(500).json({ message: 'Server error' }) }
})

app.get('/api/users/:id/reviews', async (req, res) => {
  try {
    const { rows } = await db.query(`
      SELECT r.*, u.name AS reviewer_name, s.title AS service_title
      FROM reviews r
      JOIN users u ON r.reviewer_id = u.id
      JOIN services s ON r.service_id = s.id
      WHERE s.seller_id = $1 ORDER BY r.created_at DESC
    `, [req.params.id])
    res.json(rows)
  } catch { res.status(500).json({ message: 'Server error' }) }
})

// ─── Admin ───────────────────────────────────────────────────────────────────

app.get('/api/admin/users', auth, adminOnly, async (req, res) => {
  try {
    const { rows } = await db.query('SELECT id, email, name, role, is_banned, created_at FROM users ORDER BY id')
    res.json(rows)
  } catch { res.status(500).json({ message: 'Server error' }) }
})

app.patch('/api/admin/users/:id/ban', auth, adminOnly, async (req, res) => {
  const { banned } = req.body
  try {
    await db.query('UPDATE users SET is_banned=$1 WHERE id=$2', [banned, req.params.id])
    res.json({ message: banned ? 'Banned' : 'Unbanned' })
  } catch { res.status(500).json({ message: 'Server error' }) }
})

app.get('/api/admin/orders', auth, adminOnly, async (req, res) => {
  try {
    const { rows } = await db.query(`
      SELECT o.id, o.requirements, o.status, o.dispute_reason, o.created_at,
             s.title AS service_title, s.price,
             buyer.name AS buyer_name, seller.name AS seller_name
      FROM orders o
      JOIN services s ON o.service_id = s.id
      JOIN users buyer ON o.buyer_id = buyer.id
      JOIN users seller ON s.seller_id = seller.id
      ORDER BY o.created_at DESC
    `)
    res.json(rows)
  } catch { res.status(500).json({ message: 'Server error' }) }
})

app.delete('/api/admin/orders/:id', auth, adminOnly, async (req, res) => {
  try {
    await db.query('DELETE FROM orders WHERE id=$1', [req.params.id])
    res.json({ message: 'Deleted' })
  } catch { res.status(500).json({ message: 'Server error' }) }
})

app.listen(PORT, () => console.log(`StudyGig API running on port ${PORT}`))
