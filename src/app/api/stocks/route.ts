import { NextRequest, NextResponse } from 'next/server';
import { NIFTY_50_STOCKS } from '@/types';
import { getStockQuote, searchStocks, updatePrices } from '@/lib/market-data';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get('q');
  const sector = searchParams.get('sector');
  const limit = parseInt(searchParams.get('limit') ?? '50');

  try {
    updatePrices();

    if (query) {
      const results = await searchStocks(query);
      return NextResponse.json({ stocks: results });
    }

    let stocks = NIFTY_50_STOCKS;
    if (sector) stocks = stocks.filter((s) => s.sector === sector);
    stocks = stocks.slice(0, limit);

    const quotes = await Promise.all(
      stocks.map((s) => getStockQuote(s.symbol).catch(() => null))
    );

    return NextResponse.json({
      stocks: quotes.filter(Boolean),
      total: NIFTY_50_STOCKS.length,
      timestamp: Date.now(),
    });
  } catch (error) {
    console.error('Stocks API error:', error);
    return NextResponse.json({ error: 'Failed to fetch stocks' }, { status: 500 });
  }
}
