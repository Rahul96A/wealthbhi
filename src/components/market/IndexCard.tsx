'use client';

import { useEffect, useState } from 'react';
import { MarketIndex } from '@/types';
import { TrendingUp, TrendingDown } from 'lucide-react';
import Link from 'next/link';

interface IndexCardProps {
  index: MarketIndex;
  livePrice?: number;
}

function SparkLine({ data, isUp }: { data: { value: number }[]; isUp: boolean }) {
  const w = 80, h = 40;
  const values = data.map((d) => d.value);
  if (values.length < 2) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;

  const pts = values.map((v, i) => {
    const x = (i / (values.length - 1)) * w;
    const y = h - ((v - min) / range) * (h * 0.85) - h * 0.075;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const color = isUp ? '#22c55e' : '#ef4444';
  const lastPt = pts[pts.length - 1].split(',');
  const firstX = pts[0].split(',')[0];

  const areaPath = [
    `M ${firstX},${h}`,
    ...pts.map((p) => `L ${p}`),
    `L ${lastPt[0]},${h}`,
    'Z',
  ].join(' ');

  return (
    <svg width={w} height={h}>
      <path d={areaPath} fill={isUp ? 'rgba(34,197,94,0.12)' : 'rgba(239,68,68,0.12)'} />
      <polyline
        points={pts.join(' ')}
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function IndexCard({ index, livePrice }: IndexCardProps) {
  const [sparkData, setSparkData] = useState<{ time: string; value: number }[]>([]);

  const price = livePrice ?? index.lastPrice;
  const prevClose = index.prevClose ?? index.lastPrice;
  const change = price - prevClose;
  const changePct = prevClose ? (change / prevClose) * 100 : index.changePercent;
  const isUp = changePct >= 0;

  useEffect(() => {
    fetch(`/api/stocks/${encodeURIComponent(index.symbol)}/history?timeframe=1M`)
      .then((r) => r.json())
      .then((d) => {
        setSparkData(
          (d.data ?? []).map((c: { time: string; close: number }) => ({
            time: c.time,
            value: c.close,
          }))
        );
      })
      .catch(() => {});
  }, [index.symbol]);

  const fmt = (n: number) => n.toLocaleString('en-IN', { maximumFractionDigits: 2 });

  return (
    <Link href={`/stocks/${encodeURIComponent(index.symbol)}`} className="card p-4 hover:shadow-md transition-all block">
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 mb-0.5">
            <span className="text-xs bg-blue-50 text-blue-600 px-1.5 py-0.5 rounded font-medium">
              {index.exchange}
            </span>
          </div>
          <h3 className="font-bold text-gray-900 text-sm leading-tight">{index.name}</h3>
          <p className="text-xl font-bold text-gray-900 mt-2">{fmt(price)}</p>
          <p className={`flex items-center gap-1 text-sm font-semibold mt-0.5 ${isUp ? 'gain' : 'loss'}`}>
            {isUp ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
            {isUp ? '+' : ''}{fmt(change)} ({isUp ? '+' : ''}{changePct.toFixed(2)}%)
          </p>
        </div>

        <div className="shrink-0 mt-2">
          {sparkData.length >= 2 ? (
            <SparkLine data={sparkData} isUp={isUp} />
          ) : (
            <div className="skeleton w-20 h-10 rounded" />
          )}
        </div>
      </div>

      {index.high != null && index.low != null && (
        <div className="mt-3">
          <div className="flex justify-between text-xs text-gray-400 mb-1">
            <span>L ₹{fmt(index.low)}</span>
            <span>H ₹{fmt(index.high)}</span>
          </div>
          <div className="h-1 bg-gray-100 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${isUp ? 'bg-green-500' : 'bg-red-500'}`}
              style={{
                width: `${Math.min(100, Math.max(2, ((price - index.low) / (index.high - index.low)) * 100))}%`,
              }}
            />
          </div>
        </div>
      )}
    </Link>
  );
}
