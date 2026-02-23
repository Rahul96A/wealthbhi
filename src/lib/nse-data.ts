/**
 * NSE India Real-Time Data Service
 * Fetches live market data from NSE India's public API endpoints.
 * NSE requires a prior homepage visit to acquire session cookies.
 */

const NSE_HOME = 'https://www.nseindia.com';
const NSE_API = 'https://www.nseindia.com/api';

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36';

// ─── Session (cookie) management ─────────────────────────────────────────────

interface Session {
  cookies: string;
  expiry: number;
}

let session: Session | null = null;

/** Force a fresh cookie on the next API call (call when partial/bad data received). */
export function invalidateSession(): void {
  session = null;
}

async function getSession(): Promise<string> {
  if (session && session.expiry > Date.now()) return session.cookies;

  try {
    const res = await fetch(NSE_HOME, {
      headers: {
        'User-Agent': UA,
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
        'Accept-Encoding': 'gzip, deflate, br',
        Connection: 'keep-alive',
        'Upgrade-Insecure-Requests': '1',
      },
      // 10 second timeout
      signal: AbortSignal.timeout(10000),
    });

    const raw = res.headers.get('set-cookie') ?? '';
    if (raw) {
      // Collapse multi-value set-cookie into a single Cookie header string
      const cookies = raw
        .split(/,(?=[^;]+=[^;]+)/)
        .map((c) => c.split(';')[0].trim())
        .filter(Boolean)
        .join('; ');

      session = { cookies, expiry: Date.now() + 6 * 60 * 1000 }; // 6 min expiry
      return cookies;
    }
  } catch {
    // session fetch failed — continue with empty cookies
  }
  return '';
}

async function nseGet(path: string): Promise<unknown> {
  const cookies = await getSession();

  const headers: Record<string, string> = {
    'User-Agent': UA,
    Accept: 'application/json, text/plain, */*',
    'Accept-Language': 'en-US,en;q=0.9',
    Referer: 'https://www.nseindia.com/',
    'X-Requested-With': 'XMLHttpRequest',
    Connection: 'keep-alive',
  };
  if (cookies) headers['Cookie'] = cookies;

  const res = await fetch(`${NSE_API}${path}`, {
    headers,
    signal: AbortSignal.timeout(8000),
    cache: 'no-store',
  });

  if (!res.ok) throw new Error(`NSE ${path} → HTTP ${res.status}`);
  return res.json();
}

// ─── Public types ─────────────────────────────────────────────────────────────

export interface NSEStock {
  symbol: string; // "RELIANCE.NS" format
  name: string;
  lastPrice: number;
  change: number;
  changePercent: number;
  open: number;
  high: number;
  low: number;
  prevClose: number;
  volume: number;
  timestamp: number;
}

export interface NSEIndex {
  /** Our internal symbol e.g. "^NSEI" */
  symbol: string;
  name: string;
  lastPrice: number;
  change: number;
  changePercent: number;
  open: number;
  high: number;
  low: number;
  prevClose: number;
  timestamp: number;
}

// NSE index name → our internal symbol
const NSE_INDEX_MAP: Record<string, string> = {
  'NIFTY 50': '^NSEI',
  'NIFTY BANK': '^NSEBANK',
  'NIFTY IT': '^CNXIT',
  'NIFTY PHARMA': '^CNXPHARMA',
  'NIFTY MIDCAP 100': 'NIFTYMIDCAP100.NS',
  'S&P BSE SENSEX': '^BSESN',
  SENSEX: '^BSESN',
};

// ─── Fetch all NIFTY 50 stocks ────────────────────────────────────────────────

export async function fetchNifty50Stocks(): Promise<NSEStock[]> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const data = (await nseGet('/equity-stockIndices?index=NIFTY%2050')) as any;
  // Stocks have a `series` field (e.g. "EQ"); the index summary row does not.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (data?.data ?? []).filter((d: any) => Boolean(d.series))
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .map((d: any): NSEStock => ({
      symbol: `${d.symbol}.NS`,
      name: d.meta?.companyName ?? d.symbol,
      lastPrice: d.lastPrice ?? 0,
      change: d.change ?? 0,
      changePercent: d.pChange ?? 0,
      open: d.open ?? 0,
      high: d.dayHigh ?? 0,
      low: d.dayLow ?? 0,
      prevClose: d.previousClose ?? 0,
      volume: d.totalTradedVolume ?? 0,
      timestamp: Date.now(),
    }));
}

// ─── Fetch all market indices ─────────────────────────────────────────────────

export async function fetchAllIndices(): Promise<NSEIndex[]> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const data = (await nseGet('/allIndices')) as any;
  const results: NSEIndex[] = [];
  const now = Date.now();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  for (const d of data?.data ?? []) {
    const sym = NSE_INDEX_MAP[d.index];
    if (!sym) continue;
    results.push({
      symbol: sym,
      name: d.index,
      lastPrice: d.last ?? 0,
      change: d.variation ?? 0,          // NSE field: "variation"
      changePercent: d.percentChange ?? 0, // NSE field: "percentChange"
      open: d.open ?? 0,
      high: d.high ?? 0,
      low: d.low ?? 0,
      prevClose: d.previousClose ?? 0,
      timestamp: now,
    });
  }

  // SENSEX is not available on NSE — fetch via Yahoo Finance as fallback
  const hasSensex = results.some((r) => r.symbol === '^BSESN');
  if (!hasSensex) {
    try {
      const { getYahooFinance } = await import('./yahoo');
      const yahooFinance = await getYahooFinance();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const q: any = await yahooFinance.quote('^BSESN');
      if (q) {
        results.push({
          symbol: '^BSESN',
          name: 'SENSEX',
          lastPrice: q.regularMarketPrice ?? 0,
          change: q.regularMarketChange ?? 0,
          changePercent: q.regularMarketChangePercent ?? 0,
          open: q.regularMarketOpen ?? 0,
          high: q.regularMarketDayHigh ?? 0,
          low: q.regularMarketDayLow ?? 0,
          prevClose: q.regularMarketPreviousClose ?? 0,
          timestamp: now,
        });
      }
    } catch { /* SENSEX will remain at last cached / mock value */ }
  }

  return results;
}

// ─── Fetch single stock quote ─────────────────────────────────────────────────

export async function fetchStockQuote(symbol: string): Promise<NSEStock | null> {
  const nseSymbol = symbol.replace('.NS', '').replace('.BO', '');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const data = (await nseGet(`/quote-equity?symbol=${encodeURIComponent(nseSymbol)}`)) as any;
  const p = data?.priceInfo;
  if (!p) return null;

  return {
    symbol,
    name: data.info?.companyName ?? symbol,
    lastPrice: p.lastPrice ?? 0,
    change: p.change ?? 0,
    changePercent: p.pChange ?? 0,
    open: p.open ?? 0,
    high: p.intraDayHighLow?.max ?? 0,
    low: p.intraDayHighLow?.min ?? 0,
    prevClose: p.previousClose ?? 0,
    volume: p.totalTradedVolume ?? 0,
    timestamp: Date.now(),
  };
}

// ─── Fetch top movers (gainers + losers) ─────────────────────────────────────

export async function fetchTopMovers(): Promise<{ gainers: NSEStock[]; losers: NSEStock[] }> {
  const stocks = await fetchNifty50Stocks();
  const sorted = [...stocks].sort((a, b) => b.changePercent - a.changePercent);
  return {
    gainers: sorted.slice(0, 5),
    losers: sorted.slice(-5).reverse(),
  };
}
