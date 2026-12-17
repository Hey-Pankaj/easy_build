import React from 'react';

export default function Logo({ light = false, size = 32 }) {
  return (
    <div className="d-inline-flex align-items-center gap-2 text-decoration-none">
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect
          x="2"
          y="2"
          width="36"
          height="36"
          rx="9"
          fill={light ? '#173A63' : '#0F2744'}
          stroke={light ? 'rgba(255,255,255,0.2)' : '#0F2744'}
        />
        <path
          d="M12 14H28V17.5H22V23.5H28V27H12V23.5H18V17.5H12V14Z"
          fill="#FFFFFF"
        />
        <circle cx="29.5" cy="11.5" r="4" fill="#10B981" />
      </svg>
      <div className="lh-1">
        <div
          style={{
            fontWeight: 700,
            fontSize: '1.08rem',
            letterSpacing: '-0.02em',
            color: light ? '#FFFFFF' : '#0F2744',
          }}
        >
          Reclaim<span style={{ color: '#10B981' }}>Build</span>
        </div>
        <div
          style={{
            fontSize: '0.66rem',
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
            color: light ? '#94A3B8' : '#64748B',
            fontWeight: 600,
          }}
        >
          Material Recovery AI
        </div>
      </div>
    </div>
  );
}
