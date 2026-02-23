/**
 * Shared real-time price cache for the WealthBhi app.
 *
 * Architecture:
 *  - A single server-side in-memory store of latest prices for all symbols.
 *  - A background refresh loop (started lazily) fetches fresh data every
 *    REFRESH_INTERVAL ms.
 *  - Priority: NSE India API → Yahoo Finance bulk → existing mock random-walk.
 *  - All API routes and the SSE stream read from this cache synchronously.
 */

import { NIFTY_50_STOCKS, MARKET_INDICES } from '@/types';

// ─── Cache store ──────────────────────────────────────────────────────────────

export interface CachedPrice {
  lastPrice: number;
  change: number;
  changePercent: number;
  open: number;
  high: number;
  low: number;
  prevClose: number;
  volume: number;
  name?: string;
  updatedAt: number; // epoch ms
}

// Global map: symbol → CachedPrice
const cache = new Map<string, CachedPrice>();

// ─── Base / seed prices (used until first real fetch succeeds) ─────────────────

const BASE_PRICES: Record<string, number> = {
  'RELIANCE.NS': 2945, 'TCS.NS': 3890, 'HDFCBANK.NS': 1685, 'INFY.NS': 1780,
  'ICICIBANK.NS': 1145, 'HINDUNILVR.NS': 2380, 'ITC.NS': 465, 'SBIN.NS': 815,
  'BAJFINANCE.NS': 7250, 'LT.NS': 3680, 'KOTAKBANK.NS': 1865, 'AXISBANK.NS': 1132,
  'HCLTECH.NS': 1785, 'ASIANPAINT.NS': 2615, 'MARUTI.NS': 12450, 'SUNPHARMA.NS': 1695,
  'TITAN.NS': 3345, 'WIPRO.NS': 510, 'ULTRACEMCO.NS': 10800, 'ONGC.NS': 268,
  'NTPC.NS': 362, 'POWERGRID.NS': 315, 'TATAMOTORS.NS': 975, 'M&M.NS': 2930,
  'TECHM.NS': 1620, 'BAJAJFINSV.NS': 1580, 'NESTLEIND.NS': 2245, 'TATASTEEL.NS': 148,
  'JSWSTEEL.NS': 938, 'HINDALCO.NS': 668, 'COALINDIA.NS': 455, 'BPCL.NS': 342,
  'DIVISLAB.NS': 5490, 'CIPLA.NS': 1478, 'DRREDDY.NS': 6825, 'GRASIM.NS': 2748,
  'EICHERMOT.NS': 5480, 'HEROMOTOCO.NS': 4825, 'BRITANNIA.NS': 5695, 'HDFCLIFE.NS': 682,
  'SBILIFE.NS': 1625, 'APOLLOHOSP.NS': 6985, 'ADANIPORTS.NS': 1345, 'TATACONSUM.NS': 1148,
  'INDUSINDBK.NS': 1042, 'UPL.NS': 512, 'LTIM.NS': 5685, 'BAJAJ-AUTO.NS': 9280,
  'SHRIRAMFIN.NS': 2845, 'BEL.NS': 285,
  '^NSEI': 22400, '^BSESN': 73800, '^NSEBANK': 48500, '^CNXIT': 35200,
  'NIFTYMIDCAP100.NS': 51200, '^CNXPHARMA': 19800,
};

function seedCache(): void {
  const now = Date.now();
  for (const [sym, price] of Object.entries(BASE_PRICES)) {
    if (!cache.has(sym)) {
      cache.set(sym, {
        lastPrice: price,
        change: 0,
        changePercent: 0,
        open: price,
        high: price * 1.01,
        low: price * 0.99,
        prevClose: price,
        volume: 0,
        updatedAt: now,
      });
    }
  }
}

seedCache();

// ─── Accessors ────────────────────────────────────────────────────────────────

export function getCachedPrice(symbol: string): CachedPrice | undefined {
  return cache.get(symbol);
}

export function getAllCachedPrices(): Map<string, CachedPrice> {
  return cache;
}

export function getCacheAge(): number {
  // How many ms ago was the most recent update across all symbols?
  let latest = 0;
  for (const v of cache.values()) {
    if (v.updatedAt > latest) latest = v.updatedAt;
  }
  return latest ? Date.now() - latest : Infinity;
}

// ─── Refresh logic ────────────────────────────────────────────────────────────

const REFRESH_INTERVAL = 5000; // 5 seconds
let refreshTimer: ReturnType<typeof setTimeout> | null = null;
let refreshing = false;

