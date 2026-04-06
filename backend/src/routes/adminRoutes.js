import { Router } from 'express';
import { query } from '../config/db.js';
import { applyMarketEvent, getLeaderboard } from '../services/marketService.js';

const router = Router();

router.get('/users', async (_req, res) => {
  const users = await query(`SELECT id, name, email, role, balance FROM users ORDER BY id ASC`);
  return res.json(users.rows);
});

router.get('/trades', async (_req, res) => {
  const trades = await query(
    `SELECT t.id, u.name as user_name, s.name as stock_name, t.type, t.qty, t.price, t.created_at
     FROM transactions t
     JOIN users u ON u.id = t.user_id
     JOIN stocks s ON s.id = t.stock_id
     ORDER BY t.created_at DESC`
  );
  return res.json(trades.rows);
});

router.post('/stocks', async (req, res) => {
  const { name, initialPrice } = req.body;
  if (!name || !initialPrice || Number(initialPrice) <= 0) {
    return res.status(400).json({ message: 'Valid name and initialPrice required' });
  }

  const stock = await query(
    `INSERT INTO stocks (name, current_price, price_change)
     VALUES ($1, $2, 0)
     RETURNING *`,
    [name, Number(initialPrice).toFixed(2)]
  );

  req.app.get('io').emit('stock:bulk-update', (await query('SELECT * FROM stocks ORDER BY name')).rows);
  return res.status(201).json(stock.rows[0]);
});

router.put('/stocks/:id', async (req, res) => {
  const { id } = req.params;
  const { name, currentPrice } = req.body;

  const existing = await query('SELECT * FROM stocks WHERE id = $1', [id]);
  if (existing.rowCount === 0) return res.status(404).json({ message: 'Stock not found' });

  const nextName = name ?? existing.rows[0].name;
  const nextPrice = currentPrice ? Number(currentPrice).toFixed(2) : existing.rows[0].current_price;

  const updated = await query(
    `UPDATE stocks SET name = $1, current_price = $2, updated_at = NOW()
     WHERE id = $3 RETURNING *`,
    [nextName, nextPrice, id]
  );

  req.app.get('io').emit('stock:update', updated.rows[0]);
  return res.json(updated.rows[0]);
});

router.post('/events', async (req, res) => {
  const { stockIds, eventType, percentChange } = req.body;
  if (!Array.isArray(stockIds) || stockIds.length === 0) {
    return res.status(400).json({ message: 'stockIds required' });
  }

  const updates = await applyMarketEvent({ stockIds, percentChange: Number(percentChange) });
  req.app.get('io').emit('stock:bulk-update', (await query('SELECT * FROM stocks ORDER BY name')).rows);
  req.app.get('io').emit('leaderboard:update', await getLeaderboard());

  return res.json({ message: `${eventType || 'Market event'} applied`, updates });
});

export default router;
