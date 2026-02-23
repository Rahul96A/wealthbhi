'use client';

import { useEffect, useState } from 'react';
import { MarketIndex, StockQuote } from '@/types';
import { useRealTimeData } from '@/hooks/useRealTimeData';
import IndexCard from '@/components/market/IndexCard';
import TopMovers from '@/components/market/TopMovers';
import SectorPerformance from '@/components/market/SectorPerformance';
import MarketOverview from '@/components/market/MarketOverview';
import StockTable from '@/components/stocks/StockTable';
import WatchlistPanel from '@/components/watchlist/WatchlistPanel';
import { BarChart2 } from 'lucide-react';

export default function Home() {
  const [indices, setIndices] = useState<MarketIndex[]>([]);
  const [stocks, setStocks] = useState<StockQuote[]>([]);
  const [stocksLoading, setStocksLoading] = useState(true);
  const [indicesLoading, setIndicesLoading] = useState(true);

  const { indexPrices, prices } = useRealTimeData();

  useEffect(() => {
    const fetchIndices = async () => {
      try {
        const res = await fetch('/api/market/indices');
        const data = await res.json();
        setIndices(data.indices ?? []);
      } catch {}
      finally { setIndicesLoading(false); }
    };

    const fetchStocks = async () => {
      try {
        const res = await fetch('/api/stocks?limit=25');
        const data = await res.json();
        setStocks(data.stocks ?? []);
      } catch {}
      finally { setStocksLoading(false); }
    };

    fetchIndices();
    fetchStocks();

    const iv = setInterval(() => { fetchIndices(); fetchStocks(); }, 30000);
    return () => clearInterval(iv);
  }, []);

  return (
    <div className="space-y-5">
      {/* Page Title */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <BarChart2 size={20} className="text-red-600" />
            Indian Stock Market
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">
            NSE &amp; BSE live data &middot; Updated every 3 seconds
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-gray-500">
          <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
          Live
        </div>
      </div>

      {/* Market Overview Bar */}
      <MarketOverview />

      {/* Market Indices Grid */}
      <section>
        <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">
          Market Indices
        </h2>
        {indicesLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="card p-4 space-y-2">
                <div className="skeleton h-3 w-12 rounded" />
                <div className="skeleton h-5 w-20 rounded" />
                <div className="skeleton h-3 w-16 rounded" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            {indices.map((idx) => (
              <IndexCard key={idx.symbol} index={idx} livePrice={indexPrices[idx.symbol]} />
            ))}
          </div>
        )}
      </section>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left: Stocks table (2/3 width) */}
        <div className="lg:col-span-2 space-y-5">
          <StockTable
            stocks={stocks}
            loading={stocksLoading}
            title="NIFTY 50 Stocks"
            liveprices={prices}
          />
        </div>

        {/* Right: Sidebar (1/3 width) */}
        <div className="space-y-5">
          <WatchlistPanel />
          <TopMovers />
          <SectorPerformance />
        </div>
      </div>
    </div>
  );
}
