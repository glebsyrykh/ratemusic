import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../utils/api';
import { useAuth } from '../components/AuthContext';
import { useToast } from '../components/Toast';
import { useI18n } from '../utils/i18n';
import AlbumCard from '../components/AlbumCard';
import EditModal from '../components/EditModal';

const TYPE_ORDER = ['studio', 'live', 'ep', 'single', 'mixtape', 'compilation', 'bootleg'];

export default function ArtistPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { t } = useI18n();
  const toast = useToast();
  const [artist, setArtist] = useState(null);
  const [albums, setAlbums] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showEdit, setShowEdit] = useState(false);
  const [showAddMember, setShowAddMember] = useState(false);
  const [memberForm, setMemberForm] = useState({ name: '', instruments: '', year_from: '', year_to: '', is_current: true });

  useEffect(() => {
    setLoading(true);
    api.getArtist(id).then(res => { setArtist(res.artist); setAlbums(res.albums || []); }).catch(console.error).finally(() => setLoading(false));
  }, [id]);

  const handleAddMember = async () => {
    if (!memberForm.name) return;
    try {
      await api.addBandMember(id, { ...memberForm, year_from: parseInt(memberForm.year_from) || 0, year_to: parseInt(memberForm.year_to) || 0 });
      toast(t('member_added'));
      setShowAddMember(false);
      setMemberForm({ name: '', instruments: '', year_from: '', year_to: '', is_current: true });
      api.getArtist(id).then(res => { setArtist(res.artist); setAlbums(res.albums || []); });
    } catch (e) { toast(e.message, 'error'); }
  };

  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (!artist) return <div className="page"><div className="container"><div className="empty-state"><p>{t('not_found')}</p></div></div></div>;

  const grouped = {};
  albums.forEach(a => { if (!grouped[a.type]) grouped[a.type] = []; grouped[a.type].push(a); });
  const TYPE_LABELS = { studio: t('studio_albums'), live: t('live_albums'), ep: t('eps'), single: t('singles'), mixtape: t('mixtapes'), compilation: t('compilations'), bootleg: t('bootlegs') };

  const hasLocation = artist.latitude && artist.longitude && artist.latitude !== 0;
  const mapUrl = hasLocation ? `https://www.openstreetmap.org/?mlat=${artist.latitude}&mlon=${artist.longitude}#map=12/${artist.latitude}/${artist.longitude}` : null;
  const members = artist.members || [];
  const currentMembers = members.filter(m => m.is_current);
  const pastMembers = members.filter(m => !m.is_current);

  return (
    <div className="page"><div className="container">
      <div style={{ display: 'flex', gap: 24, alignItems: 'center', marginBottom: 32, flexWrap: 'wrap' }}>
        {artist.image_url ? <img src={artist.image_url} alt="" style={{ width: 120, height: 120, borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--border)' }} /> :
          <div style={{ width: 120, height: 120, borderRadius: '50%', background: 'linear-gradient(135deg, var(--accent) 0%, var(--accent-secondary) 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2.5rem', fontWeight: 700, color: '#000' }}>{artist.name[0]}</div>}
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '2rem' }}>{artist.name}</h1>
            {artist.artist_type && <span className="genre-tag" style={{ fontSize: '0.7rem', padding: '3px 8px' }}>{artist.artist_type === 'band' ? t('band') : t('solo_artist')}</span>}
          </div>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-dim)', display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'center' }}>
            {artist.country && <span>{artist.country}</span>}
            {artist.city && <span>{mapUrl ? <a href={mapUrl} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>
              {artist.city}</a> : artist.city}</span>}
            {artist.formed_year > 0 && <span>{t('formed')} {artist.formed_year}</span>}
            <span>{albums.length} {t('releases')}</span>
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
            {user && <Link to={`/submit?artist=${encodeURIComponent(artist.name)}`} className="btn btn-primary btn-sm">{t('add_release')}</Link>}
            {user && <button className="btn btn-secondary btn-sm" onClick={() => setShowEdit(true)}>{t('edit_entity')}</button>}
          </div>
        </div>
      </div>

      {artist.bio && <div className="card" style={{ marginBottom: 32 }}><p style={{ color: 'var(--text-dim)', fontSize: '0.9rem', lineHeight: 1.7 }}>{artist.bio}</p></div>}

      {/* Band members */}
      {artist.artist_type === 'band' && (
        <div className="card" style={{ marginBottom: 32 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h3 style={{ fontFamily: 'var(--font-display)' }}>{t('members')}</h3>
            {user && <button className="btn btn-secondary btn-sm" onClick={() => setShowAddMember(!showAddMember)}>{t('add_member')}</button>}
          </div>
          {currentMembers.length > 0 && <>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 8 }}>{t('current_members')}</div>
            {currentMembers.map(m => (
              <div key={m.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                <div>
                  <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{m.name}</span>
                  {m.instruments && <span style={{ fontSize: '0.8rem', color: 'var(--text-dim)', marginLeft: 8 }}>— {m.instruments}</span>}
                </div>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>{m.year_from > 0 ? m.year_from : ''}–</span>
              </div>
            ))}
          </>}
          {pastMembers.length > 0 && <>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginTop: 16, marginBottom: 8 }}>{t('past_members')}</div>
            {pastMembers.map(m => (
              <div key={m.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--border)', opacity: 0.7 }}>
                <div>
                  <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{m.name}</span>
                  {m.instruments && <span style={{ fontSize: '0.8rem', color: 'var(--text-dim)', marginLeft: 8 }}>— {m.instruments}</span>}
                </div>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>{m.year_from > 0 ? m.year_from : ''}–{m.year_to > 0 ? m.year_to : ''}</span>
              </div>
            ))}
          </>}
          {members.length === 0 && !showAddMember && <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{t('no_ratings')}</p>}
          {showAddMember && (
            <div style={{ marginTop: 16, padding: 16, background: 'var(--bg-input)', borderRadius: 'var(--radius)' }}>
              <div className="form-row">
                <div className="form-group"><label className="form-label">{t('member_name')} *</label><input className="form-input" value={memberForm.name} onChange={e => setMemberForm(f => ({ ...f, name: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">{t('instruments')}</label><input className="form-input" value={memberForm.instruments} onChange={e => setMemberForm(f => ({ ...f, instruments: e.target.value }))} placeholder="Guitar, Vocals..." /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">{t('year_from')}</label><input className="form-input" type="number" value={memberForm.year_from} onChange={e => setMemberForm(f => ({ ...f, year_from: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">{t('year_to')}</label><input className="form-input" type="number" value={memberForm.year_to} onChange={e => setMemberForm(f => ({ ...f, year_to: e.target.value }))} placeholder={t('current')} /></div>
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem', color: 'var(--text-dim)', marginBottom: 12, cursor: 'pointer' }}>
                <input type="checkbox" checked={memberForm.is_current} onChange={e => setMemberForm(f => ({ ...f, is_current: e.target.checked }))} /> {t('current')}
              </label>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn btn-primary btn-sm" onClick={handleAddMember}>{t('add_member')}</button>
                <button className="btn btn-ghost btn-sm" onClick={() => setShowAddMember(false)}>{t('btn_cancel')}</button>
              </div>
            </div>
          )}
        </div>
      )}

      {hasLocation && (
        <div className="card" style={{ marginBottom: 32, padding: 0, overflow: 'hidden', height: 250 }}>
          <iframe title="Artist location" width="100%" height="250" frameBorder="0" style={{ border: 0 }}
            src={`https://www.openstreetmap.org/export/embed.html?bbox=${artist.longitude-0.05},${artist.latitude-0.03},${artist.longitude+0.05},${artist.latitude+0.03}&layer=mapnik&marker=${artist.latitude},${artist.longitude}`} />
        </div>
      )}

      {TYPE_ORDER.filter(tp => grouped[tp]).map(type => (
        <div key={type} style={{ marginBottom: 40 }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem', marginBottom: 16, color: 'var(--text)' }}>{TYPE_LABELS[type]}</h2>
          <div className="album-grid">{grouped[type].map(a => <AlbumCard key={a.id} album={a} />)}</div>
        </div>
      ))}
      {albums.length === 0 && <div className="empty-state"><p>{t('no_releases')}</p></div>}

      {showEdit && <EditModal entityType="artist" entityId={artist.id}
        currentData={{ name: artist.name, country: artist.country, city: artist.city, formed_year: artist.formed_year, bio: artist.bio, image_url: artist.image_url }}
        onClose={() => setShowEdit(false)} />}
    </div></div>
  );
}
