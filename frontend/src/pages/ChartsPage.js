import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../utils/api';
import { useI18n } from '../utils/i18n';

const DECADES = [2020, 2010, 2000, 1990, 1980, 1970, 1960];

export default function ChartsPage() {
  const { t } = useI18n();
  const [albums, setAlbums] = useState([]);
  const [loading, setLoading] = useState(true);
  const [type, setType] = useState('');
  const [year, setYear] = useState('');
  const [decade, setDecade] = useState('');
  const [language, setLanguage] = useState('');
  const [genre, setGenre] = useState('');
  const [years, setYears] = useState([]);
  const [languages, setLanguages] = useState([]);
  const [genresList, setGenresList] = useState([]);
  const [tab, setTab] = useState('all');

  useEffect(() => {
    api.getChartYears().then(setYears).catch(() => {});
    api.getChartLanguages().then(setLanguages).catch(() => {});
    api.getChartGenres().then(setGenresList).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = { sort: 'rating', per_page: 50 };
    if (type) params.type = type;
    if (tab === 'year' && year) params.year = year;
    if (tab === 'decade' && decade) params.decade = decade;
    if (tab === 'language' && language) params.language = language;
    if (tab === 'genre' && genre) params.genre = genre;
    api.listAlbums(params).then(res => setAlbums(res.data || [])).catch(console.error).finally(() => setLoading(false));
  }, [type, year, decade, language, genre, tab]);

  const TYPE_KEYS = { studio: 'filter_studio', live: 'filter_live', ep: 'filter_ep', mixtape: 'filter_mixtape', bootleg: 'filter_bootleg', compilation: 'filter_compilation' };

  return (
    <div className="page"><div className="container">
      <div className="section-header"><h1 className="section-title">{t('charts_title')}</h1></div>
      <div className="tabs" style={{ marginBottom: 16 }}>
        {[['all',t('tab_all_time')],['year',t('tab_by_year')],['decade',t('tab_by_decade')],['language',t('tab_by_language')],['genre',t('tab_by_genre')]].map(([k,l]) =>
          <button key={k} className={`tab ${tab === k ? 'active' : ''}`} onClick={() => setTab(k)}>{l}</button>)}
      </div>
      <div className="filters-bar">
        {tab === 'year' && <select className="form-select" style={{ width: 120 }} value={year} onChange={e => setYear(e.target.value)}>
          <option value="">{t('all_years')}</option>
          {years.map(y => <option key={y} value={y}>{y}</option>)}
        </select>}
        {tab === 'decade' && DECADES.map(d =>
          <button key={d} className={`filter-chip ${decade === String(d) ? 'active' : ''}`} onClick={() => setDecade(decade === String(d) ? '' : String(d))}>{d}s</button>)}
        {tab === 'language' && <select className="form-select" style={{ width: 180 }} value={language} onChange={e => setLanguage(e.target.value)}>
          <option value="">{t('all_languages')}</option>
          {languages.map(l => <option key={l} value={l}>{l}</option>)}
        </select>}
        {tab === 'genre' && <select className="form-select" style={{ width: 200 }} value={genre} onChange={e => setGenre(e.target.value)}>
          <option value="">{t('all_genres')}</option>
          {genresList.map(g => <option key={g.slug} value={g.slug}>{g.name} ({g.count})</option>)}
        </select>}
        <span style={{ margin: '0 8px', color: 'var(--border)' }}>|</span>
        {[{ label: t('filter_all_types'), value: '' }, ...Object.entries(TYPE_KEYS).map(([v, k]) => ({ label: t(k), value: v }))].map(f =>
          <button key={f.value} className={`filter-chip ${type === f.value ? 'active' : ''}`} onClick={() => setType(f.value)}>{f.label}</button>)}
      </div>
      {loading ? <div className="loading"><div className="spinner"></div></div> : (
        <div>
          {albums.map((a, i) => (
            <Link to={`/album/${a.id}`} key={a.id} className="card" style={{ display: 'grid', gridTemplateColumns: '48px 60px 1fr auto', gap: 16, alignItems: 'center', marginBottom: 8, textDecoration: 'none', color: 'inherit' }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '1.2rem', fontWeight: 700, color: i < 3 ? 'var(--accent)' : 'var(--text-muted)', textAlign: 'center' }}>{i + 1}</span>
              <div style={{ width: 60, height: 60, borderRadius: 'var(--radius)', overflow: 'hidden', background: 'var(--bg-input)' }}>
                {a.cover_url ? <img src={a.cover_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', opacity: 0.2 }}>♫</span>}
              </div>
              <div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '1rem' }}>{a.title}</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-dim)' }}>
                  {a.artist_name}
                  <span style={{ margin: '0 6px', color: 'var(--border)' }}>·</span>
                  <span className="genre-tag" style={{ fontSize: '0.65rem' }}>{t('type_' + a.type) || a.type}</span>
                  {a.release_date && <span style={{ marginLeft: 8, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>{a.release_date.substring(0, 4)}</span>}
                  {a.language && <span style={{ marginLeft: 8, fontSize: '0.75rem', color: 'var(--text-muted)' }}>{a.language}</span>}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.1rem', fontWeight: 700, color: 'var(--rating-gold)' }}>★ {a.avg_rating > 0 ? a.avg_rating.toFixed(2) : '—'}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{a.rating_count} {t('x_ratings')}</div>
              </div>
            </Link>
          ))}
          {albums.length === 0 && <div className="empty-state"><p>{t('no_rated_albums')}</p></div>}
        </div>
      )}
    </div></div>
  );
}
