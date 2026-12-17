import React, { useState } from 'react';
import { resolveAssetUrl } from '../../services/api';

export default function ImageInspectToggle({
  annotatedUrl,
  originalUrl,
  alt = 'Material inspection',
  maxHeight = 280,
  className = 'mb-3',
}) {
  const [mode, setMode] = useState('annotated');
  const activeUrl = mode === 'annotated' ? annotatedUrl || originalUrl : originalUrl || annotatedUrl;

  return (
    <div className={className}>
      <div className="btn-group btn-group-sm mb-2">
        <button
          type="button"
          className={`btn ${mode === 'annotated' ? 'btn-navy' : 'btn-outline-secondary'}`}
          onClick={() => setMode('annotated')}
        >
          AI Detection Overlay
        </button>
        <button
          type="button"
          className={`btn ${mode === 'original' ? 'btn-navy' : 'btn-outline-secondary'}`}
          onClick={() => setMode('original')}
        >
          Original Photo
        </button>
      </div>
      <div className="border rounded-3 overflow-hidden bg-light text-center">
        <img
          src={resolveAssetUrl(activeUrl)}
          alt={alt}
          className="img-fluid"
          style={{ maxHeight, objectFit: 'contain' }}
        />
      </div>
    </div>
  );
}
