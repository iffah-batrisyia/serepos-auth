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

// Bina jadual pengguna (customers & staff) secara automatik
const initDB = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS serepos_users (
      id SERIAL PRIMARY KEY,
      name VARCHAR(150) NOT NULL,
      email VARCHAR(150) UNIQUE NOT NULL,
      password VARCHAR(150) DEFAULT '123456',
      role VARCHAR(50) DEFAULT 'customer',
      reward_points INT DEFAULT 0
    );
  `);
  // Masukkan 1 akaun Staff lalai untuk ujian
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

// API Rekod / Daftar Pengguna dari Frontend
app.post('/api/sync-user', async (req, res) => {
  const { name, email, role } = req.body;
  try {
    const existing = await pool.query('SELECT * FROM serepos_users WHERE email = $1', [email]);
    if (existing.rows.length > 0) {
      const u = existing.rows[0];
      return res.json({ name: u.name, email: u.email, role: u.role, rewardPoints: u.reward_points });
    }
    const inserted = await pool.query(
      'INSERT INTO serepos_users (name, email, role, reward_points) VALUES ($1, $2, $3, 0) RETURNING *',
      [name, email, role || 'customer']
    );
    const u = inserted.rows[0];
    res.json({ name: u.name, email: u.email, role: u.role, rewardPoints: u.reward_points });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// API Kemaskini Mata Ganjaran (Reward Points)
app.post('/api/update-points', async (req, res) => {
  const { email, points } = req.body;
  try {
    await pool.query('UPDATE serepos_users SET reward_points = $1 WHERE email = $2', [points, email]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Auth Service berjalan di port ${PORT}`));
