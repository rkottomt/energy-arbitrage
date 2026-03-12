# GridArb — Electricity Spot Price Arbitrage Dashboard

Real-time electricity spot price arbitrage dashboard built with React, Vite, and Tailwind CSS. Monitors day-ahead LMP prices across six major US ISO/RTO regions, identifies arbitrage opportunities, and provides a historical backtest engine.

## Features

- **Live Spread Monitor** — Real-time spot prices for NYISO, PJM, MISO, CAISO, ERCOT, and ISO-NE with color-coded quartile indicators and auto-ranked arbitrage pairs
- **Spread Heatmap** — 30-day average hourly spread visualization across all region pairs with diverging color scale
- **Backtest Engine** — Simulate historical spread trading strategies with configurable parameters, equity curves, trade logs, and summary statistics

## Tech Stack

- React + Vite
- Tailwind CSS v4
- Recharts
- Axios
- date-fns

## Setup

### Prerequisites

- Node.js 18+
- npm 9+

### Installation

```bash
git clone <repo-url>
cd gridarb
npm install
```

### Environment Variables

Create a `.env` file in the project root:

```
VITE_EIA_API_KEY=your_eia_api_key_here
```

Get a free API key from the [EIA Open Data](https://www.eia.gov/opendata/register.php) portal.

> If no API key is configured, the app falls back to realistic mock data so the UI remains fully functional.

### Development

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

### Build

```bash
npm run build
```

The production build outputs to the `dist/` directory.

## Deploy to Vercel

### Option 1: Vercel CLI

```bash
npm i -g vercel
vercel
```

### Option 2: Vercel Dashboard

1. Go to [vercel.com](https://vercel.com) and import your Git repository
2. Vercel auto-detects the Vite framework — no build settings changes needed
3. Add `VITE_EIA_API_KEY` as an environment variable in **Project Settings → Environment Variables**
4. Deploy

> **Important:** `VITE_EIA_API_KEY` must be added as an environment variable in your Vercel project settings for live data to work in production.

## Project Structure

```
src/
  components/
    LiveSpreadMonitor.jsx   # Price cards + arbitrage pairs table
    SpreadHeatmap.jsx       # Hour-of-day × region-pair heatmap
    BacktestEngine.jsx      # Strategy backtester with equity curve
    ApiKeyModal.jsx         # Mock data warning banner
    PriceCard.jsx           # Individual region price card
  hooks/
    useEIAData.js           # EIA API data fetching with caching + fallback
    useBacktest.js          # Backtest execution hook
  utils/
    spreadCalc.js           # Pure functions: spreads, ranking, backtest logic
    formatters.js           # Price/date/region formatting utilities
  App.jsx                   # Main app with tab navigation
  main.jsx                  # Entry point
```

## Data Source

[EIA Open Data API v2](https://api.eia.gov/v2/electricity/rto/region-data/data/) — hourly day-ahead LMP prices for US electricity regions. Data refreshes every 5 minutes.

## License

MIT
