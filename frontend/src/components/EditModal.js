import React, { useState, useCallback } from 'react';
import { api } from '../utils/api';
import { useToast } from './Toast';
import { useI18n } from '../utils/i18n';

const EDIT_FIELDS = {
  artist: [
    { key: 'name', label: 'Name' },
    { key: 'country', label: 'Country' },
    { key: 'city', label: 'City' },
    { key: 'formed_year', label: 'Year Formed', type: 'number' },
    { key: 'bio', label: 'Bio', type: 'textarea' },
    { key: 'image_url', label: 'Image URL' },
  ],
  album: [
    { key: 'title', label: 'Title' },
    { key: 'description', label: 'Description', type: 'textarea' },
    { key: 'cover_url', label: 'Cover URL' },
    { key: 'label', label: 'Label' },
    { key: 'language', label: 'Language' },
  ],
  label: [
    { key: 'name', label: 'Name' },
    { key: 'country', label: 'Country' },
    { key: 'founded_year', label: 'Year Founded', type: 'number' },
    { key: 'bio', label: 'Bio', type: 'textarea' },
    { key: 'website', label: 'Website' },
    { key: 'image_url', label: 'Image URL' },
  ],
};

export default function EditModal({ entityType, entityId, currentData, onClose }) {
  const { t } = useI18n();
  const toast = useToast();
  const [edits, setEdits] = useState({});
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [geocoding, setGeocoding] = useState(false);

  const fields = EDIT_FIELDS[entityType] || [];
  const hasChanges = Object.keys(edits).length > 0;

  const handleChange = useCallback((key, value) => {
    const current = String(currentData[key] || '');
    if (value === current) {
      setEdits(prev => { const next = { ...prev }; delete next[key]; return next; });
    } else {
      setEdits(prev => ({ ...prev, [key]: value }));
    }
  }, [currentData]);

  // Auto-geocode when city changes on artist edit
  const handleCityBlur = useCallback(async () => {
    if (entityType !== 'artist') return;
    const city = edits.city;
    if (!city) return;
    setGeocoding(true);
    try {
      const country = edits.country || currentData.country || '';
      const q = city + (country ? ', ' + country : '');
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}&limit=1`, { headers: { 'Accept-Language': 'en' } });
      const data = await res.json();
      if (data.length > 0) {
        setEdits(prev => ({ ...prev, latitude: parseFloat(data[0].lat), longitude: parseFloat(data[0].lon) }));
      }
    } catch (e) { /* best effort */ }
    setGeocoding(false);
  }, [entityType, edits.city, edits.country, currentData.country]);

  const handleSubmit = async () => {
    if (!hasChanges) return;
    setSubmitting(true);
    try {
      await api.submitEdit({ entity_type: entityType, entity_id: entityId, edit_data: edits, reason });
      toast(t('edit_submitted'));
      onClose();
    } catch (e) { toast(e.message, 'error'); }
    setSubmitting(false);
  };

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.6)' }} onClick={onClose} />
      <div className="card" style={{ position: 'relative', zIndex: 201, width: '100%', maxWidth: 560, maxHeight: '85vh', overflow: 'auto', margin: 16 }}>
        <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: 16 }}>{t('edit_entity')}</h3>
        <div style={{ display: 'grid', gap: 12 }}>
          {fields.map(f => {
            const current = String(currentData[f.key] || '');
            const edited = edits[f.key];
            const isChanged = edited !== undefined;
            const isCity = f.key === 'city' && entityType === 'artist';
            return (
              <div key={f.key}>
                <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {f.label}
                  {isChanged && <span style={{ fontSize: '0.65rem', color: 'var(--accent)', fontFamily: 'var(--font-mono)' }}>CHANGED</span>}
                  {isCity && geocoding && <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>geocoding...</span>}
                </label>
                {f.type === 'textarea' ? (
                  <textarea className="form-textarea" rows={3} defaultValue={current}
                    onChange={e => handleChange(f.key, e.target.value)}
                    style={{ borderColor: isChanged ? 'var(--accent)' : undefined }} />
                ) : (
                  <input className="form-input" type={f.type || 'text'} defaultValue={current}
                    onChange={e => handleChange(f.key, f.type === 'number' ? parseInt(e.target.value) || 0 : e.target.value)}
                    onBlur={isCity ? handleCityBlur : undefined}
                    style={{ borderColor: isChanged ? 'var(--accent)' : undefined }} />
                )}
              </div>
            );
          })}
        </div>
        {/* Show auto-filled coords if geocoded */}
        {entityType === 'artist' && (edits.latitude !== undefined || edits.longitude !== undefined) && (
          <div style={{ marginTop: 8, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Coords: {edits.latitude?.toFixed(4)}, {edits.longitude?.toFixed(4)} ({t('auto_filled')})
          </div>
        )}
        <div className="form-group" style={{ marginTop: 16 }}>
          <label className="form-label">{t('edit_reason')}</label>
          <input className="form-input" value={reason} onChange={e => setReason(e.target.value)} placeholder={t('edit_reason_placeholder')} />
        </div>
        <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
          <button className="btn btn-primary" onClick={handleSubmit} disabled={!hasChanges || submitting}>
            {submitting ? t('submitting') : t('edit_entity')}
          </button>
          <button className="btn btn-ghost" onClick={onClose}>{t('btn_cancel')}</button>
        </div>
        {hasChanges && (
          <div style={{ marginTop: 12, padding: 10, background: 'var(--bg-input)', borderRadius: 'var(--radius)', fontSize: '0.8rem' }}>
            <div style={{ color: 'var(--text-muted)', marginBottom: 4 }}>Changes:</div>
            {Object.entries(edits).map(([k, v]) => (
              <div key={k} style={{ color: 'var(--text-dim)' }}>
                <span style={{ color: 'var(--accent)', fontFamily: 'var(--font-mono)' }}>{k}</span>: {String(v).substring(0, 80)}{String(v).length > 80 ? '...' : ''}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
