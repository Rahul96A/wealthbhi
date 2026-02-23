import { NextRequest, NextResponse } from 'next/server';
import { getStockQuote } from '@/lib/market-data';

// In-memory watchlist for demo (replace with DB in production)
const watchlistStore: string[] = ['RELIANCE.NS', 'TCS.NS', 'HDFCBANK.NS', 'INFY.NS', 'ICICIBANK.NS'];

export async function GET() {
  try {
    const quotes = await Promise.all(
      watchlistStore.map((sym) =>
        getStockQuote(sym).then((q) => ({
          symbol: q.symbol,
          name: q.name,
          lastPrice: q.lastPrice,
          change: q.change,
          changePercent: q.changePercent,
        }))
      )
    );
    return NextResponse.json({ watchlist: quotes, timestamp: Date.now() });
  } catch (error) {
    console.error('Watchlist GET error:', error);
    return NextResponse.json({ error: 'Failed to fetch watchlist' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { symbol } = body;

    if (!symbol) {
      return NextResponse.json({ error: 'Symbol required' }, { status: 400 });
    }

    if (!watchlistStore.includes(symbol)) {
      watchlistStore.push(symbol);
    }

    return NextResponse.json({ message: 'Added to watchlist', symbol });
  } catch (error) {
    console.error('Watchlist POST error:', error);
    return NextResponse.json({ error: 'Failed to add to watchlist' }, { status: 500 });
  }
}
