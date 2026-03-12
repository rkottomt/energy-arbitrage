export default function ApiKeyModal({ usingMockData, error }) {
  if (!usingMockData) return null;

  return (
    <div className="mb-4 rounded-lg border border-yellow-500/30 bg-yellow-500/10 px-4 py-3 flex items-center gap-3">
      <svg className="w-5 h-5 text-yellow-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
      </svg>
      <div className="flex-1">
        <p className="text-sm text-yellow-200 font-medium">Using mock data</p>
        <p className="text-xs text-yellow-200/70 mt-0.5">
          {error
            ? `API error: ${error}. Displaying simulated data.`
            : 'Set VITE_EIA_API_KEY in your .env file to fetch live EIA data.'}
        </p>
      </div>
    </div>
  );
}
