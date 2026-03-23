import React, { useState, useRef, useEffect } from 'react';
import { api } from '../utils/api';

export default function LabelSearch({ value, onChange, onSelect, placeholder }) {
  const [query, setQuery] = useState(value || '');
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const timerRef = useRef(null);
  const wrapRef = useRef(null);

  useEffect(() => { setQuery(value || ''); }, [value]);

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
        const data = await api.searchLabels(q);
        setResults(data || []);
        setOpen((data || []).length > 0);
      } catch (e) { setResults([]); }
      setLoading(false);
    }, 250);
  };

  const handleInput = (e) => {
    const v = e.target.value;
    setQuery(v);
    onChange(v);
    search(v);
  };

  const handleSelect = (label) => {
    setQuery(label.name);
    setOpen(false);
    onSelect(label);
  };

  return (
    <div ref={wrapRef} style={{ position: 'relative' }}>
      <input
        className="form-input"
        value={query}
        onChange={handleInput}
        onFocus={() => results.length > 0 && setOpen(true)}
        placeholder={placeholder || 'Search or type a label name...'}
        autoComplete="off"
      />
      {loading && <div style={{ position: 'absolute', right: 12, top: 10, fontSize: '0.8rem', color: 'var(--text-muted)' }}>...</div>}
      {open && results.length > 0 && (
        <div className="autocomplete-dropdown">
          {results.map((l) => (
            <div key={l.id} className="autocomplete-item" onClick={() => handleSelect(l)}>
              <div style={{ fontSize: '0.85rem', fontWeight: 500 }}>{l.name}</div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                {l.country && l.country}{l.founded_year > 0 && ` · Est. ${l.founded_year}`}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
