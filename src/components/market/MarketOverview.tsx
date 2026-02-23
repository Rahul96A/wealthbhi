'use client';

import { useEffect, useState } from 'react';
import { MarketOverview as IMarketOverview } from '@/types';
import { Activity } from 'lucide-react';

export default function MarketOverview() {
  const [data, setData] = useState<IMarketOverview | null>(null);

  useEffect(() => {
    const fetch_ = async () => {
      try {
        const res = await fetch('/api/market/overview');
        const d = await res.json();
        setData(d.overview);
      } catch {}
    };
    fetch_();
    const iv = setInterval(fetch_, 30000);
    return () => clearInterval(iv);
  }, []);

  if (!data) {
    return (
      <div className="card p-4 flex items-center gap-3">
        <div className="skeleton h-4 w-24 rounded" />
        <div className="skeleton h-4 w-32 rounded" />
        <div className="skeleton h-4 w-28 rounded" />
      </div>
    );
  }

  const total = data.advances + data.declines + data.unchanged;
  const advPct = (data.advances / total) * 100;
  const decPct = (data.declines / total) * 100;

  const statusColor =
    data.marketStatus === 'open' ? 'bg-green-500' :
    data.marketStatus === 'pre-open' ? 'bg-yellow-500' :
    'bg-red-500';

  const statusLabel =
    data.marketStatus === 'open' ? 'Market Open' :
    data.marketStatus === 'pre-open' ? 'Pre-Open' :
    'Market Closed';

  return (
    <div className="card p-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        {/* Market Status */}
        <div className="flex items-center gap-2">
          <span className={`w-2.5 h-2.5 rounded-full ${statusColor} ${data.marketStatus === 'open' ? 'animate-pulse' : ''}`} />
          <span className="text-sm font-semibold text-gray-700">{statusLabel}</span>
          <span className="text-xs text-gray-400">NSE · IST</span>
        </div>

        {/* A/D/U */}
        <div className="flex items-center gap-4">
          <div className="text-center">
            <p className="text-base font-bold gain">{data.advances}</p>
            <p className="text-xs text-gray-400">Advances</p>
          </div>
          <div className="text-center">
            <p className="text-base font-bold loss">{data.declines}</p>
            <p className="text-xs text-gray-400">Declines</p>
          </div>
          <div className="text-center">
            <p className="text-base font-bold text-gray-500">{data.unchanged}</p>
            <p className="text-xs text-gray-400">Unchanged</p>
          </div>
        </div>

        {/* ADR Bar */}
        <div className="flex-1 min-w-48">
          <div className="flex rounded-full overflow-hidden h-2">
            <div className="bg-green-500 transition-all" style={{ width: `${advPct}%` }} />
            <div className="bg-gray-200 flex-1" />
            <div className="bg-red-500 transition-all" style={{ width: `${decPct}%` }} />
          </div>
          <div className="flex justify-between text-xs text-gray-400 mt-1">
            <span>{advPct.toFixed(0)}% up</span>
            <span>{decPct.toFixed(0)}% down</span>
          </div>
        </div>

        {/* Volume */}
        <div className="flex items-center gap-1.5 text-sm">
          <Activity size={14} className="text-blue-500" />
          <span className="text-gray-500">Vol:</span>
          <span className="font-semibold text-gray-700">
            {(data.totalVolume / 1e9).toFixed(2)}B
          </span>
        </div>
      </div>
    </div>
  );
}
