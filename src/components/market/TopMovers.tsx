'use client';

import { useEffect, useState } from 'react';
import { TopMover } from '@/types';
import Link from 'next/link';
import { TrendingUp, TrendingDown, RefreshCw } from 'lucide-react';

type Tab = 'gainers' | 'losers' | 'active';

export default function TopMovers() {
  const [gainers, setGainers] = useState<TopMover[]>([]);
  const [losers, setLosers] = useState<TopMover[]>([]);
  const [activeTab, setActiveTab] = useState<Tab>('gainers');
  const [loading, setLoading] = useState(true);

  const fetchMovers = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/stocks/movers');
      const data = await res.json();
      setGainers(data.gainers ?? []);
      setLosers(data.losers ?? []);
    } catch {
      setGainers([]);
      setLosers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMovers();
    const interval = setInterval(fetchMovers, 15000);
    return () => clearInterval(interval);
  }, []);

  const activeStocks = [...gainers, ...losers]
    .sort((a, b) => b.volume - a.volume)
    .slice(0, 5);

  const displayList =
    activeTab === 'gainers' ? gainers :
    activeTab === 'losers' ? losers :
    activeStocks;

  return (
    <div className="card overflow-hidden">
      <div className="flex items-center justify-between px-4 pt-4 pb-2">
        <h2 className="section-title text-sm">Top Movers</h2>
        <button onClick={fetchMovers} className="text-gray-400 hover:text-gray-700 transition-colors p-1">
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-100 px-4">
        {(['gainers', 'losers', 'active'] as Tab[]).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-3 py-2 text-xs font-semibold capitalize border-b-2 transition-colors ${
              activeTab === tab
                ? 'border-red-500 text-red-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            {tab === 'gainers' ? '▲ Gainers' : tab === 'losers' ? '▼ Losers' : '⚡ Active'}
          </button>
        ))}
      </div>

      {/* Column headers */}
      <div className="grid grid-cols-3 px-4 py-2 bg-gray-50 text-xs text-gray-400 font-semibold uppercase tracking-wide">
        <span>Stock</span>
        <span className="text-right">Price</span>
        <span className="text-right">Change</span>
      </div>

      {/* Stock list */}
      <div>
        {loading ? (
          Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="px-4 py-3 border-b border-gray-50 flex items-center gap-3">
              <div className="flex-1">
                <div className="skeleton h-3.5 w-20 rounded mb-1" />
                <div className="skeleton h-2.5 w-28 rounded" />
              </div>
              <div className="skeleton h-3.5 w-16 rounded" />
              <div className="skeleton h-5 w-20 rounded-full" />
            </div>
          ))
        ) : displayList.length === 0 ? (
          <div className="px-4 py-8 text-center text-gray-400 text-sm">No data available</div>
        ) : (
          displayList.map((stock) => (
            <MoverRow key={stock.symbol} stock={stock} />
          ))
        )}
      </div>
    </div>
  );
}

function MoverRow({ stock }: { stock: TopMover }) {
  const isUp = stock.changePercent >= 0;
  const fmt = (n: number) => n.toLocaleString('en-IN', { maximumFractionDigits: 2 });

  return (
    <Link
      href={`/stocks/${encodeURIComponent(stock.symbol)}`}
      className="grid grid-cols-3 items-center px-4 py-3 border-b border-gray-50 hover:bg-gray-50 transition-colors"
    >
      <div className="flex items-center gap-2 min-w-0">
        <div
          className={`w-1.5 h-8 rounded-full shrink-0 ${isUp ? 'bg-green-500' : 'bg-red-500'}`}
        />
        <div className="min-w-0">
          <p className="font-bold text-gray-900 text-xs truncate">
            {stock.symbol.replace('.NS', '').replace('.BO', '')}
          </p>
          <p className="text-gray-400 text-xs truncate">{stock.sector ?? ''}</p>
        </div>
      </div>

      <div className="text-right">
        <p className="font-semibold text-gray-900 text-sm">₹{fmt(stock.lastPrice)}</p>
        <p className="text-gray-400 text-xs">
          {(stock.volume / 1e6).toFixed(1)}M vol
        </p>
      </div>

      <div className="text-right">
        <span
          className={`inline-flex items-center gap-0.5 badge text-xs font-bold ${
            isUp ? 'gain-bg gain' : 'loss-bg loss'
          }`}
        >
          {isUp ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
          {isUp ? '+' : ''}{stock.changePercent.toFixed(2)}%
        </span>
        <p className={`text-xs mt-0.5 ${isUp ? 'gain' : 'loss'}`}>
          {isUp ? '+' : ''}{fmt(stock.change)}
        </p>
      </div>
    </Link>
  );
}
