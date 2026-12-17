import React from 'react';

export default function KpiCard({ label, value, sub, tone = 'navy', icon: Icon }) {
  const accentClass = `rb-kpi-accent-${tone}`;
  const iconBg =
    tone === 'green'
      ? 'var(--rb-green-soft)'
      : tone === 'orange'
      ? 'var(--rb-orange-soft)'
      : 'var(--rb-navy-soft)';
  const iconColor =
    tone === 'green'
      ? 'var(--rb-green-dark)'
      : tone === 'orange'
      ? 'var(--rb-orange-dark)'
      : 'var(--rb-navy)';

  return (
    <div className={`rb-card rb-kpi-card ${accentClass} p-3 h-100`}>
      <div className="d-flex justify-content-between align-items-start gap-2">
        <div>
          <div className="text-uppercase fw-semibold mb-1" style={{ fontSize: '0.72rem', color: 'var(--rb-muted)', letterSpacing: '0.04em' }}>
            {label}
          </div>
          <div className="fw-bold" style={{ fontSize: '1.55rem', color: 'var(--rb-navy)', lineHeight: 1.2 }}>
            {value}
          </div>
        </div>
        {Icon && (
          <div
            className="d-flex align-items-center justify-content-center rounded-3 flex-shrink-0"
            style={{ width: 40, height: 40, background: iconBg, color: iconColor }}
          >
            <Icon size={20} />
          </div>
        )}
      </div>
      {sub && (
        <div className="mt-2" style={{ fontSize: '0.79rem', color: 'var(--rb-muted)' }}>
          {sub}
        </div>
      )}
    </div>
  );
}
