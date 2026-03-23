import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../utils/api';
import { useAuth } from '../components/AuthContext';
import { useToast } from '../components/Toast';
import { useI18n } from '../utils/i18n';
import { SERVICES, StreamingIcon } from '../components/StreamingIcons';
import { LANGUAGES, COUNTRIES } from '../utils/lists';
import CitySearch from '../components/CitySearch';
import LabelSearch from '../components/LabelSearch';
import MusicBrainzSearch from '../components/MusicBrainzSearch';
import MusicBrainzReleaseSearch from '../components/MusicBrainzReleaseSearch';
import MusicBrainzLabelSearch from '../components/MusicBrainzLabelSearch';

export default function SubmitPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const toast = useToast();
  const { t } = useI18n();
  const [tab, setTab] = useState('album');
  const [genres, setGenres] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const [albumForm, setAlbumForm] = useState({ title: '', artist_name: '', type: 'studio', release_date: '', cover_url: '', description: '', label: '', language: '', genre_ids: [], links: {} });
  const [artistForm, setArtistForm] = useState({ name: '', country: '', city: '', formed_year: '', bio: '', image_url: '', artist_type: 'artist', latitude: '', longitude: '' });
  const [labelForm, setLabelForm] = useState({ name: '', country: '', founded_year: '', bio: '', website: '', image_url: '' });
  const [genreForm, setGenreForm] = useState({ name: '', description: '' });

  useEffect(() => {
    if (!user) navigate('/login');
    api.listGenres().then(setGenres).catch(console.error);
    const artistParam = searchParams.get('artist');
    if (artistParam) setAlbumForm(f => ({ ...f, artist_name: artistParam }));
  }, [user, navigate, searchParams]);

  const uA = (k, v) => setAlbumForm(f => ({ ...f, [k]: v }));
  const uR = (k, v) => setArtistForm(f => ({ ...f, [k]: v }));
  const uL = (k, v) => setLabelForm(f => ({ ...f, [k]: v }));
  const toggleGenre = (id) => setAlbumForm(f => ({ ...f, genre_ids: f.genre_ids.includes(id) ? f.genre_ids.filter(g => g !== id) : [...f.genre_ids, id] }));
  const uLink = (s, u) => setAlbumForm(f => ({ ...f, links: { ...f.links, [s]: u } }));

  const submitAlbum = async (e) => {
    e.preventDefault();
    if (!albumForm.title.trim() || !albumForm.artist_name.trim()) { toast(t('album_title') + ' & ' + t('artist_name_label') + ' required', 'error'); return; }
    setSubmitting(true);
    try {
      const links = Object.entries(albumForm.links).filter(([_, u]) => u.trim()).map(([s, u]) => ({ service: s, url: u.trim() }));
      await api.submitAlbum({ ...albumForm, links });
      toast(t('album_submitted')); navigate('/');
    } catch (e) { toast(e.message, 'error'); }
    setSubmitting(false);
  };

  const submitArtist = async (e) => {
    e.preventDefault();
    if (!artistForm.name.trim()) { toast(t('artist_band_name') + ' required', 'error'); return; }
    setSubmitting(true);
    try {
      await api.submitArtist({ ...artistForm, formed_year: parseInt(artistForm.formed_year) || 0, latitude: parseFloat(artistForm.latitude) || 0, longitude: parseFloat(artistForm.longitude) || 0 });
      toast(t('artist_submitted')); navigate('/artists');
    } catch (e) { toast(e.message, 'error'); }
    setSubmitting(false);
  };

  const submitLabelForm = async (e) => {
    e.preventDefault();
    if (!labelForm.name.trim()) { toast(t('label_name') + ' required', 'error'); return; }
    setSubmitting(true);
    try {
      await api.submitLabel({ ...labelForm, founded_year: parseInt(labelForm.founded_year) || 0 });
      toast(t('label_submitted')); navigate('/labels');
    } catch (e) { toast(e.message, 'error'); }
    setSubmitting(false);
  };

  const submitGenreForm = async (e) => {
    e.preventDefault();
    if (!genreForm.name.trim()) { toast(t('genre_name') + ' required', 'error'); return; }
    setSubmitting(true);
    try {
      await api.submitGenre(genreForm);
      toast(t('genre_submitted'));
      setGenreForm({ name: '', description: '' });
    } catch (e) { toast(e.message, 'error'); }
    setSubmitting(false);
  };

  // Auto-search cover art from MusicBrainz Cover Art Archive
  const searchCoverArt = async () => {
    if (!albumForm.title || !albumForm.artist_name) return;
    uA('_coverSearching', true);
    try {
      const res = await fetch(`https://musicbrainz.org/ws/2/release-group/?query=${encodeURIComponent(albumForm.title)}+AND+artist:${encodeURIComponent(albumForm.artist_name)}&fmt=json&limit=1`,
        { headers: { 'Accept': 'application/json', 'User-Agent': 'RateMusic/1.0' } });
      const data = await res.json();
      const rg = data['release-groups']?.[0];
      if (rg) {
        const coverUrl = `https://coverartarchive.org/release-group/${rg.id}/front-250`;
        const check = await fetch(coverUrl, { method: 'HEAD' });
        if (check.ok) { uA('cover_url', coverUrl.replace('-250', '')); toast(t('cover_found')); }
        else { toast(t('cover_not_found'), 'error'); }
      } else { toast(t('cover_not_found'), 'error'); }
    } catch (e) { toast(t('cover_not_found'), 'error'); }
    uA('_coverSearching', false);
  };

  return (
    <div className="page"><div className="container" style={{ maxWidth: 700 }}>
      <h1 className="section-title" style={{ marginBottom: 8 }}>{t('submit_title')}</h1>
      <p style={{ color: 'var(--text-dim)', fontSize: '0.9rem', marginBottom: 24 }}>{t('submit_desc')}</p>
      <div className="tabs" style={{ marginBottom: 24 }}>
        <button className={`tab ${tab === 'album' ? 'active' : ''}`} onClick={() => setTab('album')}>{t('tab_release')}</button>
        <button className={`tab ${tab === 'artist' ? 'active' : ''}`} onClick={() => setTab('artist')}>{t('tab_artist')}</button>
        <button className={`tab ${tab === 'label' ? 'active' : ''}`} onClick={() => setTab('label')}>{t('tab_label')}</button>
        <button className={`tab ${tab === 'genre' ? 'active' : ''}`} onClick={() => setTab('genre')}>{t('submit_genre')}</button>
      </div>

      {tab === 'album' && (
        <form onSubmit={submitAlbum}>
          <MusicBrainzReleaseSearch t={t} onImport={(data) => {
            setAlbumForm(f => ({
              ...f,
              title: data.title || f.title,
              artist_name: data.artist_name || f.artist_name,
              type: data.type || f.type,
              release_date: data.release_date || f.release_date,
              label: data.label || f.label,
            }));
            toast(t('mb_release_imported'));
          }} />
          <div className="form-row">
            <div className="form-group"><label className="form-label">{t('album_title')} *</label><input className="form-input" value={albumForm.title} onChange={e => uA('title', e.target.value)} /></div>
            <div className="form-group"><label className="form-label">{t('artist_name_label')} *</label><input className="form-input" value={albumForm.artist_name} onChange={e => uA('artist_name', e.target.value)} /></div>
          </div>
          <div className="form-row">
            <div className="form-group"><label className="form-label">{t('type_label')}</label>
              <select className="form-select" value={albumForm.type} onChange={e => uA('type', e.target.value)}>
                {['studio','live','ep','single','mixtape','bootleg','compilation'].map(v => <option key={v} value={v}>{t('type_' + v)}</option>)}
              </select>
            </div>
            <div className="form-group"><label className="form-label">{t('release_date')}</label><input className="form-input" type="date" value={albumForm.release_date} onChange={e => uA('release_date', e.target.value)} /></div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">{t('record_label')}</label>
              <LabelSearch
                value={albumForm.label}
                onChange={v => uA('label', v)}
                onSelect={label => uA('label', label.name)}
                placeholder={t('record_label')}
              />
              <div className="form-hint">{t('label_search_hint')}</div>
            </div>
            <div className="form-group"><label className="form-label">{t('language_label')}</label>
              <select className="form-select" value="" onChange={e => {
                const v = e.target.value;
                if (v && !albumForm.language.split(',').filter(Boolean).includes(v)) {
                  uA('language', [...albumForm.language.split(',').filter(Boolean), v].join(','));
                }
                e.target.value = '';
              }}>
                <option value="">{t('select_languages')}</option>
                {LANGUAGES.map(l => <option key={l} value={l}>{l}</option>)}
              </select>
              {albumForm.language && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 6 }}>
                {albumForm.language.split(',').filter(Boolean).map(lang => (
                  <span key={lang} className="genre-tag" style={{ fontSize: '0.7rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 }}
                    onClick={() => uA('language', albumForm.language.split(',').filter(l => l !== lang).join(','))}>
                    {lang} <span style={{ fontWeight: 700, opacity: 0.6 }}>×</span>
                  </span>
                ))}
              </div>}
              <div className="form-hint">{t('multiple_languages')}</div>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">{t('cover_url')}</label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input className="form-input" style={{ flex: 1 }} value={albumForm.cover_url} onChange={e => uA('cover_url', e.target.value)} placeholder="https://..." />
              <button type="button" className="btn btn-secondary btn-sm" onClick={searchCoverArt} disabled={albumForm._coverSearching || !albumForm.title}>
                {albumForm._coverSearching ? t('cover_searching') : t('cover_auto_search')}
              </button>
            </div>
          </div>
          <div className="form-group"><label className="form-label">{t('description')}</label><textarea className="form-textarea" value={albumForm.description} onChange={e => uA('description', e.target.value)} rows={3} /></div>
          <div className="form-group"><label className="form-label">{t('genres')}</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {genres.map(g => <button type="button" key={g.id} className={`filter-chip ${albumForm.genre_ids.includes(g.id) ? 'active' : ''}`} onClick={() => toggleGenre(g.id)} style={{ fontSize: '0.75rem' }}>{g.name}</button>)}
            </div>
          </div>
          <div className="form-group"><label className="form-label">{t('streaming_links')}</label>
            <div style={{ display: 'grid', gap: 8 }}>
              {SERVICES.map(s => (
                <div key={s.key} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <StreamingIcon service={s.key} size={20} /><span style={{ fontSize: '0.8rem', color: 'var(--text-dim)', minWidth: 100 }}>{s.label}</span>
                  <input className="form-input" style={{ flex: 1 }} value={albumForm.links[s.key] || ''} onChange={e => uLink(s.key, e.target.value)} placeholder="https://..." />
                </div>
              ))}
            </div>
          </div>
          <button type="submit" className="btn btn-primary" disabled={submitting} style={{ marginTop: 12 }}>{submitting ? t('submitting') : t('submit_release')}</button>
        </form>
      )}

      {tab === 'artist' && (
        <form onSubmit={submitArtist}>
          <MusicBrainzSearch t={t} onImport={(data) => {
            setArtistForm(f => ({
              ...f,
              name: data.name || f.name,
              country: data.country || f.country,
              city: data.city || f.city,
              formed_year: data.formed_year || f.formed_year,
              bio: data.bio || f.bio,
              latitude: data.latitude || f.latitude,
              longitude: data.longitude || f.longitude,
            }));
            toast(t('mb_imported'));
          }} />
          <div className="form-row">
            <div className="form-group"><label className="form-label">{t('artist_band_name')} *</label><input className="form-input" value={artistForm.name} onChange={e => uR('name', e.target.value)} /></div>
            <div className="form-group"><label className="form-label">{t('artist_type')}</label>
              <select className="form-select" value={artistForm.artist_type} onChange={e => uR('artist_type', e.target.value)}>
                <option value="artist">{t('type_solo')}</option>
                <option value="band">{t('type_band')}</option>
              </select>
            </div>
          </div>
          <div className="form-row">
            <div className="form-group"><label className="form-label">{t('country')}</label>
              <select className="form-select" value={artistForm.country} onChange={e => uR('country', e.target.value)}>
                <option value="">{t('select_country')}</option>
                {COUNTRIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">{t('city')}</label>
              <CitySearch
                value={artistForm.city}
                onChange={v => uR('city', v)}
                onSelect={item => {
                  uR('city', item.city || item.name);
                  uR('latitude', String(item.lat));
                  uR('longitude', String(item.lng));
                  if (!artistForm.country && item.country) {
                    // Try to match country from geocoding result
                    const match = COUNTRIES.find(c => c.toLowerCase() === item.country.toLowerCase());
                    if (match) uR('country', match);
                  }
                }}
                placeholder={t('city_search_placeholder')}
              />
              <div className="form-hint">{t('city_search_hint')}</div>
            </div>
          </div>
          <div className="form-group"><label className="form-label">{t('year_formed')}</label><input className="form-input" type="number" value={artistForm.formed_year} onChange={e => uR('formed_year', e.target.value)} /></div>
          <div className="form-group"><label className="form-label">{t('bio')}</label><textarea className="form-textarea" value={artistForm.bio} onChange={e => uR('bio', e.target.value)} rows={4} /></div>
          <div className="form-group"><label className="form-label">{t('image_url')}</label><input className="form-input" value={artistForm.image_url} onChange={e => uR('image_url', e.target.value)} placeholder="https://..." /></div>
          <div className="form-row">
            <div className="form-group"><label className="form-label">{t('latitude')}</label><input className="form-input" type="number" step="any" value={artistForm.latitude} onChange={e => uR('latitude', e.target.value)} readOnly style={{ opacity: 0.7 }} /><div className="form-hint">{t('auto_filled')}</div></div>
            <div className="form-group"><label className="form-label">{t('longitude')}</label><input className="form-input" type="number" step="any" value={artistForm.longitude} onChange={e => uR('longitude', e.target.value)} readOnly style={{ opacity: 0.7 }} /><div className="form-hint">{t('auto_filled')}</div></div>
          </div>
          <button type="submit" className="btn btn-primary" disabled={submitting} style={{ marginTop: 12 }}>{submitting ? t('submitting') : t('submit_artist_btn')}</button>
        </form>
      )}

      {tab === 'label' && (
        <form onSubmit={submitLabelForm}>
          <MusicBrainzLabelSearch t={t} onImport={(data) => {
            setLabelForm(f => ({
              ...f,
              name: data.name || f.name,
              country: data.country || f.country,
              founded_year: data.founded_year || f.founded_year,
              bio: data.bio || f.bio,
            }));
            toast(t('mb_label_imported'));
          }} />
          <div className="form-group"><label className="form-label">{t('label_name')} *</label><input className="form-input" value={labelForm.name} onChange={e => uL('name', e.target.value)} /></div>
          <div className="form-row">
            <div className="form-group"><label className="form-label">{t('country')}</label>
              <select className="form-select" value={labelForm.country} onChange={e => uL('country', e.target.value)}>
                <option value="">{t('select_country')}</option>
                {COUNTRIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="form-group"><label className="form-label">{t('founded_year')}</label><input className="form-input" type="number" value={labelForm.founded_year} onChange={e => uL('founded_year', e.target.value)} /></div>
          </div>
          <div className="form-group"><label className="form-label">{t('bio')}</label><textarea className="form-textarea" value={labelForm.bio} onChange={e => uL('bio', e.target.value)} rows={4} /></div>
          <div className="form-row">
            <div className="form-group"><label className="form-label">{t('website')}</label><input className="form-input" value={labelForm.website} onChange={e => uL('website', e.target.value)} placeholder="https://..." /></div>
            <div className="form-group"><label className="form-label">{t('image_url')}</label><input className="form-input" value={labelForm.image_url} onChange={e => uL('image_url', e.target.value)} placeholder="https://..." /></div>
          </div>
          <button type="submit" className="btn btn-primary" disabled={submitting} style={{ marginTop: 12 }}>{submitting ? t('submitting') : t('submit_label_btn')}</button>
        </form>
      )}

      {tab === 'genre' && (
        <form onSubmit={submitGenreForm}>
          <div className="form-group"><label className="form-label">{t('genre_name')} *</label><input className="form-input" value={genreForm.name} onChange={e => setGenreForm(f => ({ ...f, name: e.target.value }))} /></div>
          <div className="form-group"><label className="form-label">{t('genre_desc')}</label><textarea className="form-textarea" value={genreForm.description} onChange={e => setGenreForm(f => ({ ...f, description: e.target.value }))} rows={3} /></div>
          <button type="submit" className="btn btn-primary" disabled={submitting} style={{ marginTop: 12 }}>{submitting ? t('submitting') : t('submit_genre')}</button>
        </form>
      )}
    </div></div>
  );
}
