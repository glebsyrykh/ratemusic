import React, { useState, useRef, useEffect } from 'react';

const MB_API = 'https://musicbrainz.org/ws/2';
const MB_HEADERS = { 'Accept': 'application/json', 'User-Agent': 'RateMusic/1.0 (ratemusic@example.com)' };

// Map MusicBrainz country codes to full names
const COUNTRY_MAP = {
  'US': 'United States', 'GB': 'United Kingdom', 'JP': 'Japan', 'DE': 'Germany',
  'FR': 'France', 'CA': 'Canada', 'AU': 'Australia', 'SE': 'Sweden', 'NO': 'Norway',
  'FI': 'Finland', 'DK': 'Denmark', 'IT': 'Italy', 'ES': 'Spain', 'BR': 'Brazil',
  'NL': 'Netherlands', 'BE': 'Belgium', 'AT': 'Austria', 'CH': 'Switzerland',
  'IE': 'Ireland', 'NZ': 'New Zealand', 'KR': 'South Korea', 'MX': 'Mexico',
  'RU': 'Russia', 'PL': 'Poland', 'PT': 'Portugal', 'CZ': 'Czech Republic',
  'IS': 'Iceland', 'AR': 'Argentina', 'CL': 'Chile', 'CO': 'Colombia',
  'ZA': 'South Africa', 'IN': 'India', 'CN': 'China', 'TW': 'Taiwan',
  'IL': 'Israel', 'TR': 'Turkey', 'UA': 'Ukraine', 'GR': 'Greece',
  'HU': 'Hungary', 'RO': 'Romania', 'HR': 'Croatia', 'RS': 'Serbia',
  'BG': 'Bulgaria', 'SK': 'Slovakia', 'SI': 'Slovenia', 'EE': 'Estonia',
  'LV': 'Latvia', 'LT': 'Lithuania', 'JM': 'Jamaica', 'CU': 'Cuba',
  'NG': 'Nigeria', 'KE': 'Kenya', 'EG': 'Egypt', 'MA': 'Morocco',
  'TH': 'Thailand', 'VN': 'Vietnam', 'ID': 'Indonesia', 'PH': 'Philippines',
  'MY': 'Malaysia', 'SG': 'Singapore', 'PK': 'Pakistan', 'BD': 'Bangladesh',
  'PE': 'Peru', 'VE': 'Venezuela', 'EC': 'Ecuador', 'UY': 'Uruguay',
};

export default function MusicBrainzSearch({ onImport, t }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [importing, setImporting] = useState(null);
  const timerRef = useRef(null);
  const wrapRef = useRef(null);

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
        const res = await fetch(`${MB_API}/artist/?query=${encodeURIComponent(q)}&fmt=json&limit=8`, { headers: MB_HEADERS });
        const data = await res.json();
        setResults((data.artists || []).map(a => ({
          mbid: a.id,
          name: a.name,
          disambiguation: a.disambiguation || '',
          type: a.type || '',
          country: a.country || '',
          countryName: COUNTRY_MAP[a.country] || a.country || '',
          beginArea: a['begin-area']?.name || '',
          lifeSpan: a['life-span'] || {},
          score: a.score || 0,
          tags: (a.tags || []).slice(0, 5).map(t => t.name),
        })));
        setOpen(true);
      } catch (e) { console.error('MusicBrainz search failed:', e); }
      setLoading(false);
    }, 400);
  };

  const handleSelect = async (artist) => {
    setOpen(false);
    setImporting(artist.mbid);
    try {
      // Fetch detailed info with tags
      const res = await fetch(`${MB_API}/artist/${artist.mbid}?inc=tags+aliases&fmt=json`, { headers: MB_HEADERS });
      const detail = await res.json();

      const country = COUNTRY_MAP[detail.country] || detail.country || artist.countryName;
      const city = detail['begin-area']?.name || detail.area?.name || artist.beginArea || '';
      const formedYear = detail['life-span']?.begin ? parseInt(detail['life-span'].begin.substring(0, 4)) : 0;
      const bio = detail.disambiguation || '';
      const tags = (detail.tags || []).sort((a, b) => (b.count || 0) - (a.count || 0)).slice(0, 8).map(t => t.name);

      // Try to geocode the city for lat/lng
      let latitude = 0, longitude = 0;
      if (city) {
        try {
          const geoQuery = city + (country ? ', ' + country : '');
          const geoRes = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(geoQuery)}&limit=1`, { headers: { 'Accept-Language': 'en' } });
          const geoData = await geoRes.json();
          if (geoData.length > 0) {
            latitude = parseFloat(geoData[0].lat);
            longitude = parseFloat(geoData[0].lon);
          }
        } catch (e) { /* geocoding is best-effort */ }
      }

      onImport({
        name: detail.name || artist.name,
        country,
        city,
        formed_year: String(formedYear || ''),
        bio: bio ? `${detail.name}${detail.type ? ' (' + detail.type + ')' : ''}. ${bio}` : '',
        latitude: String(latitude || ''),
        longitude: String(longitude || ''),
        tags,
        mbid: artist.mbid,
      });

      setQuery('');
    } catch (e) {
      console.error('MusicBrainz lookup failed:', e);
    }
    setImporting(null);
  };

  return (
    <div ref={wrapRef} style={{ position: 'relative', marginBottom: 20 }}>
      <label className="form-label">{t('mb_import_label')}</label>
      <div style={{ display: 'flex', gap: 8 }}>
        <div style={{ flex: 1, position: 'relative' }}>
          <input
            className="form-input"
            value={query}
            onChange={e => { setQuery(e.target.value); search(e.target.value); }}
            onFocus={() => results.length > 0 && setOpen(true)}
            placeholder={t('mb_search_placeholder')}
            autoComplete="off"
            style={{ paddingLeft: 36 }}
          />
          <span style={{ position: 'absolute', left: 12, top: 10, fontSize: '0.9rem', opacity: 0.4 }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>
          </span>
          {loading && <span style={{ position: 'absolute', right: 12, top: 10, fontSize: '0.8rem', color: 'var(--text-muted)' }}>...</span>}
        </div>
      </div>
      <div className="form-hint">{t('mb_hint')}</div>

      {open && results.length > 0 && (
        <div className="autocomplete-dropdown" style={{ marginTop: 2 }}>
          {results.map(a => (
            <div key={a.mbid} className="autocomplete-item" onClick={() => handleSelect(a)}
              style={{ opacity: importing === a.mbid ? 0.5 : 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{a.name}</span>
                  {a.disambiguation && <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginLeft: 6 }}>({a.disambiguation})</span>}
                </div>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>{a.score}%</span>
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', marginTop: 2, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {a.type && <span>{a.type}</span>}
                {a.countryName && <span>{a.countryName}</span>}
                {a.beginArea && <span>{a.beginArea}</span>}
                {a.lifeSpan?.begin && <span>{a.lifeSpan.begin.substring(0, 4)}–{a.lifeSpan.ended ? (a.lifeSpan.end || '').substring(0, 4) : ''}</span>}
              </div>
              {a.tags.length > 0 && (
                <div style={{ display: 'flex', gap: 4, marginTop: 4, flexWrap: 'wrap' }}>
                  {a.tags.map(tag => <span key={tag} className="genre-tag" style={{ fontSize: '0.6rem' }}>{tag}</span>)}
                </div>
              )}
              {importing === a.mbid && <div style={{ fontSize: '0.75rem', color: 'var(--accent)', marginTop: 4 }}>{t('mb_importing')}...</div>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
