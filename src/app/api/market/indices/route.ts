import { NextResponse } from 'next/server';
import { getMarketIndices } from '@/lib/market-data';
import { startPriceRefreshLoop } from '@/lib/price-cache';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  try {
    startPriceRefreshLoop();
    const indices = await getMarketIndices();
    return NextResponse.json({ indices, timestamp: Date.now() });
  } catch (error) {
    console.error('Indices API error:', error);
    return NextResponse.json({ error: 'Failed to fetch indices' }, { status: 500 });
  }
}
