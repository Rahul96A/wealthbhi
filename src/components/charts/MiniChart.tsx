'use client';

import { useEffect, useRef } from 'react';

interface MiniChartProps {
  data: { time: string; value: number }[];
  isUp: boolean;
  width?: number;
  height?: number;
}

export default function MiniChart({ data, isUp, width = 80, height = 32 }: MiniChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current || data.length === 0) return;

    const init = async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const lc: any = await import('lightweight-charts');
      const { createChart, ColorType, AreaSeries } = lc;
      const container = containerRef.current!;

      const chart = createChart(container, {
        width,
        height,
        layout: { background: { type: ColorType.Solid, color: 'transparent' }, textColor: 'transparent' },
        grid: { vertLines: { visible: false }, horzLines: { visible: false } },
        crosshair: { vertLine: { visible: false }, horzLine: { visible: false } },
        rightPriceScale: { visible: false, borderVisible: false },
        leftPriceScale: { visible: false },
        timeScale: { visible: false, borderVisible: false },
        handleScroll: false,
        handleScale: false,
      });

      const series = chart.addSeries(AreaSeries, {
        topColor: isUp ? 'rgba(34,197,94,0.3)' : 'rgba(239,68,68,0.3)',
        bottomColor: isUp ? 'rgba(34,197,94,0.0)' : 'rgba(239,68,68,0.0)',
        lineColor: isUp ? '#22c55e' : '#ef4444',
        lineWidth: 1.5,
        priceLineVisible: false,
        lastValueVisible: false,
      });

      series.setData(data);
      chart.timeScale().fitContent();

      return () => { try { chart.remove(); } catch {} };
    };

    let cleanup: (() => void) | undefined;
    init().then((fn) => { cleanup = fn; });
    return () => { cleanup?.(); };
  }, [data, isUp, width, height]);

  return <div ref={containerRef} style={{ width, height }} />;
}
