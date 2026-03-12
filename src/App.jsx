import { useState } from 'react';
import { useEIAData } from './hooks/useEIAData';
import LiveSpreadMonitor from './components/LiveSpreadMonitor';
import SpreadHeatmap from './components/SpreadHeatmap';
import BacktestEngine from './components/BacktestEngine';
import ApiKeyModal from './components/ApiKeyModal';
import { formatTimestamp } from './utils/formatters';

const TABS = [
  { id: 'live', label: 'Live Spreads', icon: '⚡' },
  { id: 'heatmap', label: 'Heatmap', icon: '🗺' },
  { id: 'backtest', label: 'Backtest', icon: '📊' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('live');
  const {
    currentPrices,
    historicalData,
    loading,
    historicalLoading,
    error,
    usingMockData,
    lastUpdated,
    retry,
    fetchHistorical,
  } = useEIAData();

  return (
    <div className="min-h-screen bg-[var(--color-bg-primary)]">
      {/* Header */}
      <header className="border-b border-[var(--color-border)] bg-[var(--color-bg-card)]/50 backdrop-blur-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-14">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-[var(--color-accent)]/20 flex items-center justify-center">
                  <svg className="w-5 h-5 text-[var(--color-accent)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </div>
                <h1 className="text-lg font-bold text-[var(--color-text-primary)]">
                  Grid<span className="text-[var(--color-accent)]">Arb</span>
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-4">
              {lastUpdated && (
                <span className="text-xs text-[var(--color-text-secondary)] hidden sm:block">
                  Updated {formatTimestamp(lastUpdated)}
                </span>
              )}
              {error && !usingMockData && (
                <button
                  onClick={retry}
                  className="text-xs px-3 py-1.5 rounded-lg bg-red-500/20 text-red-400 border border-red-500/30 hover:bg-red-500/30 transition-colors"
                >
                  Retry
                </button>
              )}
              <div className="flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full ${usingMockData ? 'bg-yellow-400' : 'bg-green-400'} animate-pulse`} />
                <span className="text-xs text-[var(--color-text-secondary)]">
                  {usingMockData ? 'Mock' : 'Live'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Tab Navigation */}
      <nav className="border-b border-[var(--color-border)] bg-[var(--color-bg-card)]/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex gap-1">
            {TABS.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-3 text-sm font-medium transition-all relative
                  ${activeTab === tab.id
                    ? 'text-[var(--color-accent)]'
                    : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                  }`}
              >
                <span className="mr-1.5">{tab.icon}</span>
                {tab.label}
                {activeTab === tab.id && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[var(--color-accent)] rounded-full" />
                )}
              </button>
            ))}
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        <ApiKeyModal usingMockData={usingMockData} error={error} />

        {activeTab === 'live' && (
          <LiveSpreadMonitor
            currentPrices={currentPrices}
            historicalData={historicalData}
            loading={loading}
          />
        )}

        {activeTab === 'heatmap' && (
          <SpreadHeatmap
            historicalData={historicalData}
            historicalLoading={historicalLoading}
          />
        )}

        {activeTab === 'backtest' && (
          <BacktestEngine
            historicalData={historicalData}
            historicalLoading={historicalLoading}
            fetchHistorical={fetchHistorical}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-[var(--color-border)] py-4 mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 text-center">
          <p className="text-xs text-[var(--color-text-secondary)]">
            GridArb — Electricity spot price arbitrage dashboard. Data from{' '}
            <a href="https://www.eia.gov/opendata/" target="_blank" rel="noopener noreferrer" className="text-[var(--color-accent)] hover:underline">
              EIA Open Data API
            </a>
            . For research purposes only.
          </p>
        </div>
      </footer>
    </div>
  );
}
