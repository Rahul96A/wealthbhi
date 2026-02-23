'use client';
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useRef, useState, useCallback } from 'react';
import { TimeFrame, CandlestickData } from '@/types';
import { TrendingUp, TrendingDown, Maximize2 } from 'lucide-react';

const TIMEFRAMES: TimeFrame[] = ['1D', '1W', '1M', '3M', '6M', '1Y', '5Y'];

interface StockChartProps {
  symbol: string;
  name: string;
  currentPrice: number;
  change: number;
  changePercent: number;
}

type ChartType = 'candlestick' | 'line' | 'area';


export default function StockChart({
  symbol, name, currentPrice, change, changePercent,
}: StockChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const chartRef = useRef<any>(null);

  const [timeframe, setTimeframe] = useState<TimeFrame>('3M');
  const [chartType, setChartType] = useState<ChartType>('candlestick');
  const [data, setData] = useState<CandlestickData[]>([]);
  const [loading, setLoading] = useState(true);
  const [ohlcDisplay, setOhlcDisplay] = useState<CandlestickData | null>(null);

  const isUp = change >= 0;

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/stocks/${encodeURIComponent(symbol)}/history?timeframe=${timeframe}`
      );
      const json = await res.json();
      setData(json.data ?? []);
    } catch {
      setData([]);
    } finally {
      setLoading(false);
    }
  }, [symbol, timeframe]);

  useEffect(() => { fetchData(); }, [fetchData]);

  useEffect(() => {
    if (!containerRef.current || data.length === 0) return;

    let disposed = false;

    const initChart = async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const lc: any = await import('lightweight-charts');
      const { createChart, ColorType, CrosshairMode, CandlestickSeries, LineSeries, AreaSeries, HistogramSeries } = lc;

      if (disposed) return;
      const container = containerRef.current!;

      if (chartRef.current) {
        try { chartRef.current.remove(); } catch {}
        chartRef.current = null;
      }

      const chart = createChart(container, {
        width: container.clientWidth,
        height: 380,
        layout: { background: { type: ColorType.Solid, color: '#0f1117' }, textColor: '#94a3b8', fontSize: 11 },
        grid: { vertLines: { color: '#1e2433', style: 1 }, horzLines: { color: '#1e2433', style: 1 } },
        crosshair: {
          mode: CrosshairMode.Normal,
          vertLine: { color: '#475569', labelBackgroundColor: '#1e293b' },
          horzLine: { color: '#475569', labelBackgroundColor: '#1e293b' },
        },
        rightPriceScale: { borderColor: '#1e2433', scaleMargins: { top: 0.1, bottom: 0.25 } },
        timeScale: { borderColor: '#1e2433', timeVisible: timeframe === '1D', secondsVisible: false, rightOffset: 5 },
        handleScroll: { mouseWheel: true, pressedMouseMove: true },
        handleScale: { mouseWheel: true, pinch: true },
      });
      chartRef.current = chart;

      const volSeries = chart.addSeries(HistogramSeries, { priceFormat: { type: 'volume' }, priceScaleId: 'vol', color: '#26a69a' });
      volSeries.priceScale().applyOptions({ scaleMargins: { top: 0.85, bottom: 0 } });

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      let priceSeries: any;
      if (chartType === 'candlestick') {
        priceSeries = chart.addSeries(CandlestickSeries, {
          upColor: '#22c55e', downColor: '#ef4444', borderUpColor: '#16a34a', borderDownColor: '#dc2626', wickUpColor: '#22c55e', wickDownColor: '#ef4444',
        });
      } else if (chartType === 'line') {
        priceSeries = chart.addSeries(LineSeries, { color: isUp ? '#22c55e' : '#ef4444', lineWidth: 2, crosshairMarkerVisible: true });
      } else {
        priceSeries = chart.addSeries(AreaSeries, {
          topColor: isUp ? 'rgba(34,197,94,0.3)' : 'rgba(239,68,68,0.3)',
          bottomColor: isUp ? 'rgba(34,197,94,0.02)' : 'rgba(239,68,68,0.02)',
          lineColor: isUp ? '#22c55e' : '#ef4444', lineWidth: 2,
        });
      }

      const chartData = chartType === 'candlestick' ? data : data.map((d) => ({ time: d.time, value: d.close }));
      priceSeries.setData(chartData);
      volSeries.setData(data.map((d) => ({ time: d.time, value: d.volume ?? 0, color: d.close >= d.open ? 'rgba(34,197,94,0.5)' : 'rgba(239,68,68,0.5)' })));

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      chart.subscribeCrosshairMove((param: any) => {
        if (!param?.time || !param?.seriesData) { setOhlcDisplay(null); return; }
        const bar = param.seriesData.get(priceSeries);
        if (bar) {
          if ('open' in bar) setOhlcDisplay(bar as CandlestickData);
          else if ('value' in bar) { const v = bar.value; setOhlcDisplay({ time: String(param.time), open: v, high: v, low: v, close: v }); }
        }
      });

      chart.timeScale().fitContent();
      const ro = new ResizeObserver(() => { if (!disposed && container) chart.applyOptions({ width: container.clientWidth }); });
      ro.observe(container);

      return () => { disposed = true; ro.disconnect(); try { chart.remove(); } catch {} chartRef.current = null; };
    };

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let cleanup: any;
    initChart().then((fn: any) => { cleanup = fn; });
    return () => { disposed = true; cleanup?.(); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, chartType, isUp, timeframe]);

  const fmt = (n: number) =>
    n.toLocaleString('en-IN', { maximumFractionDigits: 2 });

  return (
    <div className="card overflow-hidden">
      {/* Chart Header */}
      <div className="p-4 border-b border-gray-100">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-bold text-lg text-gray-900">
              {name}
            </h2>
            <div className="flex items-baseline gap-3 mt-1">
              <span className="text-2xl font-bold text-gray-900">
                ₹{fmt(currentPrice)}
              </span>
              <span className={`flex items-center gap-1 text-base font-semibold ${isUp ? 'gain' : 'loss'}`}>
                {isUp ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
                {isUp ? '+' : ''}{fmt(change)} ({isUp ? '+' : ''}{changePercent.toFixed(2)}%)
              </span>
            </div>
          </div>

          {/* Chart Type + Timeframe */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Chart type toggle */}
            <div className="flex rounded-md border border-gray-200 overflow-hidden">
              {(['candlestick', 'line', 'area'] as ChartType[]).map((t) => (
                <button
                  key={t}
                  onClick={() => setChartType(t)}
                  className={`px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                    chartType === t
                      ? 'bg-gray-900 text-white'
                      : 'text-gray-500 hover:bg-gray-50'
                  }`}
                >
                  {t === 'candlestick' ? 'OHLC' : t.charAt(0).toUpperCase() + t.slice(1)}
                </button>
              ))}
            </div>

            <Maximize2 size={16} className="text-gray-400 cursor-pointer hover:text-gray-700" />
          </div>
        </div>

        {/* Timeframe selector */}
        <div className="flex gap-1 mt-3">
          {TIMEFRAMES.map((tf) => (
            <button
              key={tf}
              onClick={() => setTimeframe(tf)}
              className={`tab-btn py-1 px-3 text-xs ${timeframe === tf ? 'active' : ''}`}
            >
              {tf}
            </button>
          ))}
        </div>
      </div>

      {/* OHLC Info Bar */}
      {ohlcDisplay && (
        <div className="flex gap-4 px-4 py-2 bg-gray-50 border-b border-gray-100 text-xs">
          {[
            { label: 'O', value: ohlcDisplay.open },
            { label: 'H', value: ohlcDisplay.high },
            { label: 'L', value: ohlcDisplay.low },
            { label: 'C', value: ohlcDisplay.close },
          ].map(({ label, value }) => (
            <span key={label} className="text-gray-600">
              <span className="text-gray-400">{label} </span>
              <span className="font-semibold">₹{fmt(value)}</span>
            </span>
          ))}
          {ohlcDisplay.volume != null && (
            <span className="text-gray-600">
              <span className="text-gray-400">Vol </span>
              <span className="font-semibold">{(ohlcDisplay.volume / 1e6).toFixed(2)}M</span>
            </span>
          )}
        </div>
      )}

      {/* Chart Area */}
      <div className="relative bg-gray-950">
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center z-10 bg-gray-950">
            <div className="flex flex-col items-center gap-3">
              <div className="w-8 h-8 border-2 border-red-500 border-t-transparent rounded-full animate-spin" />
              <span className="text-gray-400 text-sm">Loading chart...</span>
            </div>
          </div>
        )}
        <div ref={containerRef} className="w-full" style={{ height: 380 }} />
      </div>
    </div>
  );
}
