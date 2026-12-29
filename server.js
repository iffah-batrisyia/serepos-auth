import express from 'express';
import cors from 'cors';
import pg from 'pg';

const app = express();
app.use(cors());
app.use(express.json());

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

const initDB = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS serepos_users (
      id SERIAL PRIMARY KEY,
      name VARCHAR(150) NOT NULL,
      email VARCHAR(150) UNIQUE NOT NULL,
      password VARCHAR(150) NOT NULL,
      role VARCHAR(50) DEFAULT 'customer',
      reward_points INT DEFAULT 0
    );
  `);
  await pool.query(`
    INSERT INTO serepos_users (name, email, password, role, reward_points)
    VALUES ('Admin Staff', 'staff@serepos.com', 'staff123', 'staff', 0)
    ON CONFLICT (email) DO NOTHING;
  `);
};
initDB().catch(err => console.error('Ralat DB Auth:', err));

app.get('/', (req, res) => {
  res.json({ service: 'SEREPOS Auth Service', status: 'Online' });
});

// 1. API Daftar Akaun Baharu (Register)
app.post('/api/register', async (req, res) => {
  const { name, email, password, role } = req.body;
  try {
    const existing = await pool.query('SELECT id FROM serepos_users WHERE email = $1', [email]);
    if (existing.rows.length > 0) {
      return res.status(400).json({ success: false, message: 'Email ini sudah didaftarkan!' });
    }
    const inserted = await pool.query(
      'INSERT INTO serepos_users (name, email, password, role, reward_points) VALUES ($1, $2, $3, $4, 0) RETURNING name, email, role, reward_points',
      [name, email, password, role || 'customer']
    );
    const u = inserted.rows[0];
    res.json({ success: true, user: { name: u.name, email: u.email, role: u.role, rewardPoints: u.reward_points } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// 2. API Log Masuk (Login)
app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const result = await pool.query(
      'SELECT name, email, role, reward_points FROM serepos_users WHERE email = $1 AND password = $2',
      [email, password]
    );
    if (result.rows.length > 0) {
      const u = result.rows[0];
      res.json({ success: true, user: { name: u.name, email: u.email, role: u.role, rewardPoints: u.reward_points } });
    } else {
      res.status(401).json({ success: false, message: 'Email atau kata laluan salah!' });
    }
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// 3. API Kemaskini Mata Ganjaran
app.post('/api/update-points', async (req, res) => {
  const { email, points } = req.body;
  try {
    await pool.query('UPDATE serepos_users SET reward_points = $1 WHERE email = $2', [points, email]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// API untuk lihat semua pengguna berdaftar di browser
app.get('/api/users', async (req, res) => {
  try {
    const result = await pool.query('SELECT id, name, email, role, reward_points FROM serepos_users ORDER BY id ASC');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Auth Service berjalan di port ${PORT}`));
