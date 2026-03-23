import React from 'react';
import { Link } from 'react-router-dom';

const TYPE_LABELS = { studio: 'Studio', live: 'Live', ep: 'EP', mixtape: 'Mixtape', bootleg: 'Bootleg', compilation: 'Compilation' };

export default function AlbumCard({ album }) {
  return (
    <Link to={`/album/${album.id}`} className="album-card">
      <div className="album-cover">
        {album.cover_url ? <img src={album.cover_url} alt={album.title} loading="lazy" /> : <span className="placeholder">♫</span>}
        <span className="album-type-badge">{TYPE_LABELS[album.type] || album.type}</span>
      </div>
      <div className="album-info">
        <div className="album-title" title={album.title}>{album.title}</div>
        <div className="album-artist">{album.artist_name}</div>
        <div className="album-meta">
          <div className="album-rating">
            <span className="star">★</span>
            {album.avg_rating > 0 ? album.avg_rating.toFixed(2) : '—'}
            <span className="count">({album.rating_count})</span>
          </div>
          {album.release_date && (
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
              {album.release_date.substring(0, 4)}
            </span>
          )}
        </div>
        {album.genres && album.genres.length > 0 && (
          <div className="album-genres" style={{ marginTop: 8 }}>
            {album.genres.slice(0, 3).map(g => <span key={g.id} className="genre-tag">{g.name}</span>)}
          </div>
        )}
      </div>
    </Link>
  );
}

export { TYPE_LABELS };
