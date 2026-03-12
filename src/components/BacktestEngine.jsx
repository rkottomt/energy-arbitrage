import { useState, useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { format, subDays } from 'date-fns';
import { REGIONS, formatPrice, formatPnL, formatPercent, formatHour } from '../utils/formatters';
import { useBacktest } from '../hooks/useBacktest';

function StatCard({ label, value, color = 'text-[var(--color-text-primary)]' }) {
  return (
    <div className="bg-[var(--color-bg-card)] rounded-lg border border-[var(--color-border)] p-4">
      <p className="text-xs text-[var(--color-text-secondary)] uppercase tracking-wider mb-1">{label}</p>
      <p className={`font-mono text-xl font-bold ${color}`}>{value}</p>
    </div>
  );
}

export default function BacktestEngine({ historicalData, historicalLoading, fetchHistorical }) {
  const today = format(new Date(), 'yyyy-MM-dd');
  const defaultStart = format(subDays(new Date(), 90), 'yyyy-MM-dd');

  const [regionA, setRegionA] = useState('MISO');
  const [regionB, setRegionB] = useState('CAISO');
  const [startDate, setStartDate] = useState(defaultStart);
  const [endDate, setEndDate] = useState(today);
  const [threshold, setThreshold] = useState(10);
  const [tradeSize, setTradeSize] = useState(100);

  const { results, running, execute } = useBacktest();

  const handleRun = async () => {
    let data = historicalData;
    const daysDiff = Math.ceil((new Date(endDate) - new Date(startDate)) / (1000 * 60 * 60 * 24));

    if (!data || daysDiff > 30) {
      data = await fetchHistorical(daysDiff);
    }

    execute({
      historicalData: data,
      regionA,
      regionB,
      spreadThreshold: threshold,
      tradeSizeMWh: tradeSize,
      startDate,
      endDate,
    });
  };

  const chartData = useMemo(() => {
    if (!results) return [];
    const sampled = [];
    const step = Math.max(1, Math.floor(results.equityCurve.length / 500));
    for (let i = 0; i < results.equityCurve.length; i += step) {
      sampled.push(results.equityCurve[i]);
    }
    if (sampled[sampled.length - 1] !== results.equityCurve[results.equityCurve.length - 1]) {
      sampled.push(results.equityCurve[results.equityCurve.length - 1]);
    }
    return sampled;
  }, [results]);

  return (
    <div>
      <h2 className="text-lg font-semibold mb-4 text-[var(--color-text-primary)]">
        Backtest Engine
        <span className="text-xs font-normal text-[var(--color-text-secondary)] ml-2">Historical spread strategy simulation</span>
      </h2>

      {/* Input Form */}
      <div className="bg-[var(--color-bg-card)] rounded-lg border border-[var(--color-border)] p-4 mb-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs text-[var(--color-text-secondary)] uppercase tracking-wider mb-1.5">
              Buy Region (A)
            </label>
            <select
              value={regionA}
              onChange={(e) => setRegionA(e.target.value)}
              className="w-full bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-lg px-3 py-2 text-sm text-[var(--color-text-primary)] focus:outline-none focus:border-[var(--color-accent)]"
            >
              {REGIONS.map(r => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-[var(--color-text-secondary)] uppercase tracking-wider mb-1.5">
              Sell Region (B)
            </label>
            <select
              value={regionB}
              onChange={(e) => setRegionB(e.target.value)}
              className="w-full bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-lg px-3 py-2 text-sm text-[var(--color-text-primary)] focus:outline-none focus:border-[var(--color-accent)]"
            >
              {REGIONS.map(r => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-[var(--color-text-secondary)] uppercase tracking-wider mb-1.5">
              Spread Threshold ($/MWh)
            </label>
            <input
              type="number"
              value={threshold}
              onChange={(e) => setThreshold(parseFloat(e.target.value) || 0)}
              className="w-full bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-lg px-3 py-2 text-sm text-[var(--color-text-primary)] font-mono focus:outline-none focus:border-[var(--color-accent)]"
              min={0}
              step={1}
            />
          </div>

          <div>
            <label className="block text-xs text-[var(--color-text-secondary)] uppercase tracking-wider mb-1.5">
              Start Date
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-lg px-3 py-2 text-sm text-[var(--color-text-primary)] focus:outline-none focus:border-[var(--color-accent)]"
            />
          </div>

          <div>
            <label className="block text-xs text-[var(--color-text-secondary)] uppercase tracking-wider mb-1.5">
              End Date
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-lg px-3 py-2 text-sm text-[var(--color-text-primary)] focus:outline-none focus:border-[var(--color-accent)]"
            />
          </div>

          <div>
            <label className="block text-xs text-[var(--color-text-secondary)] uppercase tracking-wider mb-1.5">
              Trade Size (MWh)
            </label>
            <input
              type="number"
              value={tradeSize}
              onChange={(e) => setTradeSize(parseFloat(e.target.value) || 0)}
              className="w-full bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-lg px-3 py-2 text-sm text-[var(--color-text-primary)] font-mono focus:outline-none focus:border-[var(--color-accent)]"
              min={1}
              step={10}
            />
          </div>
        </div>

        <div className="mt-4 flex items-center gap-3">
          <button
            onClick={handleRun}
            disabled={running || regionA === regionB}
            className="px-6 py-2.5 bg-[var(--color-accent)] text-[var(--color-bg-primary)] font-semibold rounded-lg text-sm
              hover:brightness-110 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {running ? (
              <span className="flex items-center gap-2">
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Running...
              </span>
            ) : 'Run Backtest'}
          </button>
          {regionA === regionB && (
            <span className="text-xs text-red-400">Select different regions for buy and sell</span>
          )}
        </div>
      </div>

      {/* Results */}
      {results && (
        <div className="space-y-6">
          {/* Summary Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <StatCard
              label="Total P&L"
              value={formatPnL(results.summary.totalPnL)}
              color={results.summary.totalPnL >= 0 ? 'text-green-400' : 'text-red-400'}
            />
            <StatCard label="# Trades" value={results.summary.numTrades} />
            <StatCard label="Win Rate" value={formatPercent(results.summary.winRate)} color="text-[var(--color-accent)]" />
            <StatCard label="Avg Spread" value={`$${results.summary.avgSpread.toFixed(2)}`} />
            <StatCard label="Sharpe Ratio" value={results.summary.sharpeRatio.toFixed(3)} />
          </div>

          {/* Equity Curve */}
          <div className="bg-[var(--color-bg-card)] rounded-lg border border-[var(--color-border)] p-4">
            <h3 className="text-sm font-semibold text-[var(--color-text-primary)] uppercase tracking-wider mb-4">
              Equity Curve — Cumulative P&L
            </h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                  <XAxis
                    dataKey="time"
                    tick={{ fill: 'var(--color-text-secondary)', fontSize: 10 }}
                    tickFormatter={(v) => {
                      const parts = v.split('_');
                      return parts[0]?.substring(5) || v;
                    }}
                    interval="preserveStartEnd"
                  />
                  <YAxis
                    tick={{ fill: 'var(--color-text-secondary)', fontSize: 11 }}
                    tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--color-bg-card)',
                      border: '1px solid var(--color-border)',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                    labelFormatter={(v) => {
                      const [date, hour] = (v || '').split('_');
                      return `${date} ${formatHour(parseInt(hour, 10))}`;
                    }}
                    formatter={(value) => [formatPnL(value), 'P&L']}
                  />
                  <Line
                    type="monotone"
                    dataKey="pnl"
                    stroke="var(--color-accent)"
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Trade Log */}
          <div className="bg-[var(--color-bg-card)] rounded-lg border border-[var(--color-border)] overflow-hidden">
            <div className="px-4 py-3 border-b border-[var(--color-border)] flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[var(--color-text-primary)] uppercase tracking-wider">
                Trade Log
              </h3>
              <span className="text-xs text-[var(--color-text-secondary)]">
                {results.trades.length} trades
              </span>
            </div>

            <div className="overflow-x-auto max-h-96">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-[var(--color-bg-card)]">
                  <tr className="text-[var(--color-text-secondary)] text-xs uppercase tracking-wider">
                    <th className="px-4 py-2 text-left">Date</th>
                    <th className="px-4 py-2 text-left">Hour</th>
                    <th className="px-4 py-2 text-right">Buy ({regionA})</th>
                    <th className="px-4 py-2 text-right">Sell ({regionB})</th>
                    <th className="px-4 py-2 text-right">Spread</th>
                    <th className="px-4 py-2 text-right">P&L</th>
                  </tr>
                </thead>
                <tbody>
                  {results.trades.map((trade, idx) => (
                    <tr
                      key={idx}
                      className="border-t border-[var(--color-border)] hover:bg-[var(--color-bg-card-hover)] transition-colors"
                    >
                      <td className="px-4 py-2 font-mono text-[var(--color-text-secondary)]">{trade.date}</td>
                      <td className="px-4 py-2 text-[var(--color-text-secondary)]">{formatHour(trade.hour)}</td>
                      <td className="px-4 py-2 text-right font-mono text-green-400">{formatPrice(trade.buyPrice)}</td>
                      <td className="px-4 py-2 text-right font-mono text-red-400">{formatPrice(trade.sellPrice)}</td>
                      <td className="px-4 py-2 text-right font-mono text-[var(--color-accent)]">{formatPrice(trade.spread)}</td>
                      <td className={`px-4 py-2 text-right font-mono font-bold ${trade.pnl >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                        {formatPnL(trade.pnl)}
                      </td>
                    </tr>
                  ))}
                  {results.trades.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-[var(--color-text-secondary)]">
                        No trades triggered at the given threshold. Try lowering the spread threshold.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
