'use client';

import { useEffect, useState } from 'react';
import { StockQuote } from '@/types';
import { useRealTimeData } from '@/hooks/useRealTimeData';
import StockTable from '@/components/stocks/StockTable';
import TopMovers from '@/components/market/TopMovers';
import { Search } from 'lucide-react';

export default function StocksPage() {
  const [stocks, setStocks] = useState<StockQuote[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const { prices } = useRealTimeData();

  useEffect(() => {
    const fetchStocks = async () => {
      try {
        const res = await fetch('/api/stocks?limit=50');
        const data = await res.json();
        setStocks(data.stocks ?? []);
      } catch {}
      finally { setLoading(false); }
    };
    fetchStocks();
    const iv = setInterval(fetchStocks, 30000);
    return () => clearInterval(iv);
  }, []);

  const filtered = searchQuery
    ? stocks.filter(
        (s) =>
          s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          s.symbol.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : stocks;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Stocks</h1>
          <p className="text-sm text-gray-500 mt-0.5">NIFTY 50 &amp; NSE stocks</p>
        </div>

        {/* Search */}
        <div className="flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-200 bg-white w-64">
          <Search size={15} className="text-gray-400 shrink-0" />
          <input
            type="text"
            placeholder="Search stocks..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full text-sm outline-none bg-transparent text-gray-700 placeholder-gray-400"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2">
          <StockTable
            stocks={filtered}
            loading={loading}
            title={`${filtered.length} Stocks`}
            liveprices={prices}
          />
        </div>
        <div>
          <TopMovers />
        </div>
      </div>
    </div>
  );
}
