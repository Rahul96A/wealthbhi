import { NextRequest, NextResponse } from 'next/server';
import { getHistoricalData } from '@/lib/market-data';

export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ symbol: string }> }
) {
  const { symbol } = await params;
  const { searchParams } = new URL(request.url);
  const timeframe = searchParams.get('timeframe') ?? '3M';
  const decodedSymbol = decodeURIComponent(symbol);

  try {
    const data = await getHistoricalData(decodedSymbol, timeframe);
    return NextResponse.json({ data, symbol: decodedSymbol, timeframe, timestamp: Date.now() });
  } catch (error) {
    console.error(`History error for ${decodedSymbol}:`, error);
    return NextResponse.json({ error: 'Failed to fetch historical data' }, { status: 500 });
  }
}
