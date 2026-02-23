import { CandlestickData, MarketIndex, StockQuote, TopMover, NIFTY_50_STOCKS, MARKET_INDICES } from '@/types';
import { format, subDays, eachDayOfInterval, isWeekend } from 'date-fns';
import { getCachedPrice, ensureFreshCache } from './price-cache';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function r2(n: number) { return Math.round(n * 100) / 100; }

// ─── Legacy random-walk (only used for historical / intraday generation) ──────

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

// ─── getLivePrice: reads from shared cache (real-time) ───────────────────────

/**
 * Returns the current live price for any symbol.
 * All callers should prefer using getCachedPrice() directly when they need
 * the full price object; this helper returns just the lastPrice number.
 */
export function getLivePrice(symbol: string): number {
  const cached = getCachedPrice(symbol);
  if (cached && cached.lastPrice > 0) return cached.lastPrice;
  return BASE_PRICES[symbol] ?? 1000;
}

/**
 * No-op kept for backward compatibility.
 * The price cache now refreshes on its own background timer.
 */
export function updatePrices(): void {
  // Intentionally empty — real updates happen in price-cache.ts
}

// ─── Historical Data Generator ────────────────────────────────────────────────

export function generateHistoricalData(symbol: string, days: number): CandlestickData[] {
  const basePrice = getCachedPrice(symbol)?.prevClose ?? BASE_PRICES[symbol] ?? 1000;
  const endDate = new Date();
  const startDate = subDays(endDate, days);
  const tradingDays = eachDayOfInterval({ start: startDate, end: endDate }).filter(
    (d) => !isWeekend(d)
  );

  const data: CandlestickData[] = [];
  let price = basePrice * (0.8 + Math.random() * 0.4);
  const dailyVol = basePrice * 0.015;

  for (const day of tradingDays) {
    const open = r2(price + (Math.random() - 0.5) * dailyVol * 0.3);
    const change = (Math.random() - 0.48) * dailyVol;
    const close = r2(Math.max(open * 0.95, Math.min(open * 1.05, open + change)));
    const high = r2(Math.max(open, close) + Math.random() * dailyVol * 0.4);
    const low = r2(Math.min(open, close) - Math.random() * dailyVol * 0.4);
    const volume = Math.floor(500_000 + Math.random() * 5_000_000);
    data.push({ time: format(day, 'yyyy-MM-dd'), open, high, low, close, volume });
    price = close;
  }
  return data;
}

export function generateIntradayData(symbol: string): CandlestickData[] {
  const basePrice = getCachedPrice(symbol)?.open ?? BASE_PRICES[symbol] ?? 1000;
  const data: CandlestickData[] = [];
  const today = new Date();
  let price = basePrice * (0.99 + Math.random() * 0.02);

  for (let h = 9; h <= 15; h++) {
    const maxMin = h === 15 ? 30 : 60;
    for (let m = h === 9 ? 15 : 0; m < maxMin; m += 5) {
      const t = new Date(today);
      t.setHours(h, m, 0, 0);
      const timeStr = format(t, 'yyyy-MM-dd') + 'T' + format(t, 'HH:mm:ss');
      const open = r2(price);
      const close = r2(price + (Math.random() - 0.48) * price * 0.003);
      const high = r2(Math.max(open, close) + Math.random() * price * 0.002);
      const low = r2(Math.min(open, close) - Math.random() * price * 0.002);
      const volume = Math.floor(10_000 + Math.random() * 100_000);
      data.push({ time: timeStr as string, open, high, low, close, volume });
      price = close;
    }
  }
  return data;
}

// ─── Stock Quotes ─────────────────────────────────────────────────────────────

