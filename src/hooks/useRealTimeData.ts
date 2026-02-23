'use client';

import { useEffect, useRef, useState, useCallback } from 'react';

interface PriceUpdate {
  symbol: string;
  price: number;
}

interface IndexUpdate {
  symbol: string;
  name: string;
  price: number;
}

interface SSEUpdate {
  type: 'connected' | 'update';
  stocks?: PriceUpdate[];
  indices?: IndexUpdate[];
  timestamp?: number;
}

export function useRealTimeData(symbols: string[] = []) {
  const [prices, setPrices] = useState<Record<string, number>>({});
  const [indexPrices, setIndexPrices] = useState<Record<string, number>>({});
  const [connected, setConnected] = useState(false);
  const eventSourceRef = useRef<EventSource | null>(null);
  const symbolsKey = symbols.join(',');

  const connect = useCallback(() => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
    }

    const url = `/api/sse${symbolsKey ? `?symbols=${encodeURIComponent(symbolsKey)}` : ''}`;
    const es = new EventSource(url);
    eventSourceRef.current = es;

    es.onopen = () => setConnected(true);

    es.onmessage = (e) => {
      try {
        const data: SSEUpdate = JSON.parse(e.data);
        if (data.type === 'update') {
          if (data.stocks) {
            setPrices((prev) => {
              const next = { ...prev };
              data.stocks!.forEach((s) => { next[s.symbol] = s.price; });
              return next;
            });
          }
          if (data.indices) {
            setIndexPrices((prev) => {
              const next = { ...prev };
              data.indices!.forEach((i) => { next[i.symbol] = i.price; });
              return next;
            });
          }
        }
      } catch {}
    };

    es.onerror = () => {
      setConnected(false);
      es.close();
      // Reconnect after 5s
      setTimeout(connect, 5000);
    };
  }, [symbolsKey]);

  useEffect(() => {
    connect();
    return () => {
      eventSourceRef.current?.close();
    };
  }, [connect]);

  return { prices, indexPrices, connected };
}

export function useStockPrice(symbol: string) {
  const { prices, connected } = useRealTimeData([symbol]);
  return { price: prices[symbol], connected };
}
