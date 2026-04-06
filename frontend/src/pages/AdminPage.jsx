import { useEffect, useState } from 'react';
import API from '../api/client';

export default function AdminPage() {
  const [users, setUsers] = useState([]);
  const [trades, setTrades] = useState([]);
  const [stocks, setStocks] = useState([]);
  const [message, setMessage] = useState('');
  const [newStock, setNewStock] = useState({ name: '', initialPrice: '' });
  const [eventData, setEventData] = useState({ stockIds: '', eventType: 'Company Profit Increase', percentChange: 10 });

  const load = async () => {
    const [u, t, s] = await Promise.all([
      API.get('/admin/users'),
      API.get('/admin/trades'),
      API.get('/participant/stocks')
    ]);
    setUsers(u.data);
    setTrades(t.data.slice(0, 20));
    setStocks(s.data);
  };

  useEffect(() => { load(); }, []);

  const addStock = async () => {
    try {
      await API.post('/admin/stocks', { ...newStock, initialPrice: Number(newStock.initialPrice) });
      setMessage('Stock created');
      setNewStock({ name: '', initialPrice: '' });
      load();
    } catch {
      setMessage('Failed to create stock');
    }
  };

  const triggerEvent = async () => {
    try {
      const stockIds = eventData.stockIds.split(',').map((x) => Number(x.trim())).filter(Boolean);
      await API.post('/admin/events', { ...eventData, stockIds, percentChange: Number(eventData.percentChange) });
      setMessage('Event triggered');
      load();
    } catch {
      setMessage('Event failed');
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white p-4 rounded shadow grid md:grid-cols-2 gap-4">
        <div>
          <h3 className="font-semibold mb-2">Add Stock</h3>
          <input className="w-full border rounded p-2 mb-2" placeholder="Stock name" value={newStock.name} onChange={(e) => setNewStock({ ...newStock, name: e.target.value })} />
          <input className="w-full border rounded p-2 mb-2" placeholder="Initial price" type="number" value={newStock.initialPrice} onChange={(e) => setNewStock({ ...newStock, initialPrice: e.target.value })} />
          <button onClick={addStock} className="bg-blue-600 text-white px-3 py-2 rounded">Add stock</button>
        </div>
        <div>
          <h3 className="font-semibold mb-2">Trigger Event</h3>
          <input className="w-full border rounded p-2 mb-2" placeholder="Stock IDs e.g. 1,2" value={eventData.stockIds} onChange={(e) => setEventData({ ...eventData, stockIds: e.target.value })} />
          <select className="w-full border rounded p-2 mb-2" value={eventData.eventType} onChange={(e) => setEventData({ ...eventData, eventType: e.target.value })}>
            <option>Company Profit Increase</option><option>Scandal</option><option>Market Crash</option>
          </select>
          <input className="w-full border rounded p-2 mb-2" type="number" min="-30" max="30" value={eventData.percentChange} onChange={(e) => setEventData({ ...eventData, percentChange: e.target.value })} />
          <button onClick={triggerEvent} className="bg-rose-600 text-white px-3 py-2 rounded">Trigger event</button>
        </div>
      </div>

      {message && <p className="text-sm">{message}</p>}

      <div className="bg-white p-4 rounded shadow">
        <h3 className="font-semibold mb-2">Users ({users.length})</h3>
        <ul className="text-sm grid md:grid-cols-2 gap-1">
          {users.map((u) => <li key={u.id}>{u.name} - {u.role} - ₹{Number(u.balance).toFixed(2)}</li>)}
        </ul>
      </div>

      <div className="bg-white p-4 rounded shadow">
        <h3 className="font-semibold mb-2">Latest Trades</h3>
        <ul className="text-sm space-y-1">
          {trades.map((t) => <li key={t.id}>{t.user_name} {t.type} {t.qty} {t.stock_name} @ ₹{Number(t.price).toFixed(2)}</li>)}
        </ul>
      </div>

      <div className="bg-white p-4 rounded shadow">
        <h3 className="font-semibold mb-2">Stocks</h3>
        <ul className="text-sm space-y-1">{stocks.map((s) => <li key={s.id}>#{s.id} {s.name} ₹{Number(s.current_price).toFixed(2)}</li>)}</ul>
      </div>
    </div>
  );
}
