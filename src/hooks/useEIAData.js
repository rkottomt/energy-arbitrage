import { useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';
import { format, subDays } from 'date-fns';
import { REGIONS, REGION_LABELS } from '../utils/formatters';
import { generateMockPrices, generateMockHistoricalData } from '../utils/spreadCalc';

const API_BASE = 'https://api.eia.gov/v2/electricity/rto/region-data/data/';
const REFRESH_INTERVAL = 5 * 60 * 1000;

const REGION_API_IDS = {
  NYISO: 'NYIS',
  PJM: 'PJM',
  MISO: 'MISO',
  CAISO: 'CISO',
  ERCOT: 'ERCO',
  ISONE: 'ISNE',
};

const cache = {
  currentPrices: null,
  historicalData: null,
  lastFetchCurrent: null,
  lastFetchHistorical: null,
};

function getApiKey() {
  return import.meta.env.VITE_EIA_API_KEY;
}

async function fetchCurrentPrices(apiKey) {
  const now = new Date();
  const start = format(subDays(now, 2), 'yyyy-MM-dd\'T\'HH');
  const respondentIds = Object.values(REGION_API_IDS);

  const params = {
    api_key: apiKey,
    frequency: 'hourly',
    'data[0]': 'value',
    'facets[respondent][]': respondentIds,
    'facets[type][]': ['D'],
    start,
    sort: [{ column: 'period', direction: 'desc' }],
    length: 100,
  };

  const response = await axios.get(API_BASE, { params, timeout: 15000 });
  const rows = response.data?.response?.data || [];

  const reverseMap = {};
  for (const [key, val] of Object.entries(REGION_API_IDS)) {
    reverseMap[val] = key;
  }

  const pricesByRegion = {};
  for (const row of rows) {
    const region = reverseMap[row.respondent];
    if (region && !pricesByRegion[region] && row.value != null) {
      pricesByRegion[region] = parseFloat(row.value);
    }
    if (Object.keys(pricesByRegion).length === REGIONS.length) break;
  }

  return pricesByRegion;
}

async function fetchHistoricalData(apiKey, days = 30) {
  const now = new Date();
  const start = format(subDays(now, days), 'yyyy-MM-dd\'T\'00');
  const end = format(now, 'yyyy-MM-dd\'T\'HH');
  const respondentIds = Object.values(REGION_API_IDS);

  const reverseMap = {};
  for (const [key, val] of Object.entries(REGION_API_IDS)) {
    reverseMap[val] = key;
  }

  let allRows = [];
  let offset = 0;
  const pageSize = 5000;
  let hasMore = true;

  while (hasMore) {
    const params = {
      api_key: apiKey,
      frequency: 'hourly',
      'data[0]': 'value',
      'facets[respondent][]': respondentIds,
      'facets[type][]': ['D'],
      start,
      end,
      sort: [{ column: 'period', direction: 'asc' }],
      length: pageSize,
      offset,
    };

    const response = await axios.get(API_BASE, { params, timeout: 30000 });
    const rows = response.data?.response?.data || [];
    allRows = allRows.concat(rows);

    if (rows.length < pageSize) {
      hasMore = false;
    } else {
      offset += pageSize;
    }

    if (offset > 50000) break;
  }

  return allRows.map(row => {
    const period = row.period || '';
    const datePart = period.substring(0, 10);
    const hourPart = parseInt(period.substring(11, 13) || '0', 10);
    return {
      region: reverseMap[row.respondent] || row.respondent,
      date: datePart,
      hour: hourPart,
      price: row.value != null ? parseFloat(row.value) : null,
    };
  }).filter(d => REGIONS.includes(d.region));
}

export function useEIAData() {
  const [currentPrices, setCurrentPrices] = useState(cache.currentPrices || null);
  const [historicalData, setHistoricalData] = useState(cache.historicalData || null);
  const [loading, setLoading] = useState(!cache.currentPrices);
  const [historicalLoading, setHistoricalLoading] = useState(!cache.historicalData);
  const [error, setError] = useState(null);
  const [usingMockData, setUsingMockData] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(cache.lastFetchCurrent || null);
  const intervalRef = useRef(null);

  const fetchCurrent = useCallback(async () => {
    const apiKey = getApiKey();
    if (!apiKey || apiKey === 'your_key_here') {
      setCurrentPrices(generateMockPrices());
      setUsingMockData(true);
      setLastUpdated(new Date());
      setLoading(false);
      return;
    }

    try {
      setError(null);
      const prices = await fetchCurrentPrices(apiKey);
      if (Object.keys(prices).length === 0) throw new Error('No price data returned');
      cache.currentPrices = prices;
      cache.lastFetchCurrent = new Date();
      setCurrentPrices(prices);
      setUsingMockData(false);
      setLastUpdated(new Date());
    } catch (err) {
      console.warn('EIA API fetch failed, using mock data:', err.message);
      setCurrentPrices(generateMockPrices());
      setUsingMockData(true);
      setLastUpdated(new Date());
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchHistorical = useCallback(async (days = 30) => {
    const apiKey = getApiKey();
    if (!apiKey || apiKey === 'your_key_here') {
      const mock = generateMockHistoricalData(days);
      setHistoricalData(mock);
      setUsingMockData(true);
      setHistoricalLoading(false);
      return mock;
    }

    try {
      setHistoricalLoading(true);
      const data = await fetchHistoricalData(apiKey, days);
      if (data.length === 0) throw new Error('No historical data returned');
      cache.historicalData = data;
      cache.lastFetchHistorical = new Date();
      setHistoricalData(data);
      setUsingMockData(false);
      setHistoricalLoading(false);
      return data;
    } catch (err) {
      console.warn('EIA historical fetch failed, using mock data:', err.message);
      const mock = generateMockHistoricalData(days);
      setHistoricalData(mock);
      setUsingMockData(true);
      setHistoricalLoading(false);
      return mock;
    }
  }, []);

  const retry = useCallback(() => {
    setLoading(true);
    fetchCurrent();
    fetchHistorical();
  }, [fetchCurrent, fetchHistorical]);

  useEffect(() => {
    fetchCurrent();
    fetchHistorical();

    intervalRef.current = setInterval(fetchCurrent, REFRESH_INTERVAL);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [fetchCurrent, fetchHistorical]);

  return {
    currentPrices,
    historicalData,
    loading,
    historicalLoading,
    error,
    usingMockData,
    lastUpdated,
    retry,
    fetchHistorical,
  };
}