export async function getStockQuote(symbol: string): Promise<StockQuote> {
  await ensureFreshCache();

  // 1. Try price cache (populated by NSE / Yahoo)
  const cached = getCachedPrice(symbol);
  if (cached && cached.lastPrice > 0) {
    const stockInfo = NIFTY_50_STOCKS.find((s) => s.symbol === symbol);
    return {
      symbol,
      name: cached.name ?? stockInfo?.name ?? symbol.replace(/\.NS|\.BO/, ''),
      exchange: symbol.endsWith('.BO') ? 'BSE' : 'NSE',
      lastPrice: cached.lastPrice,
      change: cached.change,
      changePercent: cached.changePercent,
      open: cached.open,
      high: cached.high,
      low: cached.low,
      prevClose: cached.prevClose,
      volume: cached.volume,
      sector: stockInfo?.sector,
      timestamp: cached.updatedAt,
    };
  }

  // 2. Direct Yahoo Finance call (for symbols not in cache)
  try {
    const { getYahooFinance } = await import('./yahoo');
    const yahooFinance = await getYahooFinance();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const result: any = await yahooFinance.quote(symbol);
    if (result) {
      return {
        symbol: result.symbol ?? symbol,
        name: result.longName ?? result.shortName ?? symbol,
        exchange: result.exchange ?? 'NSE',
        lastPrice: result.regularMarketPrice ?? 0,
        change: result.regularMarketChange ?? 0,
        changePercent: result.regularMarketChangePercent ?? 0,
        open: result.regularMarketOpen ?? 0,
        high: result.regularMarketDayHigh ?? 0,
        low: result.regularMarketDayLow ?? 0,
        prevClose: result.regularMarketPreviousClose ?? 0,
        volume: result.regularMarketVolume ?? 0,
        marketCap: result.marketCap,
        pe: result.trailingPE,
        eps: result.epsTrailingTwelveMonths,
        week52High: result.fiftyTwoWeekHigh,
        week52Low: result.fiftyTwoWeekLow,
        avgVolume: result.averageDailyVolume3Month,
        bid: result.bid,
        ask: result.ask,
        timestamp: Date.now(),
      };
    }
  } catch { /* fall through */ }

  // 3. Mock fallback
  return getMockStockQuote(symbol);
}

function getMockStockQuote(symbol: string): StockQuote {
  const stockInfo = NIFTY_50_STOCKS.find((s) => s.symbol === symbol);
  const basePrice = BASE_PRICES[symbol] ?? 1000;
  const livePrice = getLivePrice(symbol);
  const change = livePrice - basePrice;

  return {
    symbol,
    name: stockInfo?.name ?? symbol.replace(/\.NS|\.BO/, ''),
    exchange: symbol.endsWith('.BO') ? 'BSE' : 'NSE',
    lastPrice: livePrice,
    change: r2(change),
    changePercent: r2((change / basePrice) * 100),
    open: r2(basePrice * (0.99 + Math.random() * 0.02)),
    high: r2(livePrice * 1.015),
    low: r2(livePrice * 0.985),
    prevClose: r2(basePrice),
    volume: Math.floor(500_000 + Math.random() * 5_000_000),
    marketCap: livePrice * (Math.floor(Math.random() * 500 + 100) * 1e7),
    pe: 15 + Math.random() * 30,
    eps: livePrice / (15 + Math.random() * 30),
    week52High: r2(basePrice * 1.35),
    week52Low: r2(basePrice * 0.65),
    avgVolume: 2_000_000 + Math.random() * 3_000_000,
    sector: stockInfo?.sector,
    timestamp: Date.now(),
  };
}

// ─── Market Indices ───────────────────────────────────────────────────────────

export async function getMarketIndices(): Promise<MarketIndex[]> {
  await ensureFreshCache();

  return MARKET_INDICES.map((idx) => {
    const cached = getCachedPrice(idx.symbol);
    if (cached && cached.lastPrice > 0) {
      return {
        symbol: idx.symbol,
        name: cached.name ?? idx.name,
        exchange: idx.exchange,
        lastPrice: cached.lastPrice,
        change: cached.change,
        changePercent: cached.changePercent,
        open: cached.open,
        high: cached.high,
        low: cached.low,
        prevClose: cached.prevClose,
      };
    }
    return getMockIndex(idx);
  });
}

function getMockIndex(idx: { symbol: string; name: string; exchange: string }): MarketIndex {
  const base = BASE_PRICES[idx.symbol] ?? 20000;
  const live = getLivePrice(idx.symbol);
  const change = live - base;
  return {
    symbol: idx.symbol,
    name: idx.name,
    exchange: idx.exchange,
    lastPrice: live,
    change: r2(change),
    changePercent: r2((change / base) * 100),
    open: r2(base * 0.998),
    high: r2(live * 1.008),
    low: r2(live * 0.992),
    prevClose: r2(base),
  };
}

