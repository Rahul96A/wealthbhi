'use client';

import Link from 'next/link';
import { useWatchlist } from '@/hooks/useWatchlist';
import { useRealTimeData } from '@/hooks/useRealTimeData';
import { TrendingUp, TrendingDown, Star, Trash2, Plus } from 'lucide-react';

export default function WatchlistPanel() {
  const { watchlist, loading, removeFromWatchlist } = useWatchlist();
  const symbols = watchlist.map((w) => w.symbol);
  const { prices } = useRealTimeData(symbols);

  if (loading) {
    return (
      <div className="card overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-100 flex items-center gap-2">
          <Star size={14} className="text-yellow-500" />
          <span className="font-bold text-sm text-gray-800">My Watchlist</span>
        </div>
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="px-4 py-3 border-b border-gray-50 flex items-center justify-between">
            <div>
              <div className="skeleton h-3.5 w-20 rounded mb-1" />
              <div className="skeleton h-2.5 w-28 rounded" />
            </div>
            <div className="text-right">
              <div className="skeleton h-3.5 w-16 rounded mb-1" />
              <div className="skeleton h-3 w-14 rounded" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="card overflow-hidden">
      <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Star size={14} className="text-yellow-500 fill-yellow-500" />
          <span className="font-bold text-sm text-gray-800">My Watchlist</span>
          <span className="badge bg-gray-100 text-gray-500 text-xs">{watchlist.length}</span>
        </div>
        <Link
          href="/stocks"
          className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 font-medium"
        >
          <Plus size={12} />
          Add Stock
        </Link>
      </div>

      {watchlist.length === 0 ? (
        <div className="px-4 py-8 text-center">
          <Star size={28} className="text-gray-300 mx-auto mb-3" />
          <p className="text-sm text-gray-500">Your watchlist is empty</p>
          <Link href="/markets" className="text-xs text-blue-600 hover:underline mt-1 inline-block">
            Browse stocks to add
          </Link>
        </div>
      ) : (
        <div>
          {watchlist.map((item) => {
            const livePrice = prices[item.symbol];
            const price = livePrice ?? item.lastPrice;
            const prevClose = item.lastPrice;
            const change = livePrice ? livePrice - prevClose : item.change;
            const changePct = livePrice && prevClose
              ? ((livePrice - prevClose) / prevClose) * 100
              : item.changePercent;
            const isUp = changePct >= 0;

            return (
              <div
                key={item.symbol}
                className="group flex items-center justify-between px-4 py-3 border-b border-gray-50 hover:bg-gray-50 transition-colors"
              >
                <Link
                  href={`/stocks/${encodeURIComponent(item.symbol)}`}
                  className="flex-1 min-w-0"
                >
                  <p className="font-bold text-gray-900 text-xs">
                    {item.symbol.replace('.NS', '').replace('.BO', '')}
                  </p>
                  <p className="text-gray-400 text-xs truncate">{item.name}</p>
                </Link>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <p className="font-semibold text-gray-900 text-sm">
                      ₹{price.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                    </p>
                    <p className={`text-xs font-semibold flex items-center justify-end gap-0.5 ${isUp ? 'gain' : 'loss'}`}>
                      {isUp ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
                      {isUp ? '+' : ''}{changePct.toFixed(2)}%
                    </p>
                  </div>

                  <button
                    onClick={() => removeFromWatchlist(item.symbol)}
                    className="opacity-0 group-hover:opacity-100 p-1 text-gray-400 hover:text-red-500 transition-all"
                    title="Remove from watchlist"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
