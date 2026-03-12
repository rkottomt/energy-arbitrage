import { useMemo } from 'react';
import PriceCard, { PriceCardSkeleton } from './PriceCard';
import { REGIONS } from '../utils/formatters';
import { computeCurrentSpreads, getPriceQuartile, classifySpreadSignal, generate30DayAvgSpreads } from '../utils/spreadCalc';
import { formatPrice, formatMWhPrice } from '../utils/formatters';

const signalBadge = {
  Strong: 'bg-green-500/20 text-green-400 border-green-500/30',
  Moderate: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
  Weak: 'bg-gray-500/20 text-gray-400 border-gray-500/30',
};

export default function LiveSpreadMonitor({ currentPrices, historicalData, loading }) {
  const allPrices = useMemo(() => {
    if (!currentPrices) return [];
    return Object.values(currentPrices);
  }, [currentPrices]);

  const spreads = useMemo(() => {
    if (!currentPrices) return [];
    return computeCurrentSpreads(currentPrices);
  }, [currentPrices]);

  const avgSpreads30d = useMemo(() => {
    if (!historicalData) return {};
    return generate30DayAvgSpreads(historicalData);
  }, [historicalData]);

  if (loading) {
    return (
      <div>
        <h2 className="text-lg font-semibold mb-4 text-[var(--color-text-primary)]">
          Regional Spot Prices
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-8">
          {REGIONS.map(r => <PriceCardSkeleton key={r} />)}
        </div>
        <div className="bg-[var(--color-bg-card)] rounded-lg p-4">
          <div className="skeleton h-6 w-48 rounded mb-4" />
          {[...Array(5)].map((_, i) => (
            <div key={i} className="skeleton h-10 w-full rounded mb-2" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div>
      <h2 className="text-lg font-semibold mb-4 text-[var(--color-text-primary)]">
        Regional Spot Prices
        <span className="text-xs font-normal text-[var(--color-text-secondary)] ml-2">$/MWh</span>
      </h2>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-8">
        {REGIONS.map(region => (
          <PriceCard
            key={region}
            region={region}
            price={currentPrices?.[region]}
            quartile={getPriceQuartile(currentPrices?.[region], allPrices)}
          />
        ))}
      </div>

      <div className="bg-[var(--color-bg-card)] rounded-lg border border-[var(--color-border)] overflow-hidden">
        <div className="px-4 py-3 border-b border-[var(--color-border)]">
          <h3 className="text-sm font-semibold text-[var(--color-text-primary)] uppercase tracking-wider">
            Top Arbitrage Pairs
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-[var(--color-text-secondary)] text-xs uppercase tracking-wider">
                <th className="px-4 py-3 text-left">#</th>
                <th className="px-4 py-3 text-left">Route</th>
                <th className="px-4 py-3 text-right">Buy Price</th>
                <th className="px-4 py-3 text-right">Sell Price</th>
                <th className="px-4 py-3 text-right">Spread</th>
                <th className="px-4 py-3 text-center">Signal</th>
              </tr>
            </thead>
            <tbody>
              {spreads.map((pair, idx) => {
                const avgKey = `${pair.regionA}_${pair.regionB}`;
                const avg = avgSpreads30d[avgKey] || avgSpreads30d[`${pair.regionB}_${pair.regionA}`] || 0;
                const signal = classifySpreadSignal(pair.spread, avg);

                return (
                  <tr
                    key={`${pair.regionA}-${pair.regionB}`}
                    className="border-t border-[var(--color-border)] hover:bg-[var(--color-bg-card-hover)] transition-colors"
                  >
                    <td className="px-4 py-3 font-mono text-[var(--color-text-secondary)]">
                      {idx + 1}
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-green-400 font-medium">{pair.regionA}</span>
                      <span className="text-[var(--color-text-secondary)] mx-2">→</span>
                      <span className="text-red-400 font-medium">{pair.regionB}</span>
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-green-400">
                      {formatMWhPrice(pair.buyPrice)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-red-400">
                      {formatMWhPrice(pair.sellPrice)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-[var(--color-accent)] font-bold">
                      {formatMWhPrice(pair.spread)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium border ${signalBadge[signal]}`}>
                        {signal}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
