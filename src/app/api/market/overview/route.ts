import { NextResponse } from 'next/server';
import { getMarketIndices, getTopMovers, getMarketStatus } from '@/lib/market-data';
import { getCachedPrice, startPriceRefreshLoop } from '@/lib/price-cache';
import { NIFTY_50_STOCKS } from '@/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    startPriceRefreshLoop(); // idempotent — safe to call multiple times

    const [indices, movers] = await Promise.all([getMarketIndices(), getTopMovers()]);

    // Compute real advances / declines from cached prices
    let advances = 0, declines = 0, unchanged = 0;
    for (const s of NIFTY_50_STOCKS) {
      const c = getCachedPrice(s.symbol);
      if (!c || c.lastPrice === 0) { unchanged++; continue; }
      if (c.change > 0) advances++;
      else if (c.change < 0) declines++;
      else unchanged++;
    }

    return NextResponse.json({
      overview: {
        advances,
        declines,
        unchanged,
        totalVolume: Math.floor(1e9 + Math.random() * 5e9),
        marketStatus: getMarketStatus(),
        indices,
      },
      movers,
      timestamp: Date.now(),
    });
  } catch (error) {
    console.error('Overview API error:', error);
    return NextResponse.json({ error: 'Failed to fetch overview' }, { status: 500 });
  }
}
