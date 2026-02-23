import { NextRequest, NextResponse } from 'next/server';

// Shared store reference - in production use DB
const watchlistStore: string[] = ['RELIANCE.NS', 'TCS.NS', 'HDFCBANK.NS', 'INFY.NS', 'ICICIBANK.NS'];

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ symbol: string }> }
) {
  try {
    const { symbol } = await params;
    const decodedSymbol = decodeURIComponent(symbol);
    const index = watchlistStore.indexOf(decodedSymbol);
    if (index > -1) watchlistStore.splice(index, 1);
    return NextResponse.json({ message: 'Removed from watchlist', symbol: decodedSymbol });
  } catch (error) {
    console.error('Watchlist DELETE error:', error);
    return NextResponse.json({ error: 'Failed to remove from watchlist' }, { status: 500 });
  }
}
