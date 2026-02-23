import { NextRequest } from 'next/server';
import { getCachedPrice, startPriceRefreshLoop, getCacheAge } from '@/lib/price-cache';
import { NIFTY_50_STOCKS, MARKET_INDICES } from '@/types';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  // Ensure background price refresh loop is running
  startPriceRefreshLoop();

  const { searchParams } = new URL(request.url);
  const symbols = searchParams.get('symbols')?.split(',') ?? [];

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      let active = true;

      request.signal.addEventListener('abort', () => {
        active = false;
        try { controller.close(); } catch {}
      });

      const send = (data: unknown) => {
        if (!active) return;
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
        } catch {}
      };

      send({ type: 'connected', timestamp: Date.now() });

      while (active) {
        try {
          const watchSymbols = symbols.length > 0
            ? symbols
            : NIFTY_50_STOCKS.slice(0, 20).map((s) => s.symbol);

          const stockUpdates = watchSymbols.map((sym) => {
            const c = getCachedPrice(sym);
            return {
              symbol: sym,
              price: c?.lastPrice ?? 0,
              change: c?.change ?? 0,
              changePercent: c?.changePercent ?? 0,
            };
          });

          const indexUpdates = MARKET_INDICES.map((idx) => {
            const c = getCachedPrice(idx.symbol);
            return {
              symbol: idx.symbol,
              name: idx.name,
              price: c?.lastPrice ?? 0,
              change: c?.change ?? 0,
              changePercent: c?.changePercent ?? 0,
            };
          });

          send({
            type: 'update',
            stocks: stockUpdates,
            indices: indexUpdates,
            cacheAge: getCacheAge(),
            timestamp: Date.now(),
          });
        } catch (err) {
          console.error('SSE error:', err);
        }

        // Push an update every 3 seconds; real data refreshes in the cache every 5s
        await new Promise((r) => setTimeout(r, 3000));
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
      'Access-Control-Allow-Origin': '*',
    },
  });
}
