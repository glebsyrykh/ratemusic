import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../utils/api';
import AlbumCard from '../components/AlbumCard';

export default function GenrePage() {
  const { slug } = useParams();
  const [genre, setGenre] = useState(null);
  const [albums, setAlbums] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sort, setSort] = useState('rating');

  useEffect(() => {
    setLoading(true);
    Promise.all([
      api.getGenre(slug),
      api.listAlbums({ genre: slug, sort, per_page: 50 }),
    ]).then(([g, a]) => { setGenre(g); setAlbums(a.data || []); }).catch(console.error).finally(() => setLoading(false));
  }, [slug, sort]);

  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (!genre) return <div className="page"><div className="container"><div className="empty-state"><p>Genre not found</p></div></div></div>;

  return (
    <div className="page"><div className="container">
      <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', marginBottom: 8 }}>{genre.name}</h1>
      {genre.description && <p style={{ color: 'var(--text-dim)', fontSize: '0.9rem', marginBottom: 24, maxWidth: 600 }}>{genre.description}</p>}
      <div className="filters-bar" style={{ marginBottom: 24 }}>
        {[['rating','Top Rated'],['new','Newest'],['popular','Most Rated']].map(([k,l]) =>
          <button key={k} className={`filter-chip ${sort === k ? 'active' : ''}`} onClick={() => setSort(k)}>{l}</button>
        )}
      </div>
      <div className="album-grid">{albums.map(a => <AlbumCard key={a.id} album={a} />)}</div>
      {albums.length === 0 && <div className="empty-state"><p>No albums in this genre yet.</p></div>}
    </div></div>
  );
}
