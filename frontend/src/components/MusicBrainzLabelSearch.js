import React, { useState, useRef, useEffect } from 'react';

const MB_API = 'https://musicbrainz.org/ws/2';
const MB_HEADERS = { 'Accept': 'application/json', 'User-Agent': 'RateMusic/1.0 (ratemusic@example.com)' };

const COUNTRY_MAP = {
  'US':'United States','GB':'United Kingdom','JP':'Japan','DE':'Germany','FR':'France',
  'CA':'Canada','AU':'Australia','SE':'Sweden','NO':'Norway','FI':'Finland','DK':'Denmark',
  'IT':'Italy','ES':'Spain','BR':'Brazil','NL':'Netherlands','BE':'Belgium','AT':'Austria',
  'CH':'Switzerland','IE':'Ireland','NZ':'New Zealand','KR':'South Korea','RU':'Russia',
};

export default function MusicBrainzLabelSearch({ onImport, t }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const timerRef = useRef(null);
  const wrapRef = useRef(null);

  useEffect(() => {
    const h = (e) => { if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  const search = (q) => {
    if (q.length < 2) { setResults([]); setOpen(false); return; }
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`${MB_API}/label/?query=${encodeURIComponent(q)}&fmt=json&limit=8`, { headers: MB_HEADERS });
        const data = await res.json();
        setResults((data.labels || []).map(l => ({
          mbid: l.id,
          name: l.name,
          disambiguation: l.disambiguation || '',
          country: COUNTRY_MAP[l.country] || l.country || '',
          type: l.type || '',
          lifeSpan: l['life-span'] || {},
          score: l.score || 0,
        })));
        setOpen(true);
      } catch (e) { console.error(e); }
      setLoading(false);
    }, 400);
  };

  const handleSelect = (label) => {
    setOpen(false);
    const foundedYear = label.lifeSpan?.begin ? parseInt(label.lifeSpan.begin.substring(0, 4)) : 0;
    onImport({
      name: label.name,
      country: label.country,
      founded_year: String(foundedYear || ''),
      bio: label.disambiguation || '',
      mbid: label.mbid,
    });
    setQuery('');
  };

  return (
    <div ref={wrapRef} style={{ position: 'relative', marginBottom: 20 }}>
      <label className="form-label">{t('mb_import_label_title')}</label>
      <div style={{ position: 'relative' }}>
        <input className="form-input" value={query}
          onChange={e => { setQuery(e.target.value); search(e.target.value); }}
          onFocus={() => results.length > 0 && setOpen(true)}
          placeholder={t('mb_search_label_placeholder')}
          autoComplete="off" style={{ paddingLeft: 36 }} />
        <span style={{ position: 'absolute', left: 12, top: 10, opacity: 0.4 }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>
        </span>
      </div>
      <div className="form-hint">{t('mb_label_hint')}</div>
      {open && results.length > 0 && (
        <div className="autocomplete-dropdown" style={{ marginTop: 2 }}>
          {results.map(l => (
            <div key={l.mbid} className="autocomplete-item" onClick={() => handleSelect(l)}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{l.name}</span>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>{l.score}%</span>
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', marginTop: 2 }}>
                {l.type && <span>{l.type}</span>}
                {l.country && <span style={{ marginLeft: 8 }}>{l.country}</span>}
                {l.disambiguation && <span style={{ marginLeft: 8, color: 'var(--text-muted)' }}>({l.disambiguation})</span>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
