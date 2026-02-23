import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

export const metadata: Metadata = {
  title: {
    default: 'WealthBhi – Indian Stock Market Live | NSE BSE',
    template: '%s | WealthBhi',
  },
  description:
    'Real-time NSE and BSE stock data, live charts, NIFTY 50, SENSEX, and complete Indian market information. Advanced charting and portfolio tracking.',
  keywords: ['NSE', 'BSE', 'NIFTY', 'SENSEX', 'Indian stocks', 'live stock prices', 'share market'],
  openGraph: {
    title: 'WealthBhi – Indian Stock Market Live',
    description: 'Real-time NSE & BSE stock data and advanced charting',
    type: 'website',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body style={{ background: 'var(--background)', minHeight: '100vh' }}>
        <Header />
        <main className="max-w-7xl mx-auto px-4 py-4">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
