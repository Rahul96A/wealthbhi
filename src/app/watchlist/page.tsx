'use client';

import { useWatchlist } from '@/hooks/useWatchlist';
import { useRealTimeData } from '@/hooks/useRealTimeData';
import { TrendingUp, TrendingDown, Star, Trash2, Plus, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import StockTable from '@/components/stocks/StockTable';
import { StockQuote } from '@/types';

export default function WatchlistPage() {
  const { watchlist, loading, removeFromWatchlist } = useWatchlist();
  const symbols = watchlist.map((w) => w.symbol);
  const { prices, connected } = useRealTimeData(symbols);

  // Convert watchlist items to StockQuote format for table
  const stocksForTable: StockQuote[] = watchlist.map((w) => ({
    symbol: w.symbol,
    name: w.name,
    exchange: 'NSE',
    lastPrice: w.lastPrice,
    change: w.change,
    changePercent: w.changePercent,
    open: w.lastPrice,
    high: w.lastPrice,
    low: w.lastPrice,
    prevClose: w.lastPrice - w.change,
    volume: 0,
  }));

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <Star size={20} className="text-yellow-500 fill-yellow-500" />
            My Watchlist
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {watchlist.length} stocks &middot;{' '}
            <span className={`font-medium ${connected ? 'text-green-600' : 'text-gray-400'}`}>
              {connected ? '● Live updates' : '○ Connecting...'}
            </span>
          </p>
        </div>
        <Link
          href="/markets"
          className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-red-600 text-white text-sm font-medium hover:bg-red-700 transition-colors"
        >
          <Plus size={15} />
          Add Stocks
        </Link>
      </div>

      {loading ? (
        <div className="card p-8 text-center">
          <RefreshCw size={24} className="text-gray-300 mx-auto mb-3 animate-spin" />
          <p className="text-gray-500 text-sm">Loading watchlist...</p>
        </div>
      ) : watchlist.length === 0 ? (
        <div className="card p-12 text-center">
          <Star size={40} className="text-gray-200 mx-auto mb-4" />
          <h2 className="text-lg font-semibold text-gray-700 mb-2">Your watchlist is empty</h2>
          <p className="text-gray-400 text-sm mb-6">
            Add stocks to track their performance in real-time
          </p>
          <Link
            href="/markets"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 transition-colors"
          >
            <Plus size={15} />
            Browse Stocks
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Summary Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              {
                label: 'Total Stocks',
                value: watchlist.length.toString(),
                sub: 'In watchlist',
              },
              {
                label: 'Gainers',
                value: watchlist.filter((w) => {
                  const p = prices[w.symbol];
                  return p ? p > w.lastPrice : w.changePercent > 0;
                }).length.toString(),
                sub: 'Positive today',
                color: 'gain',
              },
              {
                label: 'Losers',
                value: watchlist.filter((w) => {
                  const p = prices[w.symbol];
                  return p ? p < w.lastPrice : w.changePercent < 0;
                }).length.toString(),
                sub: 'Negative today',
                color: 'loss',
              },
              {
                label: 'Unchanged',
                value: watchlist.filter((w) => w.changePercent === 0).length.toString(),
                sub: 'Flat today',
              },
            ].map(({ label, value, sub, color }) => (
              <div key={label} className="card p-4 text-center">
                <p className={`text-2xl font-bold ${color ?? 'text-gray-900'}`}>{value}</p>
                <p className="text-xs font-semibold text-gray-700 mt-0.5">{label}</p>
                <p className="text-xs text-gray-400">{sub}</p>
              </div>
            ))}
          </div>

          {/* Watchlist Table */}
          <StockTable
            stocks={stocksForTable}
            loading={false}
            title="Watchlist Stocks"
            liveprices={prices}
          />

          {/* Detailed Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {watchlist.map((item) => {
              const livePrice = prices[item.symbol];
              const price = livePrice ?? item.lastPrice;
              const prevClose = item.lastPrice - item.change;
              const change = livePrice ? livePrice - prevClose : item.change;
              const changePct = livePrice && prevClose
                ? ((livePrice - prevClose) / prevClose) * 100
                : item.changePercent;
              const isUp = changePct >= 0;

              return (
                <div key={item.symbol} className="card p-4 relative group">
                  <button
                    onClick={() => removeFromWatchlist(item.symbol)}
                    className="absolute top-3 right-3 p-1 text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"
                  >
                    <Trash2 size={14} />
                  </button>

                  <Link href={`/stocks/${encodeURIComponent(item.symbol)}`}>
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-bold text-gray-900 text-sm">
                          {item.symbol.replace('.NS', '').replace('.BO', '')}
                        </p>
                        <p className="text-gray-400 text-xs mt-0.5 truncate max-w-36">{item.name}</p>
                      </div>
                    </div>

                    <div className="mt-3">
                      <p className="text-xl font-bold text-gray-900">
                        ₹{price.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                      </p>
                      <p className={`flex items-center gap-1 text-sm font-semibold mt-0.5 ${isUp ? 'gain' : 'loss'}`}>
                        {isUp ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
                        {isUp ? '+' : ''}
                        {change.toFixed(2)} ({isUp ? '+' : ''}{changePct.toFixed(2)}%)
                      </p>
                    </div>

                    {livePrice && (
                      <div className="mt-2">
                        <span className="text-xs text-green-600 bg-green-50 px-2 py-0.5 rounded-full font-medium">
                          ● Live
                        </span>
                      </div>
                    )}
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
