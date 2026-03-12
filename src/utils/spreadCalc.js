import { REGIONS } from './formatters';

export function computeCurrentSpreads(pricesByRegion) {
  const pairs = [];
  const regions = Object.keys(pricesByRegion).filter(r => pricesByRegion[r] != null);

  for (let i = 0; i < regions.length; i++) {
    for (let j = i + 1; j < regions.length; j++) {
      const a = regions[i];
      const b = regions[j];
      const priceA = pricesByRegion[a];
      const priceB = pricesByRegion[b];
      const spread = Math.abs(priceB - priceA);
      const buyRegion = priceA < priceB ? a : b;
      const sellRegion = priceA < priceB ? b : a;

      pairs.push({
        regionA: buyRegion,
        regionB: sellRegion,
        buyPrice: pricesByRegion[buyRegion],
        sellPrice: pricesByRegion[sellRegion],
        spread,
      });
    }
  }

  return pairs.sort((a, b) => b.spread - a.spread);
}

export function classifySpreadSignal(currentSpread, avgSpread30d) {
  if (avgSpread30d === 0) return 'Weak';
  const ratio = currentSpread / avgSpread30d;
  if (ratio >= 1.5) return 'Strong';
  if (ratio >= 1.0) return 'Moderate';
  return 'Weak';
}

export function getPriceQuartile(price, allPrices) {
  if (!allPrices.length || price == null) return 'mid';
  const sorted = [...allPrices].filter(p => p != null).sort((a, b) => a - b);
  const q1 = sorted[Math.floor(sorted.length * 0.25)];
  const q3 = sorted[Math.floor(sorted.length * 0.75)];
  if (price <= q1) return 'cheap';
  if (price >= q3) return 'expensive';
  return 'mid';
}

export function computeHourlyAverageSpreads(historicalData) {
  const regions = REGIONS;
  const pairHourData = {};

  for (let i = 0; i < regions.length; i++) {
    for (let j = i + 1; j < regions.length; j++) {
      const pairKey = `${regions[i]} vs ${regions[j]}`;
      pairHourData[pairKey] = {};
      for (let h = 0; h < 24; h++) {
        pairHourData[pairKey][h] = { sum: 0, count: 0, bestDate: null, bestSpread: 0 };
      }
    }
  }

  for (const entry of historicalData) {
    const { region, hour, price, date } = entry;
    if (price == null) continue;

    for (const otherEntry of historicalData) {
      if (otherEntry.date !== date || otherEntry.hour !== hour || otherEntry.region === region) continue;
      if (otherEntry.price == null) continue;

      const r1 = region < otherEntry.region ? region : otherEntry.region;
      const r2 = region < otherEntry.region ? otherEntry.region : region;
      const pairKey = `${r1} vs ${r2}`;

      if (!pairHourData[pairKey]) continue;

      const spread = Math.abs(price - otherEntry.price);
      const bucket = pairHourData[pairKey][hour];
      bucket.sum += spread;
      bucket.count += 1;

      if (spread > bucket.bestSpread) {
        bucket.bestSpread = spread;
        bucket.bestDate = date;
      }
    }
  }

  const result = [];
  for (const [pair, hours] of Object.entries(pairHourData)) {
    for (let h = 0; h < 24; h++) {
      const bucket = hours[h];
      result.push({
        pair,
        hour: h,
        avgSpread: bucket.count > 0 ? bucket.sum / bucket.count / 2 : 0,
        bestDate: bucket.bestDate,
        bestSpread: bucket.bestSpread,
      });
    }
  }

  return result;
}

export function computeHourlyAverageSpreadsOptimized(historicalData) {
  const priceMap = {};
  for (const entry of historicalData) {
    const key = `${entry.date}_${entry.hour}`;
    if (!priceMap[key]) priceMap[key] = {};
    priceMap[key][entry.region] = entry.price;
  }

  const regions = REGIONS;
  const pairHourData = {};

  for (let i = 0; i < regions.length; i++) {
    for (let j = i + 1; j < regions.length; j++) {
      const pairKey = `${regions[i]} vs ${regions[j]}`;
      pairHourData[pairKey] = {};
      for (let h = 0; h < 24; h++) {
        pairHourData[pairKey][h] = { sum: 0, count: 0, bestDate: null, bestSpread: 0 };
      }
    }
  }

  for (const [key, regionPrices] of Object.entries(priceMap)) {
    const [date, hourStr] = key.split('_');
    const hour = parseInt(hourStr, 10);

    for (let i = 0; i < regions.length; i++) {
      for (let j = i + 1; j < regions.length; j++) {
        const priceA = regionPrices[regions[i]];
        const priceB = regionPrices[regions[j]];
        if (priceA == null || priceB == null) continue;

        const pairKey = `${regions[i]} vs ${regions[j]}`;
        const spread = Math.abs(priceA - priceB);
        const bucket = pairHourData[pairKey][hour];
        bucket.sum += spread;
        bucket.count += 1;

        if (spread > bucket.bestSpread) {
          bucket.bestSpread = spread;
          bucket.bestDate = date;
        }
      }
    }
  }

  const result = [];
  for (const [pair, hours] of Object.entries(pairHourData)) {
    for (let h = 0; h < 24; h++) {
      const bucket = hours[h];
      result.push({
        pair,
        hour: h,
        avgSpread: bucket.count > 0 ? bucket.sum / bucket.count : 0,
        bestDate: bucket.bestDate,
        bestSpread: bucket.bestSpread,
      });
    }
  }

  return result;
}

