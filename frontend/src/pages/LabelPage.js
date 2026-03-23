import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../utils/api';
import { useAuth } from '../components/AuthContext';
import { useI18n } from '../utils/i18n';
import AlbumCard from '../components/AlbumCard';
import EditModal from '../components/EditModal';

const TYPE_ORDER = ['studio', 'live', 'ep', 'mixtape', 'compilation', 'bootleg'];

export default function LabelPage() {
  const { slug } = useParams();
  const { user } = useAuth();
  const { t } = useI18n();
  const [label, setLabel] = useState(null);
  const [albums, setAlbums] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showEdit, setShowEdit] = useState(false);

  useEffect(() => {
    setLoading(true);
    api.getLabel(slug).then(res => { setLabel(res.label); setAlbums(res.albums || []); }).catch(console.error).finally(() => setLoading(false));
  }, [slug]);

  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (!label) return <div className="page"><div className="container"><div className="empty-state"><p>{t('not_found')}</p></div></div></div>;

  const grouped = {};
  albums.forEach(a => { if (!grouped[a.type]) grouped[a.type] = []; grouped[a.type].push(a); });
  const TYPE_LABELS = { studio: t('studio_albums'), live: t('live_albums'), ep: t('eps'), mixtape: t('mixtapes'), compilation: t('compilations'), bootleg: t('bootlegs') };

  return (
    <div className="page"><div className="container">
      <div style={{ marginBottom: 32 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', marginBottom: 4 }}>{label.name}</h1>
          {user && <button className="btn btn-secondary btn-sm" onClick={() => setShowEdit(true)}>{t('edit_entity')}</button>}
        </div>
        <div style={{ fontSize: '0.85rem', color: 'var(--text-dim)', display: 'flex', gap: 16 }}>
          {label.country && <span>{label.country}</span>}
          {label.founded_year > 0 && <span>{t('founded_year')}: {label.founded_year}</span>}
          <span>{albums.length} {t('releases')}</span>
          {label.website && <a href={label.website} target="_blank" rel="noopener noreferrer">{t('website')}</a>}
        </div>
      </div>
      {label.bio && <div className="card" style={{ marginBottom: 32 }}><p style={{ color: 'var(--text-dim)', fontSize: '0.9rem', lineHeight: 1.7 }}>{label.bio}</p></div>}

      {TYPE_ORDER.filter(tp => grouped[tp]).map(type => (
        <div key={type} style={{ marginBottom: 40 }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem', marginBottom: 16 }}>{TYPE_LABELS[type]}</h2>
          <div className="album-grid">{grouped[type].map(a => <AlbumCard key={a.id} album={a} />)}</div>
        </div>
      ))}
      {albums.length === 0 && <div className="empty-state"><p>{t('no_releases')}</p></div>}

      {showEdit && <EditModal entityType="label" entityId={label.id}
        currentData={{ name: label.name, country: label.country, founded_year: label.founded_year, bio: label.bio, website: label.website, image_url: label.image_url }}
        onClose={() => setShowEdit(false)} />}
    </div></div>
  );
}
