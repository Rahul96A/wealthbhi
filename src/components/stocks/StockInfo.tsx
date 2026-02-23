'use client';

import { StockQuote } from '@/types';

interface StockInfoProps {
  quote: StockQuote;
  livePrice?: number;
}

export default function StockInfo({ quote, livePrice }: StockInfoProps) {
  const price = livePrice ?? quote.lastPrice;
  const prevClose = quote.prevClose || quote.lastPrice;
  const change = price - prevClose;
  const changePct = prevClose ? (change / prevClose) * 100 : 0;

  const fmt = (n?: number, decimals = 2) =>
    n != null ? n.toLocaleString('en-IN', { maximumFractionDigits: decimals }) : '—';

  const fmtCap = (cap?: number) => {
    if (!cap) return '—';
    if (cap >= 1e12) return `₹${(cap / 1e12).toFixed(2)} T`;
    if (cap >= 1e9) return `₹${(cap / 1e9).toFixed(2)} B`;
    return `₹${(cap / 1e6).toFixed(2)} M`;
  };

  const rows: { label: string; value: string; highlight?: boolean }[] = [
    { label: 'Prev Close', value: `₹${fmt(quote.prevClose)}` },
    { label: 'Open', value: `₹${fmt(quote.open)}` },
    { label: "Today's High", value: `₹${fmt(quote.high)}`, highlight: true },
    { label: "Today's Low", value: `₹${fmt(quote.low)}` },
    { label: '52W High', value: `₹${fmt(quote.week52High)}` },
    { label: '52W Low', value: `₹${fmt(quote.week52Low)}` },
    { label: 'Volume', value: quote.volume ? `${(quote.volume / 1e6).toFixed(2)}M` : '—' },
    { label: 'Avg Vol (3M)', value: quote.avgVolume ? `${(quote.avgVolume / 1e6).toFixed(2)}M` : '—' },
    { label: 'Market Cap', value: fmtCap(quote.marketCap) },
    { label: 'P/E Ratio', value: fmt(quote.pe) },
    { label: 'EPS (TTM)', value: quote.eps ? `₹${fmt(quote.eps)}` : '—' },
    { label: 'Sector', value: quote.sector ?? '—' },
  ];

  return (
    <div className="space-y-3">
      {/* Quick summary card */}
      <div className="card p-4">
        <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">
          Stock Details
        </h3>
        <div className="space-y-0">
          {rows.map(({ label, value, highlight }) => (
            <div
              key={label}
              className="flex items-center justify-between py-2.5 border-b border-gray-50 last:border-0"
            >
              <span className="text-xs text-gray-500">{label}</span>
              <span className={`text-xs font-semibold ${highlight ? 'gain' : 'text-gray-800'}`}>
                {value}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* 52-week range bar */}
      {quote.week52High != null && quote.week52Low != null && (
        <div className="card p-4">
          <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">
            52-Week Range
          </h3>
          <div className="relative">
            <div className="flex justify-between text-xs text-gray-500 mb-2">
              <span>₹{fmt(quote.week52Low)}</span>
              <span>₹{fmt(quote.week52High)}</span>
            </div>
            <div className="h-2 bg-gray-100 rounded-full overflow-hidden relative">
              <div
                className="absolute left-0 h-full bg-gradient-to-r from-red-400 via-yellow-400 to-green-500 rounded-full"
                style={{ width: '100%' }}
              />
              <div
                className="absolute h-full w-0.5 bg-gray-900"
                style={{
                  left: `${Math.min(98, Math.max(2, ((price - quote.week52Low!) / (quote.week52High! - quote.week52Low!)) * 100))}%`,
                }}
              />
            </div>
            <div
              className="text-center text-xs font-bold text-gray-700 mt-2"
              style={{
                marginLeft: `${Math.min(90, Math.max(5, ((price - quote.week52Low!) / (quote.week52High! - quote.week52Low!)) * 100))}%`,
                width: 'fit-content',
              }}
            >
              ₹{fmt(price)}
            </div>
          </div>
        </div>
      )}

      {/* Bid/Ask spread */}
      {quote.bid != null && quote.ask != null && (
        <div className="card p-4">
          <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">
            Bid / Ask
          </h3>
          <div className="flex justify-around">
            <div className="text-center">
              <p className="text-sm font-bold loss">₹{fmt(quote.bid)}</p>
              <p className="text-xs text-gray-400">Bid{quote.bidSize ? ` (${quote.bidSize})` : ''}</p>
            </div>
            <div className="text-center border-l border-gray-100 pl-4">
              <p className="text-sm font-bold gain">₹{fmt(quote.ask)}</p>
              <p className="text-xs text-gray-400">Ask{quote.askSize ? ` (${quote.askSize})` : ''}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
