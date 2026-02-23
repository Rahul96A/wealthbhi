'use client';

const SECTORS = [
  { name: 'IT', change: 1.24, color: '#3b82f6' },
  { name: 'Finance', change: 0.87, color: '#8b5cf6' },
  { name: 'FMCG', change: -0.45, color: '#f59e0b' },
  { name: 'Pharma', change: 2.13, color: '#10b981' },
  { name: 'Auto', change: -1.02, color: '#ef4444' },
  { name: 'Energy', change: 0.56, color: '#f97316' },
  { name: 'Metals', change: -0.78, color: '#6b7280' },
  { name: 'Realty', change: 1.89, color: '#ec4899' },
  { name: 'Media', change: -0.23, color: '#14b8a6' },
  { name: 'Power', change: 0.34, color: '#a855f7' },
  { name: 'Capital Goods', change: 1.45, color: '#0ea5e9' },
  { name: 'Chemicals', change: -0.67, color: '#84cc16' },
];

export default function SectorPerformance() {
  const max = Math.max(...SECTORS.map((s) => Math.abs(s.change)));

  return (
    <div className="card p-4">
      <h2 className="section-title text-sm mb-4">Sector Performance</h2>
      <div className="space-y-2">
        {SECTORS.map((sector) => {
          const isUp = sector.change >= 0;
          const barWidth = (Math.abs(sector.change) / max) * 100;

          return (
            <div key={sector.name} className="flex items-center gap-3">
              <span className="text-xs text-gray-600 w-24 shrink-0 font-medium truncate">
                {sector.name}
              </span>
              <div className="flex-1 h-5 bg-gray-100 rounded-sm overflow-hidden flex items-center">
                <div
                  className={`h-full rounded-sm transition-all flex items-center justify-end pr-1 ${
                    isUp ? 'bg-green-500' : 'bg-red-500'
                  }`}
                  style={{ width: `${barWidth}%`, minWidth: '2%' }}
                />
              </div>
              <span
                className={`text-xs font-bold w-14 text-right shrink-0 ${isUp ? 'gain' : 'loss'}`}
              >
                {isUp ? '+' : ''}{sector.change.toFixed(2)}%
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
