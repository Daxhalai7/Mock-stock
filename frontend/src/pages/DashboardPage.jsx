import { useEffect, useMemo, useState } from 'react';
import { io } from 'socket.io-client';
import API from '../api/client';

const socket = io(import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000', { autoConnect: true });

export default function DashboardPage() {
  const [dashboard, setDashboard] = useState(null);
  const [stocks, setStocks] = useState([]);
  const [selectedStock, setSelectedStock] = useState(null);
  const [qty, setQty] = useState(1);
  const [feedback, setFeedback] = useState('');

  const refresh = async () => {
    const [d, s] = await Promise.all([API.get('/participant/dashboard'), API.get('/participant/stocks')]);
    setDashboard(d.data);
    setStocks(s.data);
  };

  useEffect(() => {
    refresh();
    socket.on('stock:update', () => refresh());
    socket.on('stock:bulk-update', (updated) => setStocks(updated));
    return () => {
      socket.off('stock:update');
      socket.off('stock:bulk-update');
    };
  }, []);

  const placeTrade = async (type) => {
    if (!selectedStock) return;
    try {
      await API.post('/participant/trades', { stockId: selectedStock.id, type, qty: Number(qty) });
      setFeedback('Trade successful');
      refresh();
    } catch (error) {
      setFeedback(error.response?.data?.message || 'Trade failed');
    }
  };

  const cards = useMemo(() => {
    if (!dashboard) return [];
    return [
      { label: 'Cash Balance', value: dashboard.cashBalance.toFixed(2) },
      { label: 'Portfolio Value', value: dashboard.portfolioValue.toFixed(2) },
      { label: 'P/L', value: `${dashboard.profitLoss.toFixed(2)} (${dashboard.profitLossPct}%)` }
    ];
  }, [dashboard]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <div className="lg:col-span-2 space-y-4">
        <div className="grid md:grid-cols-3 gap-3">
          {cards.map((card) => (
            <div key={card.label} className="bg-white rounded shadow p-4">
              <p className="text-xs text-slate-500">{card.label}</p>
              <p className="text-xl font-semibold">₹{card.value}</p>
            </div>
          ))}
        </div>

        <div className="bg-white rounded shadow p-4">
          <h3 className="font-semibold mb-3">Market</h3>
          <table className="w-full text-sm">
            <thead><tr className="text-left border-b"><th>Name</th><th>Price</th><th>% Change</th></tr></thead>
            <tbody>
              {stocks.map((stock) => (
                <tr key={stock.id} className="border-b hover:bg-slate-50 cursor-pointer" onClick={() => setSelectedStock(stock)}>
                  <td className="py-2">{stock.name}</td>
                  <td>₹{Number(stock.current_price).toFixed(2)}</td>
                  <td className={Number(stock.price_change) >= 0 ? 'text-green-600' : 'text-red-600'}>{stock.price_change}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white rounded shadow p-4 h-fit">
        <h3 className="font-semibold">Trade Panel</h3>
        <p className="text-sm text-slate-500 mb-3">{selectedStock ? selectedStock.name : 'Select a stock'}</p>
        <input type="number" min="1" className="w-full border rounded p-2 mb-2" value={qty} onChange={(e) => setQty(e.target.value)} />
        <div className="flex gap-2">
          <button onClick={() => placeTrade('buy')} className="flex-1 bg-green-600 text-white rounded p-2">Buy</button>
          <button onClick={() => placeTrade('sell')} className="flex-1 bg-red-600 text-white rounded p-2">Sell</button>
        </div>
        {feedback && <p className="mt-3 text-sm">{feedback}</p>}
      </div>
    </div>
  );
}
