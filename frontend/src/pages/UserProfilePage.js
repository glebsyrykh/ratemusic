import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../utils/api';
import { useAuth } from '../components/AuthContext';
import { useToast } from '../components/Toast';

const SOCIAL_LINKS = [
  { key: 'link_twitter', label: 'Twitter / X', icon: '𝕏' },
  { key: 'link_lastfm', label: 'Last.fm', icon: '♫' },
  { key: 'link_bandcamp', label: 'Bandcamp', icon: '▶' },
  { key: 'link_rym', label: 'RateYourMusic', icon: '★' },
  { key: 'link_discord', label: 'Discord', icon: '💬' },
  { key: 'link_mastodon', label: 'Mastodon', icon: '🐘' },
];

function ArtistMap({ username }) {
  const mapRef = useRef(null);
  const mapInstance = useRef(null);
  const [points, setPoints] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getUserArtistMap(username).then(setPoints).catch(console.error).finally(() => setLoading(false));
  }, [username]);

  useEffect(() => {
    if (loading || points.length === 0 || !mapRef.current) return;
    if (mapInstance.current) return; // already initialized

    // Load Leaflet CSS
    if (!document.getElementById('leaflet-css')) {
      const link = document.createElement('link');
      link.id = 'leaflet-css';
      link.rel = 'stylesheet';
      link.href = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css';
      document.head.appendChild(link);
    }

    // Load Leaflet JS
    const loadLeaflet = () => {
      if (window.L) return Promise.resolve();
      return new Promise((resolve) => {
        if (document.getElementById('leaflet-js')) {
          const check = setInterval(() => { if (window.L) { clearInterval(check); resolve(); } }, 50);
          return;
        }
        const script = document.createElement('script');
        script.id = 'leaflet-js';
        script.src = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js';
        script.onload = resolve;
        document.head.appendChild(script);
      });
    };

    loadLeaflet().then(() => {
      const L = window.L;
      const map = L.map(mapRef.current).setView([30, 0], 2);
      mapInstance.current = map;

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 18,
      }).addTo(map);

      const ratingColor = (score) => {
        if (score >= 4) return '#00e676';
        if (score >= 3) return '#ffb800';
        if (score >= 2) return '#ff9100';
        return '#ff3d5a';
      };

      points.forEach(p => {
        const color = ratingColor(p.avg_score);
        const icon = L.divIcon({
          className: 'custom-marker',
          html: `<div style="width:28px;height:28px;border-radius:50%;background:${color};border:2px solid #fff;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;color:#000;box-shadow:0 2px 8px rgba(0,0,0,0.3)">${p.avg_score.toFixed(1)}</div>`,
          iconSize: [28, 28],
          iconAnchor: [14, 14],
        });

        L.marker([p.lat, p.lng], { icon }).addTo(map)
          .bindPopup(`<div style="font-family:sans-serif"><strong>${p.name}</strong><br/>${p.city ? p.city + ', ' : ''}${p.country}<br/>★ ${p.avg_score.toFixed(1)} (${p.num_ratings} rated)</div>`);
      });

      // Fit bounds
      if (points.length > 1) {
        const bounds = L.latLngBounds(points.map(p => [p.lat, p.lng]));
        map.fitBounds(bounds, { padding: [30, 30] });
      } else if (points.length === 1) {
        map.setView([points[0].lat, points[0].lng], 6);
      }
    });

    return () => {
      if (mapInstance.current) { mapInstance.current.remove(); mapInstance.current = null; }
    };
  }, [loading, points]);

  if (loading) return <div className="loading" style={{ padding: 20 }}><div className="spinner"></div></div>;
  if (points.length === 0) return <div className="empty-state" style={{ padding: 30 }}><p>No artists with map coordinates have been rated yet.</p></div>;

  return <div ref={mapRef} style={{ width: '100%', height: 400, borderRadius: 'var(--radius-lg)', overflow: 'hidden' }} />;
}

