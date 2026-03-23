import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../utils/api';
import { useAuth } from '../components/AuthContext';
import { useToast } from '../components/Toast';
import { useI18n } from '../utils/i18n';
import StarRating from '../components/StarRating';
import { StreamingLinks } from '../components/StreamingIcons';
import EditModal from '../components/EditModal';

export default function AlbumDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const { t } = useI18n();
  const [album, setAlbum] = useState(null);
  const [ratings, setRatings] = useState([]);
  const [myRating, setMyRating] = useState(null);
  const [loading, setLoading] = useState(true);
  const [ratingScore, setRatingScore] = useState(0);
  const [ratingReview, setRatingReview] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showEdit, setShowEdit] = useState(false);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [albumRes, ratingsRes] = await Promise.all([api.getAlbum(id), api.getAlbumRatings(id, 1)]);
      setAlbum(albumRes); setRatings(ratingsRes.data || []);
      if (user) { try { const r = await api.getMyRating(id); if (r) { setMyRating(r); setRatingScore(r.score); setRatingReview(r.review || ''); } } catch(e){} }
    } catch (e) { console.error(e); }
    setLoading(false);
  }, [id, user]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const handleRate = async (e) => {
    e.preventDefault(); if (!ratingScore) return; setSubmitting(true);
    try { await api.rateAlbum(id, { score: ratingScore, review: ratingReview }); toast('Rating saved!'); fetchAll(); }
    catch (e) { toast(e.message, 'error'); }
    setSubmitting(false);
  };

  const handleDelete = async () => {
    try { await api.deleteRating(id); setMyRating(null); setRatingScore(0); setRatingReview(''); toast('Rating removed'); fetchAll(); }
    catch (e) { toast(e.message, 'error'); }
  };

  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (!album) return <div className="page"><div className="container"><div className="empty-state"><p>Album not found</p></div></div></div>;

  return (
    <div className="page"><div className="container">
      <div className="album-detail-header">
        <div className="album-detail-cover">
          {album.cover_url ? <img src={album.cover_url} alt={album.title} /> :
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', fontSize: '5rem', opacity: 0.1 }}>♫</div>}
        </div>
        <div className="album-detail-info">
          <div className="album-detail-type">{t('type_' + album.type)}</div>
          <h1 className="album-detail-title">{album.title}</h1>
          <div className="album-detail-artist">
            <Link to={`/artist/${album.artist_id}`} style={{ color: 'inherit' }}>{album.artist_name}</Link>
          </div>
          <div className="album-detail-stats">
            <div className="stat"><div className="stat-value">{album.avg_rating > 0 ? album.avg_rating.toFixed(2) : '—'}</div><div className="stat-label">Average Rating</div></div>
            <div className="stat"><div className="stat-value" style={{ color: 'var(--text)' }}>{album.rating_count}</div><div className="stat-label">Ratings</div></div>
            {album.release_date && <div className="stat"><div className="stat-value" style={{ color: 'var(--text)', fontSize: '1.3rem' }}>{album.release_date}</div><div className="stat-label">Released</div></div>}
          </div>
          {album.genres?.length > 0 && <div className="album-genres" style={{ marginBottom: 12 }}>
            {album.genres.map(g => <Link key={g.id} to={`/genre/${g.slug}`} className="genre-tag" style={{ fontSize: '0.75rem', padding: '3px 10px', textDecoration: 'none' }}>{g.name}</Link>)}
          </div>}
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 16 }}>
            {album.label && <span>{t('label')}: <Link to={album.label_id ? `/label/${album.label.toLowerCase().replace(/\s+/g, '-')}` : '#'} style={{ color: 'var(--text-dim)' }}>{album.label}</Link></span>}
            {album.language && <span>{t('language')}: <span style={{ color: 'var(--text-dim)' }}>{album.language}</span></span>}
          </div>
          {album.links?.length > 0 && <StreamingLinks links={album.links} />}
          {user && <button className="btn btn-secondary btn-sm" style={{ marginTop: 12 }} onClick={() => setShowEdit(true)}>{t('edit_entity')}</button>}
        </div>
      </div>

      {album.description && <div className="card" style={{ marginBottom: 32 }}>
        <p style={{ color: 'var(--text-dim)', fontSize: '0.9rem', lineHeight: 1.7 }}>{album.description}</p>
      </div>}

      {user && <div className="card" style={{ marginBottom: 32 }}>
        <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: 16 }}>{myRating ? 'Update Your Rating' : 'Rate This Album'}</h3>
        <form onSubmit={handleRate}>
          <div style={{ marginBottom: 16 }}><StarRating value={ratingScore} onChange={setRatingScore} size="2rem" /></div>
          <div className="form-group"><textarea className="form-textarea" placeholder="Write a review (optional)..." value={ratingReview} onChange={e => setRatingReview(e.target.value)} rows={3} /></div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="submit" className="btn btn-primary" disabled={!ratingScore || submitting}>{submitting ? 'Saving...' : myRating ? 'Update Rating' : 'Submit Rating'}</button>
            {myRating && <button type="button" className="btn btn-ghost" onClick={handleDelete}>Remove Rating</button>}
          </div>
        </form>
      </div>}

      <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: 16 }}>{t('reviews')} ({ratings.length})</h3>
      {ratings.length === 0 ? <div className="empty-state"><p>{t('no_reviews')}</p></div> :
        ratings.map(r => (
          <div key={r.id} className="rating-item">
            <div className="rating-header">
              <Link to={`/user/${r.username}`} className="rating-user">{r.username}</Link>
              <span className="rating-score">★ {r.score.toFixed(1)}</span>
            </div>
            {r.review && <p className="rating-review">{r.review}</p>}
            <div className="rating-date">{new Date(r.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</div>
          </div>
        ))
      }

      {showEdit && <EditModal entityType="album" entityId={album.id}
        currentData={{ title: album.title, description: album.description, cover_url: album.cover_url, label: album.label, language: album.language }}
        onClose={() => setShowEdit(false)} />}
    </div></div>
  );
}
