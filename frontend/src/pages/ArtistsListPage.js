import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../utils/api';

export default function ArtistsListPage() {
  const [artists, setArtists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    setLoading(true);
    const params = { page };
    if (search) params.q = search;
    api.listArtists(params).then(res => { setArtists(res.data || []); setTotalPages(res.total_pages || 1); }).catch(console.error).finally(() => setLoading(false));
  }, [page, search]);

  return (
    <div className="page"><div className="container">
      <div className="section-header"><h1 className="section-title">Artists</h1></div>
      <form onSubmit={e => { e.preventDefault(); setSearch(searchInput); setPage(1); }} style={{ display: 'flex', gap: 8, marginBottom: 32, maxWidth: 400 }}>
        <input className="form-input" placeholder="Search artists..." value={searchInput} onChange={e => setSearchInput(e.target.value)} style={{ flex: 1 }} />
        <button type="submit" className="btn btn-secondary">Search</button>
      </form>
      {loading ? <div className="loading"><div className="spinner"></div></div> : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: 12 }}>
          {artists.map(a => (
            <Link to={`/artist/${a.id}`} key={a.id} className="card" style={{ display: 'flex', alignItems: 'center', gap: 14, textDecoration: 'none', color: 'inherit', padding: 16 }}>
              <div style={{ width: 48, height: 48, borderRadius: '50%', background: 'var(--accent-glow)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '1rem', color: 'var(--accent)', flexShrink: 0 }}>
                {a.image_url ? <img src={a.image_url} alt="" style={{ width: 48, height: 48, borderRadius: '50%', objectFit: 'cover' }} /> : a.name[0]}
              </div>
              <div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.95rem' }}>{a.name}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{a.country || 'Unknown'}{a.formed_year > 0 && ` · ${a.formed_year}`}</div>
              </div>
            </Link>
          ))}
        </div>
      )}
      {totalPages > 1 && <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 32 }}>
        <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>← Prev</button>
        <span style={{ padding: '6px 14px', fontFamily: 'var(--font-mono)', fontSize: '0.85rem', color: 'var(--text-dim)' }}>{page} / {totalPages}</span>
        <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next →</button>
      </div>}
    </div></div>
  );
}
