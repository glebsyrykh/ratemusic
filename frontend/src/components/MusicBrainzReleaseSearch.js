import React, { useState, useRef, useEffect } from 'react';

const MB_API = 'https://musicbrainz.org/ws/2';
const MB_HEADERS = { 'Accept': 'application/json', 'User-Agent': 'RateMusic/1.0 (ratemusic@example.com)' };

const TYPE_MAP = { 'Album': 'studio', 'EP': 'ep', 'Single': 'ep', 'Live': 'live', 'Compilation': 'compilation', 'Mixtape/Street': 'mixtape' };

export default function MusicBrainzReleaseSearch({ onImport, t }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [importing, setImporting] = useState(null);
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
        const res = await fetch(`${MB_API}/release-group/?query=${encodeURIComponent(q)}&fmt=json&limit=8`, { headers: MB_HEADERS });
        const data = await res.json();
        setResults((data['release-groups'] || []).map(rg => ({
          mbid: rg.id,
          title: rg.title,
          type: rg['primary-type'] || '',
          secondaryTypes: rg['secondary-types'] || [],
          artistCredit: (rg['artist-credit'] || []).map(ac => ac.name || ac.artist?.name).join(', '),
          artistMbid: rg['artist-credit']?.[0]?.artist?.id || '',
          firstRelease: rg['first-release-date'] || '',
          score: rg.score || 0,
        })));
        setOpen(true);
      } catch (e) { console.error(e); }
      setLoading(false);
    }, 400);
  };

  const handleSelect = async (rg) => {
    setOpen(false);
    setImporting(rg.mbid);
    try {
      // Get first release for label info
      const relRes = await fetch(`${MB_API}/release?release-group=${rg.mbid}&fmt=json&limit=1`, { headers: MB_HEADERS });
      const relData = await relRes.json();
      const firstRelease = relData.releases?.[0];

      let label = '';
      if (firstRelease?.['label-info']?.[0]?.label?.name) {
        label = firstRelease['label-info'][0].label.name;
      }

      let releaseDate = rg.firstRelease || '';
      if (firstRelease?.date && !releaseDate) releaseDate = firstRelease.date;
      // Normalize date to YYYY-MM-DD
      if (releaseDate.length === 4) releaseDate += '-01-01';
      else if (releaseDate.length === 7) releaseDate += '-01';

      const mappedType = TYPE_MAP[rg.type] || 'studio';
      const secondaries = rg.secondaryTypes.map(s => s.toLowerCase());
      const finalType = secondaries.includes('compilation') ? 'compilation' :
        secondaries.includes('live') ? 'live' :
        secondaries.includes('mixtape/street') ? 'mixtape' : mappedType;

      onImport({
        title: rg.title,
        artist_name: rg.artistCredit,
        type: finalType,
        release_date: releaseDate,
        label: label,
        mbid: rg.mbid,
      });
      setQuery('');
    } catch (e) { console.error(e); }
    setImporting(null);
  };

  return (
    <div ref={wrapRef} style={{ position: 'relative', marginBottom: 20 }}>
      <label className="form-label">{t('mb_import_release')}</label>
      <div style={{ position: 'relative' }}>
        <input className="form-input" value={query}
          onChange={e => { setQuery(e.target.value); search(e.target.value); }}
          onFocus={() => results.length > 0 && setOpen(true)}
          placeholder={t('mb_search_release_placeholder')}
          autoComplete="off" style={{ paddingLeft: 36 }} />
        <span style={{ position: 'absolute', left: 12, top: 10, opacity: 0.4 }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>
        </span>
        {loading && <span style={{ position: 'absolute', right: 12, top: 10, fontSize: '0.8rem', color: 'var(--text-muted)' }}>...</span>}
      </div>
      <div className="form-hint">{t('mb_release_hint')}</div>
      {open && results.length > 0 && (
        <div className="autocomplete-dropdown" style={{ marginTop: 2 }}>
          {results.map(rg => (
            <div key={rg.mbid} className="autocomplete-item" onClick={() => handleSelect(rg)}
              style={{ opacity: importing === rg.mbid ? 0.5 : 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{rg.title}</span>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>{rg.score}%</span>
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', marginTop: 2 }}>
                {rg.artistCredit}
                {rg.type && <span style={{ margin: '0 6px', color: 'var(--border)' }}>·</span>}
                {rg.type && <span className="genre-tag" style={{ fontSize: '0.6rem' }}>{rg.type}</span>}
                {rg.firstRelease && <span style={{ marginLeft: 8 }}>{rg.firstRelease.substring(0, 4)}</span>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