export function runBacktest({ historicalData, regionA, regionB, spreadThreshold, tradeSizeMWh }) {
  const priceMap = {};
  for (const entry of historicalData) {
    const key = `${entry.date}_${entry.hour}`;
    if (!priceMap[key]) priceMap[key] = {};
    priceMap[key][entry.region] = entry.price;
  }

  const sortedKeys = Object.keys(priceMap).sort();
  const trades = [];
  let cumulativePnL = 0;
  const equityCurve = [{ time: sortedKeys[0] || '', pnl: 0 }];

  for (const key of sortedKeys) {
    const prices = priceMap[key];
    const buyPrice = prices[regionA];
    const sellPrice = prices[regionB];

    if (buyPrice == null || sellPrice == null) continue;

    const spread = sellPrice - buyPrice;
    const [date, hourStr] = key.split('_');
    const hour = parseInt(hourStr, 10);

    if (spread >= spreadThreshold) {
      const pnl = spread * tradeSizeMWh;
      cumulativePnL += pnl;

      trades.push({
        date,
        hour,
        buyPrice,
        sellPrice,
        spread,
        pnl,
      });
    }

    equityCurve.push({ time: key, pnl: cumulativePnL });
  }

  const returns = trades.map(t => t.pnl);
  const totalPnL = cumulativePnL;
  const numTrades = trades.length;
  const winRate = numTrades > 0 ? trades.filter(t => t.pnl > 0).length / numTrades : 0;
  const avgSpread = numTrades > 0 ? trades.reduce((s, t) => s + t.spread, 0) / numTrades : 0;

  const meanReturn = returns.length > 0 ? returns.reduce((s, r) => s + r, 0) / returns.length : 0;
  const variance = returns.length > 1
    ? returns.reduce((s, r) => s + (r - meanReturn) ** 2, 0) / (returns.length - 1)
    : 0;
  const stdDev = Math.sqrt(variance);
  const sharpeRatio = stdDev > 0 ? meanReturn / stdDev : 0;

  return {
    trades,
    equityCurve,
    summary: {
      totalPnL,
      numTrades,
      winRate,
      avgSpread,
      sharpeRatio,
    },
  };
}

export function generate30DayAvgSpreads(historicalData) {
  const regions = REGIONS;
  const pairAvgs = {};

  const priceMap = {};
  for (const entry of historicalData) {
    const key = `${entry.date}_${entry.hour}`;
    if (!priceMap[key]) priceMap[key] = {};
    priceMap[key][entry.region] = entry.price;
  }

  for (let i = 0; i < regions.length; i++) {
    for (let j = i + 1; j < regions.length; j++) {
      const spreads = [];
      for (const prices of Object.values(priceMap)) {
        const a = prices[regions[i]];
        const b = prices[regions[j]];
        if (a != null && b != null) {
          spreads.push(Math.abs(a - b));
        }
      }
      const avg = spreads.length > 0 ? spreads.reduce((s, v) => s + v, 0) / spreads.length : 0;
      pairAvgs[`${regions[i]}_${regions[j]}`] = avg;
      pairAvgs[`${regions[j]}_${regions[i]}`] = avg;
    }
  }

  return pairAvgs;
}

export function generateMockPrices() {
  const basePrices = {
    NYISO: 45,
    PJM: 38,
    MISO: 32,
    CAISO: 55,
    ERCOT: 28,
    ISONE: 48,
  };

  const result = {};
  for (const [region, base] of Object.entries(basePrices)) {
    const noise = (Math.random() - 0.5) * 20;
    result[region] = Math.max(5, base + noise);
  }
  return result;
}

export function generateMockHistoricalData(days = 30) {
  const data = [];
  const basePrices = {
    NYISO: 45,
    PJM: 38,
    MISO: 32,
    CAISO: 55,
    ERCOT: 28,
    ISONE: 48,
  };

  const now = new Date();
  for (let d = days - 1; d >= 0; d--) {
    const date = new Date(now);
    date.setDate(date.getDate() - d);
    const dateStr = date.toISOString().split('T')[0];

    for (let h = 0; h < 24; h++) {
      for (const [region, base] of Object.entries(basePrices)) {
        const hourFactor = Math.sin((h - 6) * Math.PI / 12) * 15;
        const dayNoise = (Math.random() - 0.5) * 10;
        const spike = Math.random() > 0.95 ? (Math.random() * 40) : 0;
        const price = Math.max(5, base + hourFactor + dayNoise + spike);

        data.push({
          region,
          date: dateStr,
          hour: h,
          price: Math.round(price * 100) / 100,
        });
      }
    }
  }

  return data;
}
