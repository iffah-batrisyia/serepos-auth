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

// Bina jadual pengguna secara automatik & masukkan 1 akaun admin ujian
const initDB = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS auth_users (
      id SERIAL PRIMARY KEY,
      username VARCHAR(100) UNIQUE NOT NULL,
      password VARCHAR(100) NOT NULL,
      role VARCHAR(50) DEFAULT 'staff'
    );
  `);
  await pool.query(`
    INSERT INTO auth_users (username, password, role)
    VALUES ('admin', 'admin123', 'admin')
    ON CONFLICT (username) DO NOTHING;
  `);
};
initDB().catch(err => console.error('Ralat DB Auth:', err));

app.get('/', (req, res) => {
  res.json({ service: 'SEREPOS Auth Service', status: 'Online' });
});

// API untuk Daftar Pengguna Baru
app.post('/api/register', async (req, res) => {
  const { username, password, role } = req.body;
  try {
    const result = await pool.query(
      'INSERT INTO auth_users (username, password, role) VALUES ($1, $2, $3) RETURNING id, username, role',
      [username, password, role || 'staff']
    );
    res.json({ success: true, user: result.rows[0] });
  } catch (err) {
    res.status(400).json({ success: false, message: 'Nama pengguna sudah wujud' });
  }
});

// API untuk Log Masuk (Login)
app.post('/api/login', async (req, res) => {
  const { username, password } = req.body;
  try {
    const result = await pool.query(
      'SELECT id, username, role FROM auth_users WHERE username = $1 AND password = $2',
      [username, password]
    );
    if (result.rows.length > 0) {
      res.json({ success: true, user: result.rows[0] });
    } else {
      res.status(401).json({ success: false, message: 'Nama pengguna atau kata laluan salah' });
    }
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Auth Service berjalan di port ${PORT}`));
