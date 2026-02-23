import { NextRequest, NextResponse } from 'next/server';
import { getStockQuote, updatePrices } from '@/lib/market-data';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ symbol: string }> }
) {
  const { symbol } = await params;
  const decodedSymbol = decodeURIComponent(symbol);

  try {
    updatePrices();
    const quote = await getStockQuote(decodedSymbol);
    return NextResponse.json({ quote, timestamp: Date.now() });
  } catch (error) {
    console.error(`Stock quote error for ${decodedSymbol}:`, error);
    return NextResponse.json({ error: 'Failed to fetch stock data' }, { status: 500 });
  }
}
