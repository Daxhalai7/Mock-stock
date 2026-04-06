import { Router } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { query } from '../config/db.js';

const router = Router();
const defaultBalance = Number(process.env.DEFAULT_BALANCE || 1000000);

const createToken = (user) =>
  jwt.sign({ id: user.id, email: user.email, role: user.role, name: user.name }, process.env.JWT_SECRET, {
    expiresIn: '24h'
  });

router.post('/signup', async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ message: 'name, email, and password are required' });
  }

  const existing = await query('SELECT id FROM users WHERE email = $1', [email]);
  if (existing.rowCount > 0) return res.status(409).json({ message: 'Email already registered' });

  const hashed = await bcrypt.hash(password, 10);
  const result = await query(
    `INSERT INTO users (name, email, password, role, balance)
     VALUES ($1, $2, $3, 'participant', $4)
     RETURNING id, name, email, role, balance`,
    [name, email, hashed, defaultBalance]
  );

  const user = result.rows[0];
  return res.status(201).json({ user, token: createToken(user) });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  const userResult = await query('SELECT * FROM users WHERE email = $1 AND role = $2', [email, 'participant']);
  const user = userResult.rows[0];
  if (!user) return res.status(401).json({ message: 'Invalid credentials' });

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) return res.status(401).json({ message: 'Invalid credentials' });

  const sanitized = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    balance: Number(user.balance)
  };

  return res.json({ user: sanitized, token: createToken(user) });
});

router.post('/admin/login', async (req, res) => {
  const { email, password } = req.body;
  const userResult = await query('SELECT * FROM users WHERE email = $1 AND role = $2', [email, 'admin']);
  const user = userResult.rows[0];
  if (!user) return res.status(401).json({ message: 'Invalid admin credentials' });

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) return res.status(401).json({ message: 'Invalid admin credentials' });

  const sanitized = { id: user.id, name: user.name, email: user.email, role: user.role };
  return res.json({ user: sanitized, token: createToken(user) });
});

export default router;
