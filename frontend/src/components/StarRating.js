import React, { useState } from 'react';

export default function StarRating({ value, onChange, readonly = false, size = '1.5rem' }) {
  const [hover, setHover] = useState(0);
  if (readonly) {
    const full = Math.floor(value);
    const hasHalf = value % 1 >= 0.25 && value % 1 < 0.75;
    const rounded = value % 1 >= 0.75 ? full + 1 : full;
    return (
      <span style={{ fontSize: size }}>
        {[1,2,3,4,5].map(i => (
          <span key={i} style={{ color: i <= rounded || (hasHalf && i === full + 1) ? 'var(--rating-gold)' : 'var(--border)' }}>
            {hasHalf && i === full + 1 ? '◐' : '★'}
          </span>
        ))}
      </span>
    );
  }
  const display = hover || value;
  return (
    <div className="star-input" onMouseLeave={() => setHover(0)}>
      {[1,2,3,4,5].map(star => (
        <div key={star} style={{ position: 'relative', display: 'inline-block', fontSize: size }}>
          <span style={{ position: 'absolute', left: 0, top: 0, width: '50%', height: '100%', overflow: 'hidden', cursor: 'pointer', zIndex: 2 }}
            onMouseEnter={() => setHover(star - 0.5)} onClick={() => onChange(star - 0.5)}>
            <span style={{ color: display >= star - 0.5 ? 'var(--rating-gold)' : 'var(--border)' }}>★</span>
          </span>
          <span style={{ position: 'absolute', right: 0, top: 0, width: '50%', height: '100%', cursor: 'pointer', zIndex: 2 }}
            onMouseEnter={() => setHover(star)} onClick={() => onChange(star)} />
          <span style={{ color: display >= star ? 'var(--rating-gold)' : display >= star - 0.5 ? 'var(--rating-gold)' : 'var(--border)', transition: 'color 0.15s' }}>
            {display >= star ? '★' : display >= star - 0.5 ? '◐' : '☆'}
          </span>
        </div>
      ))}
      {value > 0 && <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.9rem', marginLeft: 8, color: 'var(--rating-gold)' }}>{value.toFixed(1)}</span>}
    </div>
  );
}
