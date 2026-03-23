import React, { useState, useRef, useEffect } from 'react';

export default function CitySearch({ value, onChange, onSelect, placeholder }) {
  const [query, setQuery] = useState(value || '');
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const timerRef = useRef(null);
  const wrapRef = useRef(null);

  useEffect(() => { setQuery(value || ''); }, [value]);

  // Close on outside click
  useEffect(() => {
    const handler = (e) => { if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const search = (q) => {
    if (q.length < 2) { setResults([]); setOpen(false); return; }
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}&addressdetails=1&limit=8&featuretype=city`,
          { headers: { 'Accept-Language': 'en' } }
        );
        const data = await res.json();
        const cities = data.map(r => ({
          name: r.display_name.split(',').slice(0, 2).join(',').trim(),
          fullName: r.display_name,
          lat: parseFloat(r.lat),
          lng: parseFloat(r.lon),
          country: r.address?.country || '',
          city: r.address?.city || r.address?.town || r.address?.village || r.name || '',
        }));
        setResults(cities);
        setOpen(cities.length > 0);
      } catch (e) {
        setResults([]);
      }
      setLoading(false);
    }, 350);
  };

  const handleInput = (e) => {
    const v = e.target.value;
    setQuery(v);
    onChange(v);
    search(v);
  };

  const handleSelect = (item) => {
    setQuery(item.city || item.name);
    setOpen(false);
    onSelect(item);
  };

  return (
    <div ref={wrapRef} style={{ position: 'relative' }}>
      <input
        className="form-input"
        value={query}
        onChange={handleInput}
        onFocus={() => results.length > 0 && setOpen(true)}
        placeholder={placeholder || 'Type a city name...'}
        autoComplete="off"
      />
      {loading && <div style={{ position: 'absolute', right: 12, top: 10, fontSize: '0.8rem', color: 'var(--text-muted)' }}>...</div>}
      {open && results.length > 0 && (
        <div className="autocomplete-dropdown">
          {results.map((r, i) => (
            <div key={i} className="autocomplete-item" onClick={() => handleSelect(r)}>
              <div style={{ fontSize: '0.85rem', fontWeight: 500 }}>{r.city || r.name}</div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{r.fullName}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
