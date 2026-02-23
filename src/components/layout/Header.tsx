'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, Star, Bell, Menu, X, ChevronDown, BarChart2 } from 'lucide-react';
import { useStockSearch } from '@/hooks/useStockSearch';
import MarketTicker from './MarketTicker';

const NAV_LINKS = [
  { label: 'Markets', href: '/markets', sub: ['Indices', 'Stocks', 'Commodities', 'Currency'] },
  { label: 'Stocks', href: '/stocks', sub: ['NIFTY 50', 'Top Gainers', 'Top Losers', 'Most Active'] },
  { label: 'Watchlist', href: '/watchlist', sub: [] },
  { label: 'Portfolio', href: '/portfolio', sub: ['Overview', 'Holdings', 'Transactions'] },
  { label: 'News', href: '/news', sub: ['Market News', 'Company News', 'Economy'] },
];

export default function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const { results, loading, query, search, clear } = useStockSearch();
  const router = useRouter();
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        clear();
        setSearchOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [clear]);

  const handleSelectStock = (symbol: string) => {
    clear();
    setSearchOpen(false);
    router.push(`/stocks/${encodeURIComponent(symbol)}`);
  };

  return (
    <header className="sticky top-0 z-50">
      {/* Top Bar */}
      <div style={{ background: 'var(--header-bg)' }} className="px-4 py-0">
        <div className="max-w-7xl mx-auto flex items-center justify-between h-14">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 shrink-0">
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-red-600">
              <BarChart2 size={18} className="text-white" />
            </div>
            <div>
              <span className="text-white text-lg font-bold leading-none">Wealth</span>
              <span className="text-red-500 text-lg font-bold leading-none">Bhi</span>
            </div>
          </Link>

          {/* Search Bar */}
          <div ref={searchRef} className="flex-1 max-w-xl mx-6 relative">
            <div
              className={`flex items-center gap-2 px-3 py-2 rounded-lg bg-gray-800 border transition-colors ${
                searchOpen ? 'border-red-500' : 'border-gray-700'
              }`}
            >
              <Search size={15} className="text-gray-400 shrink-0" />
              <input
                type="text"
                value={query}
                onChange={(e) => { search(e.target.value); setSearchOpen(true); }}
                onFocus={() => setSearchOpen(true)}
                placeholder="Search stocks, indices, mutual funds..."
                className="w-full bg-transparent text-white text-sm placeholder-gray-500 outline-none"
              />
              {query && (
                <button onClick={clear} className="text-gray-400 hover:text-white">
                  <X size={14} />
                </button>
              )}
            </div>

            {/* Search Dropdown */}
            {searchOpen && (query || results.length > 0) && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-white rounded-lg shadow-xl border border-gray-200 z-50 max-h-80 overflow-y-auto">
                {loading && (
                  <div className="p-4 text-center text-gray-500 text-sm">Searching...</div>
                )}
                {!loading && results.length === 0 && query && (
                  <div className="p-4 text-center text-gray-500 text-sm">No results found</div>
                )}
                {results.map((r) => (
                  <button
                    key={r.symbol}
                    onClick={() => handleSelectStock(r.symbol)}
                    className="w-full flex items-center justify-between px-4 py-3 hover:bg-gray-50 border-b border-gray-100 last:border-0"
                  >
                    <div className="text-left">
                      <div className="font-semibold text-gray-900 text-sm">
                        {r.symbol.replace('.NS', '').replace('.BO', '')}
                      </div>
                      <div className="text-gray-500 text-xs">{r.name}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      {r.sector && (
                        <span className="text-xs bg-blue-50 text-blue-600 px-2 py-0.5 rounded">
                          {r.sector}
                        </span>
                      )}
                      <span className="text-xs text-gray-400">{r.exchange ?? 'NSE'}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center gap-3">
            <Link href="/watchlist" className="text-gray-300 hover:text-white">
              <Star size={18} />
            </Link>
            <button className="text-gray-300 hover:text-white">
              <Bell size={18} />
            </button>
            <button
              className="md:hidden text-gray-300 hover:text-white"
              onClick={() => setMobileOpen(!mobileOpen)}
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </div>

      {/* Navigation Bar */}
      <nav
        style={{ background: 'var(--header-bg)', borderTop: '1px solid var(--header-border)' }}
        className="hidden md:block"
      >
        <div className="max-w-7xl mx-auto px-4">
          <ul className="flex items-center gap-1">
            {NAV_LINKS.map((link) => (
              <li
                key={link.href}
                className="relative"
                onMouseEnter={() => link.sub.length > 0 && setActiveDropdown(link.href)}
                onMouseLeave={() => setActiveDropdown(null)}
              >
                <Link
                  href={link.href}
                  className="flex items-center gap-1 px-4 py-3 text-gray-300 hover:text-white text-sm font-medium transition-colors hover:bg-white/5 rounded"
                >
                  {link.label}
                  {link.sub.length > 0 && <ChevronDown size={13} />}
                </Link>

                {link.sub.length > 0 && activeDropdown === link.href && (
                  <div className="absolute top-full left-0 bg-white rounded-lg shadow-xl border border-gray-200 z-50 min-w-44 py-1">
                    {link.sub.map((sub) => (
                      <Link
                        key={sub}
                        href={`${link.href}?tab=${sub.toLowerCase().replace(/ /g, '-')}`}
                        className="block px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 hover:text-red-600"
                      >
                        {sub}
                      </Link>
                    ))}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      </nav>

      {/* Ticker */}
      <MarketTicker />

      {/* Mobile Menu */}
      {mobileOpen && (
        <div
          style={{ background: 'var(--header-bg)' }}
          className="md:hidden border-t border-gray-700"
        >
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setMobileOpen(false)}
              className="block px-4 py-3 text-gray-300 hover:text-white border-b border-gray-800 text-sm"
            >
              {link.label}
            </Link>
          ))}
        </div>
      )}
    </header>
  );
}
