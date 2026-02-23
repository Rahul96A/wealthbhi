'use client';

import { useEffect, useState } from 'react';
import { StockQuote, MarketIndex, NIFTY_50_STOCKS } from '@/types';
import { useRealTimeData } from '@/hooks/useRealTimeData';
import IndexCard from '@/components/market/IndexCard';
import StockTable from '@/components/stocks/StockTable';
import TopMovers from '@/components/market/TopMovers';
import SectorPerformance from '@/components/market/SectorPerformance';
import MarketOverview from '@/components/market/MarketOverview';
import { LayoutGrid, List } from 'lucide-react';

const SECTORS = [...new Set(NIFTY_50_STOCKS.map((s) => s.sector))];

type ViewMode = 'table' | 'grid';

export default function MarketsPage() {
  const [indices, setIndices] = useState<MarketIndex[]>([]);
  const [stocks, setStocks] = useState<StockQuote[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSector, setSelectedSector] = useState('All');
  const [viewMode, setViewMode] = useState<ViewMode>('table');

  const { prices, indexPrices } = useRealTimeData();

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [indRes, stRes] = await Promise.all([
          fetch('/api/market/indices'),
          fetch('/api/stocks?limit=50'),
        ]);
        const [indData, stData] = await Promise.all([indRes.json(), stRes.json()]);
        setIndices(indData.indices ?? []);
        setStocks(stData.stocks ?? []);
      } catch {}
      finally { setLoading(false); }
    };
    fetchAll();
    const iv = setInterval(fetchAll, 30000);
    return () => clearInterval(iv);
  }, []);

  const filteredStocks = selectedSector === 'All'
    ? stocks
    : stocks.filter((s) => {
        const info = NIFTY_50_STOCKS.find((n) => n.symbol === s.symbol);
        return info?.sector === selectedSector;
      });

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div>
        <h1 className="text-xl font-bold text-gray-900">Markets</h1>
        <p className="text-sm text-gray-500 mt-0.5">Live NSE &amp; BSE market data</p>
      </div>

      <MarketOverview />

      {/* Indices */}
      <section>
        <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">
          Indices
        </h2>
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="card p-4 space-y-2 animate-pulse">
                <div className="skeleton h-3 w-12 rounded" />
                <div className="skeleton h-5 w-20 rounded" />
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

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Stock List */}
        <div className="lg:col-span-2 space-y-4">
          {/* Filters */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setSelectedSector('All')}
                className={`tab-btn text-xs ${selectedSector === 'All' ? 'active' : ''}`}
              >
                All
              </button>
              {SECTORS.map((sector) => (
                <button
                  key={sector}
                  onClick={() => setSelectedSector(sector)}
                  className={`tab-btn text-xs ${selectedSector === sector ? 'active' : ''}`}
                >
                  {sector}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1 border border-gray-200 rounded-md overflow-hidden">
              <button
                onClick={() => setViewMode('table')}
                className={`p-2 transition-colors ${viewMode === 'table' ? 'bg-gray-900 text-white' : 'text-gray-500 hover:bg-gray-50'}`}
              >
                <List size={15} />
              </button>
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2 transition-colors ${viewMode === 'grid' ? 'bg-gray-900 text-white' : 'text-gray-500 hover:bg-gray-50'}`}
              >
                <LayoutGrid size={15} />
              </button>
            </div>
          </div>

          {viewMode === 'table' ? (
            <StockTable
              stocks={filteredStocks}
              loading={loading}
              title={`${selectedSector === 'All' ? 'All Stocks' : selectedSector} (${filteredStocks.length})`}
              liveprices={prices}
            />
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {filteredStocks.map((stock) => (
                <StockGridCard key={stock.symbol} stock={stock} livePrice={prices[stock.symbol]} />
              ))}
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-5">
          <TopMovers />
          <SectorPerformance />
        </div>
      </div>
    </div>
  );
}

function StockGridCard({ stock, livePrice }: { stock: StockQuote; livePrice?: number }) {
  const price = livePrice ?? stock.lastPrice;
  const prevClose = stock.prevClose || stock.lastPrice;
  const changePct = prevClose ? ((price - prevClose) / prevClose) * 100 : stock.changePercent;
  const isUp = changePct >= 0;

  return (
    <a
      href={`/stocks/${encodeURIComponent(stock.symbol)}`}
      className="card p-3 hover:shadow-md transition-shadow block"
    >
      <p className="font-bold text-gray-900 text-xs">
        {stock.symbol.replace('.NS', '').replace('.BO', '')}
      </p>
      <p className="text-gray-400 text-xs truncate mb-2">{stock.name}</p>
      <p className="text-lg font-bold text-gray-900">
        ₹{price.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
      </p>
      <span className={`badge text-xs font-bold mt-1 ${isUp ? 'gain-bg gain' : 'loss-bg loss'}`}>
        {isUp ? '+' : ''}{changePct.toFixed(2)}%
      </span>
    </a>
  );
}
