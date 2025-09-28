import React, { useState } from 'react';

export default function MapPage() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<any[]>([]);

  const search = async () => {
    if (!query) return;
    const res = await fetch(`/api/geocode?q=${encodeURIComponent(query)}`);
    const data = await res.json();
    setResults(data || []);
  };

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-nee-900">Map Lookup</h1>
        <p className="text-nee-700">Search an address and preview on OpenStreetMap</p>
      </div>

      <div className="flex space-x-2 mb-6">
        <input value={query} onChange={(e) => setQuery(e.target.value)} className="flex-1 p-2 rounded border border-nee-200" placeholder="Search address or place" />
        <button onClick={search} className="px-4 py-2 bg-nee-600 text-white rounded">Search</button>
      </div>

      <div className="space-y-4">
        {results.map((r, idx) => (
          <div key={idx} className="p-3 border rounded bg-white">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-medium text-nee-800">{r.display_name}</div>
                <div className="text-sm text-nee-600">Lat: {r.lat}, Lon: {r.lon}</div>
              </div>
              <a className="text-nee-600 underline" target="_blank" rel="noreferrer" href={`https://www.openstreetmap.org/?mlat=${r.lat}&mlon=${r.lon}#map=18/${r.lat}/${r.lon}`}>Open</a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
