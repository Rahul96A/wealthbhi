'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { StockQuote } from '@/types';
import { TrendingUp, TrendingDown, ChevronUp, ChevronDown, Star } from 'lucide-react';
import { useWatchlist } from '@/hooks/useWatchlist';

type SortKey = 'name' | 'lastPrice' | 'change' | 'changePercent' | 'volume' | 'marketCap';

interface StockTableProps {
  stocks: StockQuote[];
  loading?: boolean;
  title?: string;
  liveprices?: Record<string, number>;
}

export default function StockTable({ stocks, loading, title, liveprices }: StockTableProps) {
  const [sortKey, setSortKey] = useState<SortKey>('changePercent');
  const [sortAsc, setSortAsc] = useState(false);
  const { isInWatchlist, addToWatchlist, removeFromWatchlist } = useWatchlist();

  const handleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc(!sortAsc);
    else { setSortKey(key); setSortAsc(false); }
  };

  const sorted = [...stocks].sort((a, b) => {
    const av = a[sortKey] ?? 0;
    const bv = b[sortKey] ?? 0;
    const cmp = typeof av === 'string' ? av.localeCompare(bv as string) : (av as number) - (bv as number);
    return sortAsc ? cmp : -cmp;
  });

  const SortIcon = ({ k }: { k: SortKey }) =>
    sortKey === k ? (
      sortAsc ? <ChevronUp size={12} className="inline" /> : <ChevronDown size={12} className="inline" />
    ) : null;

  const fmt = (n?: number) =>
    n != null ? n.toLocaleString('en-IN', { maximumFractionDigits: 2 }) : '—';

  const fmtCap = (cap?: number) => {
    if (!cap) return '—';
    if (cap >= 1e12) return `₹${(cap / 1e12).toFixed(1)}T`;
    if (cap >= 1e9) return `₹${(cap / 1e9).toFixed(0)}B`;
    return `₹${(cap / 1e6).toFixed(0)}M`;
  };

  return (
    <div className="card overflow-hidden">
      {title && (
        <div className="px-4 pt-4 pb-2 border-b border-gray-100">
          <h2 className="section-title text-sm">{title}</h2>
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="data-table">
          <thead>
            <tr>
              <th className="w-8" />
              <th
                className="cursor-pointer hover:bg-gray-100 select-none"
                onClick={() => handleSort('name')}
              >
                Stock <SortIcon k="name" />
              </th>
              <th
                className="cursor-pointer hover:bg-gray-100 select-none"
                onClick={() => handleSort('lastPrice')}
              >
                Price <SortIcon k="lastPrice" />
              </th>
              <th
                className="cursor-pointer hover:bg-gray-100 select-none"
                onClick={() => handleSort('change')}
              >
                Change <SortIcon k="change" />
              </th>
              <th
                className="cursor-pointer hover:bg-gray-100 select-none"
                onClick={() => handleSort('changePercent')}
              >
                % Chg <SortIcon k="changePercent" />
              </th>
              <th
                className="cursor-pointer hover:bg-gray-100 select-none"
                onClick={() => handleSort('volume')}
              >
                Volume <SortIcon k="volume" />
              </th>
              <th
                className="cursor-pointer hover:bg-gray-100 select-none"
                onClick={() => handleSort('marketCap')}
              >
                Mkt Cap <SortIcon k="marketCap" />
              </th>
              <th>52W High/Low</th>
            </tr>
          </thead>
          <tbody>
            {loading
              ? Array.from({ length: 10 }).map((_, i) => (
                  <tr key={i}>
                    {Array.from({ length: 8 }).map((__, j) => (
                      <td key={j}>
                        <div className="skeleton h-4 rounded" style={{ width: j === 1 ? 120 : 70 }} />
                      </td>
                    ))}
                  </tr>
                ))
              : sorted.map((stock) => {
                  const livePrice = liveprices?.[stock.symbol];
                  const price = livePrice ?? stock.lastPrice;
                  const prevClose = stock.prevClose || stock.lastPrice;
                  const change = livePrice ? livePrice - prevClose : stock.change;
                  const changePct = livePrice ? ((livePrice - prevClose) / prevClose) * 100 : stock.changePercent;
                  const isUp = changePct >= 0;
                  const inWL = isInWatchlist(stock.symbol);

                  return (
                    <tr key={stock.symbol}>
                      <td className="w-8">
                        <button
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            inWL ? removeFromWatchlist(stock.symbol) : addToWatchlist(stock.symbol);
                          }}
                          className={`p-1 rounded hover:bg-gray-100 transition-colors ${inWL ? 'text-yellow-500' : 'text-gray-300 hover:text-gray-500'}`}
                        >
                          <Star size={13} fill={inWL ? 'currentColor' : 'none'} />
                        </button>
                      </td>
                      <td>
                        <Link
                          href={`/stocks/${encodeURIComponent(stock.symbol)}`}
                          className="block hover:text-blue-600"
                        >
                          <p className="font-bold text-gray-900 text-xs">
                            {stock.symbol.replace('.NS', '').replace('.BO', '')}
                          </p>
                          <p className="text-gray-400 text-xs truncate max-w-32">{stock.name}</p>
                        </Link>
                      </td>
                      <td className="font-semibold">₹{fmt(price)}</td>
                      <td className={`font-semibold ${isUp ? 'gain' : 'loss'}`}>
                        <span className="flex items-center justify-end gap-0.5">
                          {isUp ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
                          {isUp ? '+' : ''}{fmt(change)}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`badge font-bold ${isUp ? 'gain-bg gain' : 'loss-bg loss'}`}
                        >
                          {isUp ? '+' : ''}{changePct.toFixed(2)}%
                        </span>
                      </td>
                      <td className="text-gray-600">{(stock.volume / 1e6).toFixed(2)}M</td>
                      <td className="text-gray-600">{fmtCap(stock.marketCap)}</td>
                      <td>
                        {stock.week52High != null && stock.week52Low != null ? (
                          <div className="flex flex-col items-end gap-0.5">
                            <span className="text-xs gain">{fmt(stock.week52High)}</span>
                            <span className="text-xs loss">{fmt(stock.week52Low)}</span>
                          </div>
                        ) : '—'}
                      </td>
                    </tr>
                  );
                })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
