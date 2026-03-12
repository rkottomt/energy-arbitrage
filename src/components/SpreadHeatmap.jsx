import { useMemo, useState } from 'react';
import { REGIONS, formatHour, formatPrice } from '../utils/formatters';
import { computeHourlyAverageSpreadsOptimized } from '../utils/spreadCalc';

function getHeatColor(value, maxVal) {
  if (maxVal === 0) return 'rgb(30, 35, 50)';
  const ratio = Math.min(value / maxVal, 1);

  if (ratio < 0.25) {
    const t = ratio / 0.25;
    const r = Math.round(30 + t * 20);
    const g = Math.round(35 + t * 60);
    const b = Math.round(80 + t * 100);
    return `rgb(${r}, ${g}, ${b})`;
  } else if (ratio < 0.5) {
    const t = (ratio - 0.25) / 0.25;
    const r = Math.round(50 + t * 120);
    const g = Math.round(95 + t * 30);
    const b = Math.round(180 - t * 80);
    return `rgb(${r}, ${g}, ${b})`;
  } else if (ratio < 0.75) {
    const t = (ratio - 0.5) / 0.25;
    const r = Math.round(170 + t * 60);
    const g = Math.round(125 - t * 50);
    const b = Math.round(100 - t * 60);
    return `rgb(${r}, ${g}, ${b})`;
  } else {
    const t = (ratio - 0.75) / 0.25;
    const r = Math.round(230 + t * 25);
    const g = Math.round(75 - t * 40);
    const b = Math.round(40 - t * 10);
    return `rgb(${r}, ${g}, ${b})`;
  }
}

export default function SpreadHeatmap({ historicalData, historicalLoading }) {
  const [tooltip, setTooltip] = useState(null);

  const { heatmapData, pairs, maxSpread } = useMemo(() => {
    if (!historicalData || historicalData.length === 0) {
      return { heatmapData: [], pairs: [], maxSpread: 0 };
    }

    const data = computeHourlyAverageSpreadsOptimized(historicalData);

    const pairSet = new Set(data.map(d => d.pair));
    const pairs = [...pairSet];

    const maxSpread = Math.max(...data.map(d => d.avgSpread), 1);

    const heatmapData = {};
    for (const d of data) {
      if (!heatmapData[d.pair]) heatmapData[d.pair] = {};
      heatmapData[d.pair][d.hour] = d;
    }

    return { heatmapData, pairs, maxSpread };
  }, [historicalData]);

  if (historicalLoading) {
    return (
      <div>
        <h2 className="text-lg font-semibold mb-4 text-[var(--color-text-primary)]">
          Spread Heatmap
          <span className="text-xs font-normal text-[var(--color-text-secondary)] ml-2">30-day average $/MWh by hour</span>
        </h2>
        <div className="bg-[var(--color-bg-card)] rounded-lg border border-[var(--color-border)] p-6">
          <div className="skeleton h-64 w-full rounded" />
        </div>
      </div>
    );
  }

  const hours = Array.from({ length: 24 }, (_, i) => i);

  return (
    <div>
      <h2 className="text-lg font-semibold mb-4 text-[var(--color-text-primary)]">
        Spread Heatmap
        <span className="text-xs font-normal text-[var(--color-text-secondary)] ml-2">30-day average $/MWh by hour</span>
      </h2>

      <div className="bg-[var(--color-bg-card)] rounded-lg border border-[var(--color-border)] p-4 overflow-x-auto relative">
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr>
              <th className="text-left px-2 py-1.5 text-[var(--color-text-secondary)] font-medium sticky left-0 bg-[var(--color-bg-card)] z-10 min-w-[120px]">
                Pair
              </th>
              {hours.map(h => (
                <th key={h} className="px-1 py-1.5 text-[var(--color-text-secondary)] font-medium text-center min-w-[36px]">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pairs.map(pair => (
              <tr key={pair}>
                <td className="px-2 py-1 text-[var(--color-text-secondary)] font-mono whitespace-nowrap sticky left-0 bg-[var(--color-bg-card)] z-10">
                  {pair}
                </td>
                {hours.map(h => {
                  const cell = heatmapData[pair]?.[h];
                  const value = cell?.avgSpread || 0;

                  return (
                    <td
                      key={h}
                      className="px-0 py-0 relative"
                      onMouseEnter={(e) => {
                        const rect = e.currentTarget.getBoundingClientRect();
                        setTooltip({
                          pair,
                          hour: h,
                          value,
                          bestDate: cell?.bestDate,
                          bestSpread: cell?.bestSpread,
                          x: rect.left + rect.width / 2,
                          y: rect.top,
                        });
                      }}
                      onMouseLeave={() => setTooltip(null)}
                    >
                      <div
                        className="w-full h-8 rounded-sm cursor-pointer transition-opacity hover:opacity-80"
                        style={{ backgroundColor: getHeatColor(value, maxSpread) }}
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>

        {/* Color scale legend */}
        <div className="flex items-center gap-2 mt-4 text-xs text-[var(--color-text-secondary)]">
          <span>Low</span>
          <div className="flex h-3 rounded overflow-hidden flex-1 max-w-[200px]">
            {Array.from({ length: 20 }, (_, i) => (
              <div
                key={i}
                className="flex-1"
                style={{ backgroundColor: getHeatColor((i / 19) * maxSpread, maxSpread) }}
              />
            ))}
          </div>
          <span>High ({formatPrice(maxSpread)})</span>
        </div>

        {tooltip && (
          <div
            className="fixed z-50 pointer-events-none bg-[#1a1d27] border border-[var(--color-border)] rounded-lg px-3 py-2 shadow-xl text-xs"
            style={{
              left: tooltip.x,
              top: tooltip.y - 10,
              transform: 'translate(-50%, -100%)',
            }}
          >
            <p className="text-[var(--color-text-primary)] font-medium">{tooltip.pair}</p>
            <p className="text-[var(--color-text-secondary)]">Hour: {formatHour(tooltip.hour)}</p>
            <p className="text-[var(--color-accent)] font-mono">
              Avg Spread: {formatPrice(tooltip.value)}/MWh
            </p>
            {tooltip.bestDate && (
              <p className="text-[var(--color-text-secondary)] mt-1">
                Best: {formatPrice(tooltip.bestSpread)} on {tooltip.bestDate}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
