import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import API from '../api/client';

const socket = io(import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000');

export default function LeaderboardPage() {
  const [rows, setRows] = useState([]);

  const load = async () => {
    const { data } = await API.get('/participant/leaderboard');
    setRows(data);
  };

  useEffect(() => {
    load();
    socket.on('leaderboard:update', setRows);
    return () => socket.off('leaderboard:update');
  }, []);

  return (
    <div className="bg-white p-4 rounded shadow">
      <h3 className="font-semibold mb-2">Leaderboard</h3>
      <table className="w-full text-sm">
        <thead><tr className="border-b text-left"><th>Rank</th><th>User</th><th>Net Worth</th><th>Profit %</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.userId} className={`border-b ${r.rank <= 3 ? 'bg-amber-50' : ''}`}>
              <td className="py-2">#{r.rank}</td><td>{r.name}</td><td>₹{r.netWorth.toFixed(2)}</td>
              <td className={r.profitPct >= 0 ? 'text-green-600' : 'text-red-600'}>{r.profitPct}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
