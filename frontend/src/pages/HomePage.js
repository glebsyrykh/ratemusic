import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../utils/api';
import AlbumCard from '../components/AlbumCard';
import { useAuth } from '../components/AuthContext';
import { useI18n } from '../utils/i18n';

export default function HomePage() {
  const { user } = useAuth();
  const { t } = useI18n();
  const [albums, setAlbums] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [type, setType] = useState('');
  const [sort, setSort] = useState('');
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');

  const fetchAlbums = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, per_page: 20 };
      if (type) params.type = type;
      if (sort) params.sort = sort;
      if (search) params.q = search;
      const res = await api.listAlbums(params);
      setAlbums(res.data || []); setTotalPages(res.total_pages || 1);
    } catch (e) { console.error(e); }
    setLoading(false);
  }, [page, type, sort, search]);

  useEffect(() => { fetchAlbums(); }, [fetchAlbums]);

  const TYPES = [
    { label: t('filter_all'), value: '' }, { label: t('filter_studio'), value: 'studio' },
    { label: t('filter_live'), value: 'live' }, { label: t('filter_ep'), value: 'ep' },
    { label: t('filter_mixtape'), value: 'mixtape' }, { label: t('filter_bootleg'), value: 'bootleg' },
    { label: t('filter_compilation'), value: 'compilation' },
  ];
  const SORTS = [
    { label: t('filter_recent'), value: '' }, { label: t('filter_top_rated'), value: 'rating' },
    { label: t('filter_new_releases'), value: 'new' }, { label: t('filter_popular'), value: 'popular' },
  ];

  return (
    <div className="page"><div className="container">
      <div className="hero">
        <h1 className="hero-title">{t('hero_title_1')} <span className="accent">{t('hero_title_2')}</span> {t('hero_title_3')}<br />{t('hero_title_4')}</h1>
        <p className="hero-sub">{t('site_tagline')}</p>
        <form onSubmit={e => { e.preventDefault(); setSearch(searchInput); setPage(1); }} style={{ display: 'flex', gap: 8, maxWidth: 500, margin: '0 auto' }}>
          <input className="form-input" placeholder={t('hero_search')} value={searchInput} onChange={e => setSearchInput(e.target.value)} style={{ flex: 1 }} />
          <button type="submit" className="btn btn-primary">{t('btn_search')}</button>
        </form>
      </div>
      <div className="filters-bar">
        {TYPES.map(f => <button key={f.value} className={`filter-chip ${type === f.value ? 'active' : ''}`} onClick={() => { setType(f.value); setPage(1); }}>{f.label}</button>)}
        <span style={{ margin: '0 8px', color: 'var(--border)' }}>|</span>
        {SORTS.map(s => <button key={s.value} className={`filter-chip ${sort === s.value ? 'active' : ''}`} onClick={() => { setSort(s.value); setPage(1); }}>{s.label}</button>)}
      </div>
      {loading ? <div className="loading"><div className="spinner"></div></div> : albums.length === 0 ? (
        <div className="empty-state"><div className="icon">♫</div><p>{t('no_albums')} {user ? <Link to="/submit">{t('submit_one')}</Link> : <Link to="/register">{t('join_to_add')}</Link>}</p></div>
      ) : (<>
        <div className="album-grid">{albums.map(a => <AlbumCard key={a.id} album={a} />)}</div>
        {totalPages > 1 && <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 40 }}>
          <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>{t('prev')}</button>
          <span style={{ padding: '6px 14px', fontFamily: 'var(--font-mono)', fontSize: '0.85rem', color: 'var(--text-dim)' }}>{page} / {totalPages}</span>
          <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>{t('next')}</button>
        </div>}
      </>)}
    </div></div>
  );
}
