import { Router } from 'express';
import { query } from '../config/db.js';
import { adjustPriceByDemandSupply, getLeaderboard } from '../services/marketService.js';

const router = Router();

const calcPortfolioValue = async (userId) => {
  const r = await query(
    `SELECT COALESCE(SUM(p.quantity * s.current_price), 0) AS portfolio_value
     FROM portfolio p
     JOIN stocks s ON s.id = p.stock_id
     WHERE p.user_id = $1`,
    [userId]
  );
  return Number(r.rows[0].portfolio_value);
};

router.get('/dashboard', async (req, res) => {
  const userId = req.user.id;
  const user = await query('SELECT id, name, balance FROM users WHERE id = $1', [userId]);
  const balance = Number(user.rows[0].balance);
  const portfolioValue = await calcPortfolioValue(userId);
  const netWorth = balance + portfolioValue;
  const pnl = netWorth - 1000000;
  const pnlPct = (pnl / 1000000) * 100;

  return res.json({
    cashBalance: balance,
    portfolioValue,
    netWorth,
    profitLoss: Number(pnl.toFixed(2)),
    profitLossPct: Number(pnlPct.toFixed(2))
  });
});

router.get('/stocks', async (_req, res) => {
  const stocks = await query('SELECT id, name, current_price, price_change FROM stocks ORDER BY name ASC');
  return res.json(stocks.rows);
});

router.post('/trades', async (req, res) => {
  const { stockId, type, qty } = req.body;
  const userId = req.user.id;

  if (!stockId || !['buy', 'sell'].includes(type) || !Number.isInteger(qty) || qty <= 0) {
    return res.status(400).json({ message: 'Invalid trade payload' });
  }

  await query('BEGIN');
  try {
    const userRes = await query('SELECT * FROM users WHERE id = $1 FOR UPDATE', [userId]);
    const stockRes = await query('SELECT * FROM stocks WHERE id = $1 FOR UPDATE', [stockId]);
    const portRes = await query('SELECT * FROM portfolio WHERE user_id = $1 AND stock_id = $2 FOR UPDATE', [userId, stockId]);

    const user = userRes.rows[0];
    const stock = stockRes.rows[0];
    const holding = portRes.rows[0];

    if (!stock) {
      await query('ROLLBACK');
      return res.status(404).json({ message: 'Stock not found' });
    }

    const tradePrice = Number(stock.current_price);
    const tradeValue = tradePrice * qty;

    if (type === 'buy') {
      if (Number(user.balance) < tradeValue) {
        await query('ROLLBACK');
        return res.status(400).json({ message: 'Insufficient balance' });
      }

      const newBalance = Number(user.balance) - tradeValue;
      await query('UPDATE users SET balance = $1 WHERE id = $2', [newBalance.toFixed(2), userId]);

      if (holding) {
        const newQty = holding.quantity + qty;
        const newAvg = ((Number(holding.avg_price) * holding.quantity + tradeValue) / newQty).toFixed(2);
        await query('UPDATE portfolio SET quantity = $1, avg_price = $2 WHERE user_id = $3 AND stock_id = $4', [newQty, newAvg, userId, stockId]);
      } else {
        await query('INSERT INTO portfolio (user_id, stock_id, quantity, avg_price) VALUES ($1, $2, $3, $4)', [userId, stockId, qty, tradePrice.toFixed(2)]);
      }
    }

    if (type === 'sell') {
      if (!holding || holding.quantity < qty) {
        await query('ROLLBACK');
        return res.status(400).json({ message: 'Insufficient quantity' });
      }

      const newBalance = Number(user.balance) + tradeValue;
      await query('UPDATE users SET balance = $1 WHERE id = $2', [newBalance.toFixed(2), userId]);

      const remaining = holding.quantity - qty;
      if (remaining === 0) {
        await query('DELETE FROM portfolio WHERE user_id = $1 AND stock_id = $2', [userId, stockId]);
      } else {
        await query('UPDATE portfolio SET quantity = $1 WHERE user_id = $2 AND stock_id = $3', [remaining, userId, stockId]);
      }
    }

    await query('INSERT INTO transactions (user_id, stock_id, type, qty, price) VALUES ($1, $2, $3, $4, $5)', [userId, stockId, type, qty, tradePrice.toFixed(2)]);

    await query('COMMIT');

    const updatedStock = await adjustPriceByDemandSupply(stockId, type, qty);
    req.app.get('io').emit('stock:update', updatedStock);
    req.app.get('io').emit('leaderboard:update', await getLeaderboard());

    return res.status(201).json({ message: 'Trade successful' });
  } catch (error) {
    await query('ROLLBACK');
    return res.status(500).json({ message: 'Trade failed', error: error.message });
  }
});

router.get('/portfolio', async (req, res) => {
  const rows = await query(
    `SELECT s.id as stock_id,
            s.name,
            p.quantity,
            p.avg_price,
            s.current_price,
            (p.quantity * (s.current_price - p.avg_price)) AS profit_loss
     FROM portfolio p
     JOIN stocks s ON s.id = p.stock_id
     WHERE p.user_id = $1
     ORDER BY s.name`,
    [req.user.id]
  );

  return res.json(rows.rows);
});

router.get('/transactions', async (req, res) => {
  const rows = await query(
    `SELECT t.id, t.type, t.qty, t.price, t.created_at, s.name as stock_name
     FROM transactions t
     JOIN stocks s ON s.id = t.stock_id
     WHERE t.user_id = $1
     ORDER BY t.created_at DESC`,
    [req.user.id]
  );

  return res.json(rows.rows);
});

router.get('/leaderboard', async (_req, res) => {
  return res.json(await getLeaderboard());
});

export default router;
