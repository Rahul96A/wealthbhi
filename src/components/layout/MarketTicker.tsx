'use client';

import { useEffect, useState } from 'react';
import { MarketIndex } from '@/types';
import { TrendingUp, TrendingDown } from 'lucide-react';

export default function MarketTicker() {
  const [indices, setIndices] = useState<MarketIndex[]>([]);

  useEffect(() => {
    const fetchIndices = async () => {
      try {
        const res = await fetch('/api/market/indices');
        const data = await res.json();
        setIndices(data.indices ?? []);
      } catch {}
    };

    fetchIndices();
    const interval = setInterval(fetchIndices, 5000);
    return () => clearInterval(interval);
  }, []);

  const items = [...indices, ...indices]; // duplicate for seamless loop

  return (
    <div
      style={{ background: 'var(--ticker-bg)' }}
      className="border-b border-gray-800 overflow-hidden h-9 flex items-center"
    >
      {indices.length === 0 ? (
        <div className="flex gap-8 px-4 animate-pulse">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="flex gap-2 items-center">
              <div className="skeleton h-3 w-24 rounded" />
              <div className="skeleton h-3 w-16 rounded" />
            </div>
          ))}
        </div>
      ) : (
        <div className="overflow-hidden w-full">
          <div className="ticker-track">
            {items.map((idx, i) => (
              <TickerItem key={`${idx.symbol}-${i}`} index={idx} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function TickerItem({ index }: { index: MarketIndex }) {
  const isUp = index.change >= 0;
  return (
    <span className="inline-flex items-center gap-2 px-5 border-r border-gray-700">
      <span className="text-gray-300 text-xs font-medium">{index.name}</span>
      <span className="text-white text-xs font-bold">
        {index.lastPrice.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
      </span>
      <span
        className={`text-xs font-semibold flex items-center gap-0.5 ${isUp ? 'text-green-400' : 'text-red-400'}`}
      >
        {isUp ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
        {isUp ? '+' : ''}{index.change.toFixed(2)} ({isUp ? '+' : ''}{index.changePercent.toFixed(2)}%)
      </span>
    </span>
  );
}
