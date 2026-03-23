import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../utils/api';

export default function LabelsListPage() {
  const [labels, setLabels] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { api.listLabels().then(setLabels).catch(console.error).finally(() => setLoading(false)); }, []);

  return (
    <div className="page"><div className="container">
      <div className="section-header"><h1 className="section-title">Labels</h1></div>
      {loading ? <div className="loading"><div className="spinner"></div></div> : labels.length === 0 ? (
        <div className="empty-state"><p>No labels yet. Labels are created when albums are submitted with a label name.</p></div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 12 }}>
          {labels.map(l => (
            <Link to={`/label/${l.slug}`} key={l.id} className="card" style={{ textDecoration: 'none', color: 'inherit', padding: 16 }}>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '1rem', marginBottom: 4 }}>{l.name}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                {l.country || 'Unknown'}{l.founded_year > 0 && ` · Est. ${l.founded_year}`}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div></div>
  );
}
