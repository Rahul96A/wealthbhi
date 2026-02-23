import { NextResponse } from 'next/server';
import { getTopMovers } from '@/lib/market-data';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const movers = await getTopMovers();
    return NextResponse.json({ ...movers, timestamp: Date.now() });
  } catch (error) {
    console.error('Movers API error:', error);
    return NextResponse.json({ error: 'Failed to fetch movers' }, { status: 500 });
  }
}
