import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../utils/api';
import { useAuth } from '../components/AuthContext';
import { useToast } from '../components/Toast';
import { useI18n } from '../utils/i18n';
import { StreamingLinks } from '../components/StreamingIcons';

export default function ModerationPage() {
  const { isModOrAdmin } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const { t } = useI18n();
  const [tab, setTab] = useState('albums');
  const [pendingAlbums, setPendingAlbums] = useState([]);
  const [pendingArtists, setPendingArtists] = useState([]);
  const [pendingLabels, setPendingLabels] = useState([]);
  const [pendingEdits, setPendingEdits] = useState([]);
  const [pendingGenres, setPendingGenres] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(null);

  useEffect(() => { if (!isModOrAdmin) { navigate('/'); return; } fetchAll(); }, [isModOrAdmin, navigate]);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [alb, art, lab, edits, genres] = await Promise.all([
        api.listPending(), api.listPendingArtists(), api.listPendingLabels(), api.listPendingEdits(), api.listPendingGenres()
      ]);
      setPendingAlbums(alb || []); setPendingArtists(art || []);
      setPendingLabels(lab || []); setPendingEdits(edits || []); setPendingGenres(genres || []);
    } catch(e) { console.error(e); }
    setLoading(false);
  };

  const act = async (fn, id, status, setter) => {
    try { await fn(id, { status }); toast(`${status}`); setter(p => p.filter(x => x.id !== id)); }
    catch (e) { toast(e.message, 'error'); }
  };

  const total = pendingAlbums.length + pendingArtists.length + pendingLabels.length + pendingEdits.length + pendingGenres.length;

  return (
    <div className="page"><div className="container" style={{ maxWidth: 850 }}>
      <div className="section-header">
        <h1 className="section-title">{t('mod_title')}</h1>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.85rem', color: 'var(--text-dim)' }}>{total} {t('pending')}</span>
      </div>

      <div className="tabs" style={{ marginBottom: 24 }}>
        <button className={`tab ${tab === 'albums' ? 'active' : ''}`} onClick={() => setTab('albums')}>{t('albums_tab')} ({pendingAlbums.length})</button>
        <button className={`tab ${tab === 'artists' ? 'active' : ''}`} onClick={() => setTab('artists')}>{t('artists_tab')} ({pendingArtists.length})</button>
        <button className={`tab ${tab === 'labels' ? 'active' : ''}`} onClick={() => setTab('labels')}>{t('labels_tab')} ({pendingLabels.length})</button>
        <button className={`tab ${tab === 'edits' ? 'active' : ''}`} onClick={() => setTab('edits')}>{t('edits_tab')} ({pendingEdits.length})</button>
        <button className={`tab ${tab === 'genres' ? 'active' : ''}`} onClick={() => setTab('genres')}>{t('genres_tab')} ({pendingGenres.length})</button>
      </div>

      {loading ? <div className="loading"><div className="spinner"></div></div> :

      /* ── Albums ── */
      tab === 'albums' ? (
        pendingAlbums.length === 0 ? <div className="empty-state"><div className="icon">✓</div><p>{t('no_pending_albums')}</p></div> :
        pendingAlbums.map(a => (
          <div key={a.id} className="card" style={{ marginBottom: 12, padding: 16 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '60px 1fr auto', gap: 16, alignItems: 'center' }}>
              <div>{a.cover_url ? <img src={a.cover_url} alt="" style={{ width: 60, height: 60, borderRadius: 'var(--radius)', objectFit: 'cover' }} /> :
                <div style={{ width: 60, height: 60, borderRadius: 'var(--radius)', background: 'var(--bg-input)', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: 0.2 }}>♫</div>}</div>
              <div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '1rem', cursor: 'pointer' }} onClick={() => setExpanded(expanded === 'a'+a.id ? null : 'a'+a.id)}>{a.title}</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-dim)' }}>{a.artist_name}{a.release_date && <span style={{ marginLeft: 8, fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--text-muted)' }}>{a.release_date.substring(0, 4)}</span>}</div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn btn-success btn-sm" onClick={() => act(api.moderateAlbum, a.id, 'approved', setPendingAlbums)}>{t('btn_approve')}</button>
                <button className="btn btn-danger btn-sm" onClick={() => act(api.moderateAlbum, a.id, 'rejected', setPendingAlbums)}>{t('btn_reject')}</button>
              </div>
            </div>
            {expanded === 'a'+a.id && <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--border)' }}>
              {a.description && <p style={{ fontSize: '0.85rem', color: 'var(--text-dim)', marginBottom: 8 }}>{a.description}</p>}
              {a.label && <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 8 }}>{t('label')}: {a.label}</p>}
              {a.links?.length > 0 && <StreamingLinks links={a.links} />}
            </div>}
          </div>
        ))
      ) :

      /* ── Artists ── */
      tab === 'artists' ? (
        pendingArtists.length === 0 ? <div className="empty-state"><div className="icon">✓</div><p>{t('no_pending_artists')}</p></div> :
        pendingArtists.map(a => (
          <div key={a.id} className="card" style={{ marginBottom: 12, padding: 16 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '48px 1fr auto', gap: 16, alignItems: 'center' }}>
              <div style={{ width: 48, height: 48, borderRadius: '50%', background: 'var(--accent-glow)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, color: 'var(--accent)' }}>
                {a.image_url ? <img src={a.image_url} alt="" style={{ width: 48, height: 48, borderRadius: '50%', objectFit: 'cover' }} /> : a.name[0]}
              </div>
              <div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '1rem' }}>{a.name}</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-dim)' }}>{a.country}{a.city && ` · ${a.city}`}{a.formed_year > 0 && ` · ${a.formed_year}`}</div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn btn-success btn-sm" onClick={() => act(api.moderateArtist, a.id, 'approved', setPendingArtists)}>{t('btn_approve')}</button>
                <button className="btn btn-danger btn-sm" onClick={() => act(api.moderateArtist, a.id, 'rejected', setPendingArtists)}>{t('btn_reject')}</button>
              </div>
            </div>
          </div>
        ))
      ) :

      /* ── Labels ── */
      tab === 'labels' ? (
        pendingLabels.length === 0 ? <div className="empty-state"><div className="icon">✓</div><p>{t('no_pending_labels')}</p></div> :
        pendingLabels.map(l => (
          <div key={l.id} className="card" style={{ marginBottom: 12, padding: 16 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 16, alignItems: 'center' }}>
              <div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '1rem' }}>{l.name}</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-dim)' }}>{l.country}{l.founded_year > 0 && ` · ${t('est')} ${l.founded_year}`}</div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn btn-success btn-sm" onClick={() => act(api.moderateLabel, l.id, 'approved', setPendingLabels)}>{t('btn_approve')}</button>
                <button className="btn btn-danger btn-sm" onClick={() => act(api.moderateLabel, l.id, 'rejected', setPendingLabels)}>{t('btn_reject')}</button>
              </div>
            </div>
          </div>
        ))
      ) :

      /* ── Edits ── */
      tab === 'edits' ? (
        pendingEdits.length === 0 ? <div className="empty-state"><div className="icon">✓</div><p>{t('no_pending_edits')}</p></div> :
        pendingEdits.map(e => {
          let editFields = {};
          try { editFields = typeof e.edit_data === 'string' ? JSON.parse(e.edit_data) : e.edit_data; } catch(err) {}
          return (
            <div key={e.id} className="card" style={{ marginBottom: 12, padding: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 6 }}>
                    <span className="genre-tag" style={{ fontSize: '0.7rem', textTransform: 'uppercase' }}>{e.entity_type}</span>
                    <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>#{e.entity_id}</span>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>by {e.username}</span>
                  </div>
                  {e.reason && <p style={{ fontSize: '0.8rem', color: 'var(--text-dim)', marginBottom: 8 }}>{e.reason}</p>}
                  <div style={{ display: 'grid', gap: 4, fontSize: '0.8rem' }}>
                    {Object.entries(editFields).map(([k, v]) => (
                      <div key={k} style={{ display: 'flex', gap: 8 }}>
                        <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent)', minWidth: 100 }}>{k}</span>
                        <span style={{ color: 'var(--text-dim)' }}>{String(v).substring(0, 120)}{String(v).length > 120 ? '...' : ''}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button className="btn btn-success btn-sm" onClick={() => act(api.moderateEdit, e.id, 'approved', setPendingEdits)}>{t('btn_approve')}</button>
                  <button className="btn btn-danger btn-sm" onClick={() => act(api.moderateEdit, e.id, 'rejected', setPendingEdits)}>{t('btn_reject')}</button>
                </div>
              </div>
            </div>
          );
        })
      ) :

      /* ── Genres ── */
      (
        pendingGenres.length === 0 ? <div className="empty-state"><div className="icon">✓</div><p>{t('no_pending_genres')}</p></div> :
        pendingGenres.map(g => (
          <div key={g.id} className="card" style={{ marginBottom: 12, padding: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
              <div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '1rem', marginBottom: 2 }}>{g.name}</div>
                {g.description && <p style={{ fontSize: '0.8rem', color: 'var(--text-dim)' }}>{g.description}</p>}
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn btn-success btn-sm" onClick={() => act(api.moderateGenre, g.id, 'approved', setPendingGenres)}>{t('btn_approve')}</button>
                <button className="btn btn-danger btn-sm" onClick={() => act(api.moderateGenre, g.id, 'rejected', setPendingGenres)}>{t('btn_reject')}</button>
              </div>
            </div>
          </div>
        ))
      )}
    </div></div>
  );
}
