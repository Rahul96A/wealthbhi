import Link from 'next/link';
import { BarChart2 } from 'lucide-react';

const FOOTER_LINKS = {
  Markets: ['NSE Indices', 'BSE Indices', 'Futures & Options', 'Commodities', 'Currency'],
  Stocks: ['NIFTY 50 Stocks', 'Top Gainers', 'Top Losers', 'Most Active', 'New 52W High'],
  Tools: ['Portfolio Tracker', 'Stock Screener', 'IPO Monitor', 'Mutual Funds', 'SIP Calculator'],
  Company: ['About Us', 'Careers', 'Contact', 'Privacy Policy', 'Terms of Use'],
};

export default function Footer() {
  return (
    <footer className="bg-gray-900 text-gray-400 mt-12">
      <div className="max-w-7xl mx-auto px-4 py-10">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-8">
          {/* Brand */}
          <div className="col-span-2 md:col-span-1">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-7 h-7 rounded-lg bg-red-600 flex items-center justify-center">
                <BarChart2 size={15} className="text-white" />
              </div>
              <span className="text-white font-bold">
                Wealth<span className="text-red-500">Bhi</span>
              </span>
            </div>
            <p className="text-xs leading-relaxed">
              India&apos;s comprehensive stock market platform. Real-time NSE &amp; BSE data,
              advanced charting, and portfolio management.
            </p>
            <div className="mt-4 text-xs">
              <p className="text-yellow-500 font-medium mb-1">⚠ Disclaimer</p>
              <p>Investment in securities market is subject to market risk. Read all related documents carefully.</p>
            </div>
          </div>

          {/* Links */}
          {Object.entries(FOOTER_LINKS).map(([category, links]) => (
            <div key={category}>
              <h4 className="text-white font-semibold text-sm mb-3">{category}</h4>
              <ul className="space-y-2">
                {links.map((link) => (
                  <li key={link}>
                    <Link
                      href="#"
                      className="text-xs hover:text-white transition-colors"
                    >
                      {link}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="border-t border-gray-800 mt-8 pt-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-xs">
            © 2025 WealthBhi. All rights reserved. Data provided for educational purposes only.
          </p>
          <div className="flex items-center gap-4 text-xs">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              NSE Live
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              BSE Live
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
