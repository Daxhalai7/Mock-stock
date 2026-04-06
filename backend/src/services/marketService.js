import { query } from '../config/db.js';

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export const adjustPriceByDemandSupply = async (stockId, type, qty) => {
  const incrementField = type === 'buy' ? 'demand_volume' : 'supply_volume';
  await query(`UPDATE stocks SET ${incrementField} = ${incrementField} + $1 WHERE id = $2`, [qty, stockId]);

  const stockResult = await query('SELECT * FROM stocks WHERE id = $1', [stockId]);
  const stock = stockResult.rows[0];
  if (!stock) return null;

  const demand = Number(stock.demand_volume);
  const supply = Number(stock.supply_volume);
  const imbalance = demand - supply;

  const pressure = imbalance / Math.max(1, demand + supply);
  const movePct = clamp(pressure * 4, -2.5, 2.5);

  const oldPrice = Number(stock.current_price);
  const newPrice = Math.max(1, oldPrice * (1 + movePct / 100));
  const priceChange = ((newPrice - oldPrice) / oldPrice) * 100;

  const updated = await query(
    `UPDATE stocks
     SET current_price = $1,
         price_change = $2,
         updated_at = NOW()
     WHERE id = $3
     RETURNING *`,
    [newPrice.toFixed(2), priceChange.toFixed(2), stockId]
  );

  return updated.rows[0];
};

export const applyMarketEvent = async ({ stockIds, percentChange }) => {
  const boundedPct = clamp(percentChange, -30, 30);
  const updates = [];

  for (const stockId of stockIds) {
    const result = await query('SELECT * FROM stocks WHERE id = $1', [stockId]);
    const stock = result.rows[0];
    if (!stock) continue;

    const oldPrice = Number(stock.current_price);
    const newPrice = Math.max(1, oldPrice * (1 + boundedPct / 100));

    const updated = await query(
      `UPDATE stocks SET current_price = $1, price_change = $2, updated_at = NOW()
       WHERE id = $3 RETURNING *`,
      [newPrice.toFixed(2), boundedPct.toFixed(2), stockId]
    );

    updates.push(updated.rows[0]);
  }

  return updates;
};

export const getLeaderboard = async () => {
  const result = await query(
    `SELECT u.id,
            u.name,
            u.balance,
            COALESCE(SUM(p.quantity * s.current_price), 0) AS portfolio_value,
            (u.balance + COALESCE(SUM(p.quantity * s.current_price), 0)) AS net_worth
     FROM users u
     LEFT JOIN portfolio p ON p.user_id = u.id
     LEFT JOIN stocks s ON s.id = p.stock_id
     WHERE u.role = 'participant'
     GROUP BY u.id
     ORDER BY net_worth DESC, u.name ASC`
  );

  return result.rows.map((row, idx) => {
    const netWorth = Number(row.net_worth);
    const profitPct = ((netWorth - 1000000) / 1000000) * 100;
    return {
      rank: idx + 1,
      userId: row.id,
      name: row.name,
      balance: Number(row.balance),
      portfolioValue: Number(row.portfolio_value),
      netWorth,
      profitPct: Number(profitPct.toFixed(2))
    };
  });
};
