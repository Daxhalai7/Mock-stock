import { useEffect, useState } from 'react';
import API from '../api/client';

export default function PortfolioPage() {
  const [rows, setRows] = useState([]);
  const [trades, setTrades] = useState([]);

  useEffect(() => {
    Promise.all([API.get('/participant/portfolio'), API.get('/participant/transactions')]).then(([p, t]) => {
      setRows(p.data);
      setTrades(t.data);
    });
  }, []);

  return (
    <div className="space-y-4">
      <div className="bg-white p-4 rounded shadow">
        <h3 className="font-semibold mb-2">Holdings</h3>
        <table className="w-full text-sm">
          <thead><tr className="border-b text-left"><th>Stock</th><th>Qty</th><th>Avg Buy</th><th>Current</th><th>P/L</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.stock_id} className="border-b">
                <td className="py-2">{r.name}</td><td>{r.quantity}</td><td>₹{Number(r.avg_price).toFixed(2)}</td>
                <td>₹{Number(r.current_price).toFixed(2)}</td>
                <td className={Number(r.profit_loss) >= 0 ? 'text-green-600' : 'text-red-600'}>₹{Number(r.profit_loss).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bg-white p-4 rounded shadow">
        <h3 className="font-semibold mb-2">Transactions</h3>
        <table className="w-full text-sm">
          <thead><tr className="border-b text-left"><th>Type</th><th>Stock</th><th>Qty</th><th>Price</th><th>Time</th></tr></thead>
          <tbody>
            {trades.map((t) => (
              <tr key={t.id} className="border-b">
                <td className={t.type === 'buy' ? 'text-green-600 py-2' : 'text-red-600 py-2'}>{t.type.toUpperCase()}</td>
                <td>{t.stock_name}</td><td>{t.qty}</td><td>₹{Number(t.price).toFixed(2)}</td><td>{new Date(t.created_at).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
