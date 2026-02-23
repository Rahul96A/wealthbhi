'use client';

import { useState, useEffect, useCallback } from 'react';
import { WatchlistItem } from '@/types';

export function useWatchlist() {
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchWatchlist = useCallback(async () => {
    try {
      const res = await fetch('/api/watchlist');
      const data = await res.json();
      setWatchlist(data.watchlist ?? []);
    } catch {
      setWatchlist([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchWatchlist();
    const interval = setInterval(fetchWatchlist, 10000);
    return () => clearInterval(interval);
  }, [fetchWatchlist]);

  const addToWatchlist = useCallback(async (symbol: string) => {
    try {
      await fetch('/api/watchlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ symbol }),
      });
      await fetchWatchlist();
    } catch {}
  }, [fetchWatchlist]);

  const removeFromWatchlist = useCallback(async (symbol: string) => {
    try {
      await fetch(`/api/watchlist/${encodeURIComponent(symbol)}`, { method: 'DELETE' });
      setWatchlist((prev) => prev.filter((w) => w.symbol !== symbol));
    } catch {}
  }, []);

  const isInWatchlist = useCallback(
    (symbol: string) => watchlist.some((w) => w.symbol === symbol),
    [watchlist]
  );

  return { watchlist, loading, addToWatchlist, removeFromWatchlist, isInWatchlist };
}