export default function UserProfilePage() {
  const { username } = useParams();
  const { user: currentUser, updateUser } = useAuth();
  const toast = useToast();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('ratings');

  const isOwn = currentUser && currentUser.username === username;

  useEffect(() => {
    setLoading(true);
    setActiveTab('ratings');
    api.getUserProfile(username).then(p => {
      setProfile(p);
      if (p.user) setForm({
        display_name: p.user.display_name || '', bio: p.user.bio || '', avatar_url: p.user.avatar_url || '',
        location: p.user.location || '', website: p.user.website || '', favorite_genres: p.user.favorite_genres || '',
        link_twitter: p.user.link_twitter || '', link_lastfm: p.user.link_lastfm || '',
        link_bandcamp: p.user.link_bandcamp || '', link_rym: p.user.link_rym || '',
        link_discord: p.user.link_discord || '', link_mastodon: p.user.link_mastodon || '',
      });
    }).catch(console.error).finally(() => setLoading(false));
  }, [username]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await api.updateProfile(form);
      updateUser(updated);
      setProfile(prev => ({ ...prev, user: updated }));
      setEditing(false);
      toast('Profile updated!');
    } catch (e) { toast(e.message, 'error'); }
    setSaving(false);
  };

  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (!profile) return <div className="page"><div className="container"><div className="empty-state"><p>User not found</p></div></div></div>;

  const { user, ratings = [], avg_rating, total_ratings } = profile;

  return (
    <div className="page"><div className="container" style={{ maxWidth: 800 }}>
      <div className="card" style={{ marginBottom: 32 }}>
        {!editing ? (
          <>
            <div style={{ display: 'flex', alignItems: 'center', gap: 20, marginBottom: 16, flexWrap: 'wrap' }}>
              {user.avatar_url ? <img src={user.avatar_url} alt="" style={{ width: 80, height: 80, borderRadius: '50%', objectFit: 'cover' }} /> :
                <div style={{ width: 80, height: 80, borderRadius: '50%', background: 'linear-gradient(135deg, var(--accent) 0%, var(--accent-secondary) 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.8rem', fontWeight: 700, color: '#000' }}>{user.username[0].toUpperCase()}</div>}
              <div style={{ flex: 1, minWidth: 200 }}>
                <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', marginBottom: 2 }}>
                  {user.display_name || user.username}
                  {user.role !== 'user' && <span className={`role-badge ${user.role}`} style={{ marginLeft: 10, verticalAlign: 'middle' }}>{user.role}</span>}
                </h1>
                {user.display_name && <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>@{user.username}</div>}
                <div style={{ fontSize: '0.85rem', color: 'var(--text-dim)', marginTop: 4 }}>
                  {user.location && <span>{user.location} · </span>}
                  Joined {new Date(user.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long' })}
                </div>
              </div>
              {isOwn && <button className="btn btn-secondary btn-sm" onClick={() => setEditing(true)}>Edit Profile</button>}
            </div>
            {user.bio && <p style={{ fontSize: '0.9rem', color: 'var(--text-dim)', marginBottom: 12, lineHeight: 1.6 }}>{user.bio}</p>}
            <div style={{ display: 'flex', gap: 24, marginBottom: 12 }}>
              <div><span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--rating-gold)' }}>★ {avg_rating ? avg_rating.toFixed(1) : '—'}</span> <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>avg</span></div>
              <div><span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>{total_ratings || 0}</span> <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>ratings</span></div>
            </div>
            {user.favorite_genres && <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 8 }}>Favorites: <span style={{ color: 'var(--text-dim)' }}>{user.favorite_genres}</span></div>}
            {user.website && <div style={{ fontSize: '0.8rem', marginBottom: 8 }}><a href={user.website} target="_blank" rel="noopener noreferrer">{user.website}</a></div>}
            {SOCIAL_LINKS.some(s => user[s.key]) && (
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {SOCIAL_LINKS.filter(s => user[s.key]).map(s => (
                  <a key={s.key} href={user[s.key]} target="_blank" rel="noopener noreferrer"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '4px 10px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', fontSize: '0.75rem', color: 'var(--text-dim)', textDecoration: 'none' }}>
                    <span>{s.icon}</span> {s.label}
                  </a>
                ))}
              </div>
            )}
          </>
        ) : (
          <div>
            <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: 16 }}>Edit Profile</h3>
            <div className="form-row">
              <div className="form-group"><label className="form-label">Display Name</label><input className="form-input" value={form.display_name} onChange={e => setForm(f => ({ ...f, display_name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Location</label><input className="form-input" value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} /></div>
            </div>
            <div className="form-group"><label className="form-label">Bio</label><textarea className="form-textarea" value={form.bio} onChange={e => setForm(f => ({ ...f, bio: e.target.value }))} rows={3} /></div>
            <div className="form-row">
              <div className="form-group"><label className="form-label">Avatar URL</label><input className="form-input" value={form.avatar_url} onChange={e => setForm(f => ({ ...f, avatar_url: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Website</label><input className="form-input" value={form.website} onChange={e => setForm(f => ({ ...f, website: e.target.value }))} /></div>
            </div>
            <div className="form-group"><label className="form-label">Favorite Genres</label><input className="form-input" value={form.favorite_genres} onChange={e => setForm(f => ({ ...f, favorite_genres: e.target.value }))} placeholder="e.g. Post-Punk, Shoegaze, Ambient" /></div>
            <label className="form-label" style={{ marginBottom: 12, display: 'block' }}>Social Links</label>
            <div style={{ display: 'grid', gap: 8, marginBottom: 20 }}>
              {SOCIAL_LINKS.map(s => (
                <div key={s.key} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-dim)', minWidth: 110 }}>{s.icon} {s.label}</span>
                  <input className="form-input" style={{ flex: 1 }} value={form[s.key] || ''} onChange={e => setForm(f => ({ ...f, [s.key]: e.target.value }))} placeholder="https://..." />
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              <button className="btn btn-ghost" onClick={() => setEditing(false)}>Cancel</button>
            </div>
          </div>
        )}
      </div>

      <div className="tabs" style={{ marginBottom: 24 }}>
        <button className={`tab ${activeTab === 'ratings' ? 'active' : ''}`} onClick={() => setActiveTab('ratings')}>Ratings ({total_ratings || 0})</button>
        <button className={`tab ${activeTab === 'map' ? 'active' : ''}`} onClick={() => setActiveTab('map')}>Artist Map</button>
      </div>

      {activeTab === 'ratings' && (
        ratings.length === 0 ? <div className="empty-state"><p>No ratings yet</p></div> :
        ratings.map(r => (
          <div key={r.id} className="rating-item">
            <div className="rating-header">
              <Link to={`/album/${r.album_id}`} style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none', color: 'inherit' }}>
                {r.cover_url && <img src={r.cover_url} alt="" style={{ width: 36, height: 36, borderRadius: 4, objectFit: 'cover' }} />}
                <div>
                  <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{r.album_title || `Album #${r.album_id}`}</span>
                  {r.artist_name && <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginLeft: 8 }}>{r.artist_name}</span>}
                </div>
              </Link>
              <span className="rating-score">★ {r.score.toFixed(1)}</span>
            </div>
            {r.review && <p className="rating-review">{r.review}</p>}
            <div className="rating-date">{new Date(r.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</div>
          </div>
        ))
      )}

      {activeTab === 'map' && (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <ArtistMap username={username} />
        </div>
      )}
    </div></div>
  );
}