async function refreshFromNSE(): Promise<boolean> {
  try {
    const { fetchNifty50Stocks, fetchAllIndices, invalidateSession } = await import('./nse-data');

    let stocks = await fetchNifty50Stocks();

    // If NSE returned suspiciously few stocks, the session may have expired —
    // invalidate it and try once more with a fresh cookie.
    if (stocks.length < 10) {
      invalidateSession();
      stocks = await fetchNifty50Stocks();
    }

    const indices = await fetchAllIndices();

    const now = Date.now();

    for (const s of stocks) {
      cache.set(s.symbol, {
        lastPrice: s.lastPrice,
        change: s.change,
        changePercent: s.changePercent,
        open: s.open,
        high: s.high,
        low: s.low,
        prevClose: s.prevClose,
        volume: s.volume,
        name: s.name,
        updatedAt: now,
      });
    }

    for (const idx of indices) {
      cache.set(idx.symbol, {
        lastPrice: idx.lastPrice,
        change: idx.change,
        changePercent: idx.changePercent,
        open: idx.open,
        high: idx.high,
        low: idx.low,
        prevClose: idx.prevClose,
        volume: 0,
        name: idx.name,
        updatedAt: now,
      });
    }

    if (stocks.length < 10) {
      console.warn(`[PriceCache] NSE returned only ${stocks.length} stocks — skipping update`);
      return false;
    }
    console.log(`[PriceCache] NSE refresh OK — ${stocks.length} stocks, ${indices.length} indices`);
    return true;
  } catch (err) {
    console.warn('[PriceCache] NSE refresh failed:', (err as Error).message);
    return false;
  }
}

async function refreshFromYahoo(): Promise<boolean> {
  try {
    const { getYahooFinance } = await import('./yahoo');
    const yahooFinance = await getYahooFinance();

    const symbols = [
      ...NIFTY_50_STOCKS.map((s) => s.symbol),
      ...MARKET_INDICES.map((i) => i.symbol),
    ];

    // Fetch in batches of 10 to avoid hammering Yahoo
    const BATCH = 10;
    const now = Date.now();
    let updated = 0;

    for (let i = 0; i < symbols.length; i += BATCH) {
      const batch = symbols.slice(i, i + BATCH);
      const results = await Promise.allSettled(
        batch.map((sym) => yahooFinance.quote(sym))
      );

      for (let j = 0; j < batch.length; j++) {
        const r = results[j];
        if (r.status !== 'fulfilled' || !r.value) continue;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const q = r.value as any;
        const sym = batch[j];
        const prev = cache.get(sym);

        cache.set(sym, {
          lastPrice: q.regularMarketPrice ?? prev?.lastPrice ?? BASE_PRICES[sym] ?? 0,
          change: q.regularMarketChange ?? 0,
          changePercent: q.regularMarketChangePercent ?? 0,
          open: q.regularMarketOpen ?? 0,
          high: q.regularMarketDayHigh ?? 0,
          low: q.regularMarketDayLow ?? 0,
          prevClose: q.regularMarketPreviousClose ?? 0,
          volume: q.regularMarketVolume ?? 0,
          name: q.longName ?? q.shortName ?? prev?.name,
          updatedAt: now,
        });
        updated++;
      }
    }

    console.log(`[PriceCache] Yahoo Finance refresh OK — ${updated} symbols`);
    return updated > 0;
  } catch (err) {
    console.warn('[PriceCache] Yahoo Finance refresh failed:', (err as Error).message);
    return false;
  }
}

/** Small random-walk nudge so the UI keeps moving when both live sources fail */
function refreshMock(): void {
  const now = Date.now();
  for (const [sym, entry] of cache.entries()) {
    const vol = sym.startsWith('^') || sym === 'NIFTYMIDCAP100.NS' ? 0.0008 : 0.002;
    const base = entry.prevClose || entry.lastPrice;
    const change = base * vol * (Math.random() - 0.5) * 2;
    const newPrice = Math.round((entry.lastPrice + change) * 100) / 100;
    const delta = newPrice - base;
    cache.set(sym, {
      ...entry,
      lastPrice: newPrice,
      change: Math.round(delta * 100) / 100,
      changePercent: Math.round((delta / base) * 10000) / 100,
      updatedAt: now,
    });
  }
}

async function refresh(): Promise<void> {
  if (refreshing) return;
  refreshing = true;

  try {
    // 1st choice: NSE India (real-time)
    const nseOk = await refreshFromNSE();
    if (!nseOk) {
      // 2nd choice: Yahoo Finance (slightly delayed but real)
      const yahooOk = await refreshFromYahoo();
      if (!yahooOk) {
        // 3rd: nudge mock prices so they keep moving
        refreshMock();
      }
    }
  } finally {
    refreshing = false;
  }
}

// ─── Background loop ──────────────────────────────────────────────────────────

let loopStarted = false;

export function startPriceRefreshLoop(): void {
  if (loopStarted) return;
  loopStarted = true;

  const tick = async () => {
    await refresh();
    refreshTimer = setTimeout(tick, REFRESH_INTERVAL);
  };

  // Kick off immediately
  tick();
}

export function stopPriceRefreshLoop(): void {
  if (refreshTimer) {
    clearTimeout(refreshTimer);
    refreshTimer = null;
  }
  loopStarted = false;
}

/** Force a one-shot refresh (used by API routes to warm up cache on demand). */
export async function ensureFreshCache(): Promise<void> {
  startPriceRefreshLoop(); // idempotent
  // If cache is older than 8s, wait for a refresh
  if (getCacheAge() > 8000) {
    await refresh();
  }
}
