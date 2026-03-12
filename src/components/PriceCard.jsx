import { formatMWhPrice, REGION_FULL_NAMES } from '../utils/formatters';

const quartileColors = {
  cheap: {
    border: 'border-green-500/40',
    bg: 'bg-green-500/10',
    text: 'text-green-400',
    dot: 'bg-green-400',
  },
  mid: {
    border: 'border-yellow-500/40',
    bg: 'bg-yellow-500/10',
    text: 'text-yellow-400',
    dot: 'bg-yellow-400',
  },
  expensive: {
    border: 'border-red-500/40',
    bg: 'bg-red-500/10',
    text: 'text-red-400',
    dot: 'bg-red-400',
  },
};

export default function PriceCard({ region, price, quartile = 'mid' }) {
  const colors = quartileColors[quartile] || quartileColors.mid;

  return (
    <div className={`rounded-lg border ${colors.border} ${colors.bg} p-4 transition-all duration-300 hover:scale-[1.02]`}>
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-sm font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider">
          {region}
        </h3>
        <span className={`w-2 h-2 rounded-full ${colors.dot} animate-pulse`} />
      </div>
      <p className={`font-mono text-2xl font-bold ${colors.text}`}>
        {formatMWhPrice(price)}
      </p>
      <p className="text-xs text-[var(--color-text-secondary)] mt-1">
        {REGION_FULL_NAMES[region] || region}
      </p>
    </div>
  );
}

export function PriceCardSkeleton() {
  return (
    <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-card)] p-4">
      <div className="flex items-center justify-between mb-2">
        <div className="skeleton h-4 w-16 rounded" />
        <div className="skeleton h-2 w-2 rounded-full" />
      </div>
      <div className="skeleton h-8 w-32 rounded mt-2" />
      <div className="skeleton h-3 w-24 rounded mt-2" />
    </div>
  );
}