// ─── Top Movers ───────────────────────────────────────────────────────────────

export async function getTopMovers(): Promise<{ gainers: TopMover[]; losers: TopMover[] }> {
  await ensureFreshCache();

  const quotes = NIFTY_50_STOCKS.map((s) => {
    const cached = getCachedPrice(s.symbol);
    if (!cached || cached.lastPrice === 0) return null;
    return {
      symbol: s.symbol,
      name: cached.name ?? s.name,
      lastPrice: cached.lastPrice,
      change: cached.change,
      changePercent: cached.changePercent,
      volume: cached.volume,
      sector: s.sector,
    } as TopMover;
  }).filter(Boolean) as TopMover[];

  // Fall back to live mock prices if cache is empty
  if (quotes.length === 0) {
    const fallback = NIFTY_50_STOCKS.slice(0, 20).map((s) => {
      const lp = getLivePrice(s.symbol);
      const base = BASE_PRICES[s.symbol] ?? 1000;
      return {
        symbol: s.symbol,
        name: s.name,
        lastPrice: lp,
        change: r2(lp - base),
        changePercent: r2(((lp - base) / base) * 100),
        volume: Math.floor(500_000 + Math.random() * 5_000_000),
        sector: s.sector,
      } as TopMover;
    });
    const sorted = fallback.sort((a, b) => b.changePercent - a.changePercent);
    return { gainers: sorted.slice(0, 5), losers: sorted.slice(-5).reverse() };
  }

  const sorted = [...quotes].sort((a, b) => b.changePercent - a.changePercent);
  return { gainers: sorted.slice(0, 5), losers: sorted.slice(-5).reverse() };
}

// ─── Historical Candles ───────────────────────────────────────────────────────

export async function getHistoricalData(symbol: string, timeframe: string): Promise<CandlestickData[]> {
  if (timeframe === '1D') return generateIntradayData(symbol);

  const daysMap: Record<string, number> = {
    '1W': 7, '1M': 30, '3M': 90, '6M': 180, '1Y': 365, '5Y': 1825,
  };
  const days = daysMap[timeframe] ?? 90;

  try {
    const { getYahooFinance } = await import('./yahoo');
    const yahooFinance = await getYahooFinance();
    const period1 = subDays(new Date(), days);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const result: any = await yahooFinance.historical(symbol, {
      period1,
      interval: days <= 7 ? '1h' : days <= 90 ? '1d' : '1wk',
    });

    if (result && result.length > 0) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return result.map((d: any) => ({
        time: format(d.date, 'yyyy-MM-dd'),
        open: d.open ?? 0,
        high: d.high ?? 0,
        low: d.low ?? 0,
        close: d.close ?? 0,
        volume: d.volume ?? 0,
      }));
    }
  } catch { /* fall through */ }

  return generateHistoricalData(symbol, days);
}

// ─── Search ───────────────────────────────────────────────────────────────────

export async function searchStocks(query: string) {
  const localMatches = NIFTY_50_STOCKS.filter(
    (s) =>
      s.name.toLowerCase().includes(query.toLowerCase()) ||
      s.symbol.toLowerCase().includes(query.toLowerCase())
  ).slice(0, 8);

  if (localMatches.length >= 3) return localMatches;

  try {
    const { getYahooFinance } = await import('./yahoo');
    const yahooFinance = await getYahooFinance();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const results: any = await yahooFinance.search(query + ' NSE India');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (results.quotes ?? []).slice(0, 8).map((q: any) => ({
      symbol: q.symbol,
      name: q.longname ?? q.symbol,
      exchange: q.exchDisp ?? 'NSE',
      sector: undefined,
    }));
  } catch {
    return localMatches;
  }
}

// ─── Market Status ────────────────────────────────────────────────────────────

export function getMarketStatus(): 'open' | 'closed' | 'pre-open' {
  const now = new Date();
  const ist = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
  const h = ist.getHours();
  const m = ist.getMinutes();
  const day = ist.getDay();

  if (day === 0 || day === 6) return 'closed';
  const mins = h * 60 + m;
  if (mins >= 555 && mins < 570) return 'pre-open'; // 9:15–9:30
  if (mins >= 570 && mins < 930) return 'open';     // 9:30–15:30
  return 'closed';
}
