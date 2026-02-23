'use client';

import { useEffect, useState, use } from 'react';
import { StockQuote, NIFTY_50_STOCKS } from '@/types';
import { useStockPrice } from '@/hooks/useRealTimeData';
import { useWatchlist } from '@/hooks/useWatchlist';
import StockChart from '@/components/charts/StockChart';
import StockInfo from '@/components/stocks/StockInfo';
import TopMovers from '@/components/market/TopMovers';
import WatchlistPanel from '@/components/watchlist/WatchlistPanel';
import { Star, Bell, Share2, ChevronRight, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function StockDetailPage({
  params,
}: {
  params: Promise<{ symbol: string }>;
}) {
  const { symbol: rawSymbol } = use(params);
  const symbol = decodeURIComponent(rawSymbol);

  const [quote, setQuote] = useState<StockQuote | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const { price: livePrice } = useStockPrice(symbol);
  const { isInWatchlist, addToWatchlist, removeFromWatchlist } = useWatchlist();
  const inWatchlist = isInWatchlist(symbol);

  const stockInfo = NIFTY_50_STOCKS.find((s) => s.symbol === symbol);

  useEffect(() => {
    const fetch_ = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await fetch(`/api/stocks/${encodeURIComponent(symbol)}`);
        if (!res.ok) throw new Error('Failed to fetch');
        const data = await res.json();
        setQuote(data.quote);
      } catch {
        setError('Failed to load stock data. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetch_();
    const iv = setInterval(fetch_, 20000);
    return () => clearInterval(iv);
  }, [symbol]);

  const displaySymbol = symbol.replace('.NS', '').replace('.BO', '');
  const price = livePrice ?? quote?.lastPrice ?? 0;
  const prevClose = quote?.prevClose ?? price;
  const change = price - prevClose;
  const changePct = prevClose ? (change / prevClose) * 100 : 0;

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="skeleton h-8 w-64 rounded" />
        <div className="skeleton h-96 w-full rounded-lg" />
        <div className="grid grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="skeleton h-32 rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !quote) {
    return (
      <div className="text-center py-16">
        <p className="text-red-500 mb-4">{error || 'Stock not found'}</p>
        <Link href="/" className="text-blue-600 hover:underline text-sm">
          ← Back to Market
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-gray-400">
        <Link href="/" className="hover:text-gray-700 flex items-center gap-1">
          <ArrowLeft size={12} />
          Home
        </Link>
        <ChevronRight size={12} />
        <Link href="/markets" className="hover:text-gray-700">Markets</Link>
        <ChevronRight size={12} />
        <span className="text-gray-700 font-medium">{displaySymbol}</span>
      </nav>

      {/* Stock Title + Actions */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-bold text-gray-900">{quote.name}</h1>
            <span className="badge bg-blue-50 text-blue-600 text-xs font-semibold">
              {quote.exchange}
            </span>
            {stockInfo?.sector && (
              <span className="badge bg-gray-100 text-gray-600 text-xs">
                {stockInfo.sector}
              </span>
            )}
          </div>
          <p className="text-sm text-gray-500 mt-0.5">{displaySymbol}</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => inWatchlist ? removeFromWatchlist(symbol) : addToWatchlist(symbol)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg border text-sm font-medium transition-colors ${
              inWatchlist
                ? 'bg-yellow-50 border-yellow-300 text-yellow-700 hover:bg-yellow-100'
                : 'border-gray-200 text-gray-600 hover:bg-gray-50'
            }`}
          >
            <Star size={14} fill={inWatchlist ? 'currentColor' : 'none'} />
            {inWatchlist ? 'Watchlisted' : 'Add to Watchlist'}
          </button>
          <button className="p-2 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50">
            <Bell size={16} />
          </button>
          <button className="p-2 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50">
            <Share2 size={16} />
          </button>
        </div>
      </div>

      {/* Main Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Chart + Info (2/3) */}
        <div className="lg:col-span-2 space-y-5">
          <StockChart
            symbol={symbol}
            name={quote.name}
            currentPrice={price}
            change={change}
            changePercent={changePct}
          />

          {/* Key Statistics */}
          <div className="card p-4">
            <h2 className="section-title text-sm mb-4">Key Statistics</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                { label: 'Market Cap', value: quote.marketCap
                  ? quote.marketCap >= 1e12
                    ? `₹${(quote.marketCap / 1e12).toFixed(2)}T`
                    : `₹${(quote.marketCap / 1e9).toFixed(0)}B`
                  : '—'
                },
                { label: 'P/E Ratio', value: quote.pe ? quote.pe.toFixed(2) : '—' },
                { label: 'EPS (TTM)', value: quote.eps ? `₹${quote.eps.toFixed(2)}` : '—' },
                { label: 'Volume', value: quote.volume ? `${(quote.volume / 1e6).toFixed(2)}M` : '—' },
                { label: 'Avg Vol (3M)', value: quote.avgVolume ? `${(quote.avgVolume / 1e6).toFixed(2)}M` : '—' },
                { label: '52W High', value: quote.week52High ? `₹${quote.week52High.toFixed(2)}` : '—' },
                { label: '52W Low', value: quote.week52Low ? `₹${quote.week52Low.toFixed(2)}` : '—' },
                { label: 'Exchange', value: quote.exchange ?? '—' },
              ].map(({ label, value }) => (
                <div key={label} className="text-center p-3 bg-gray-50 rounded-lg">
                  <p className="text-xs text-gray-400 mb-1">{label}</p>
                  <p className="font-bold text-gray-900 text-sm">{value}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Sidebar (1/3) */}
        <div className="space-y-5">
          <StockInfo quote={quote} livePrice={livePrice} />
          <WatchlistPanel />
          <TopMovers />
        </div>
      </div>
    </div>
  );
}
