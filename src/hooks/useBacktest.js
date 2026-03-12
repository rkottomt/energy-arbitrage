import { useState, useCallback } from 'react';
import { runBacktest } from '../utils/spreadCalc';

export function useBacktest() {
  const [results, setResults] = useState(null);
  const [running, setRunning] = useState(false);

  const execute = useCallback(({ historicalData, regionA, regionB, spreadThreshold, tradeSizeMWh, startDate, endDate }) => {
    setRunning(true);

    let filteredData = historicalData;
    if (startDate) {
      filteredData = filteredData.filter(d => d.date >= startDate);
    }
    if (endDate) {
      filteredData = filteredData.filter(d => d.date <= endDate);
    }

    setTimeout(() => {
      const result = runBacktest({
        historicalData: filteredData,
        regionA,
        regionB,
        spreadThreshold,
        tradeSizeMWh,
      });
      setResults(result);
      setRunning(false);
    }, 100);
  }, []);

  const reset = useCallback(() => {
    setResults(null);
  }, []);

  return { results, running, execute, reset };
}
