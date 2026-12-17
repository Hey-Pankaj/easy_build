import React from 'react';

export default function ProgressMetricBar({
  label,
  valueText,
  percent,
  variant = 'success',
  height = 6,
  className = '',
  valueClass = '',
}) {
  const clamped = Math.max(0, Math.min(100, Number(percent) || 0));

  return (
    <div className={className}>
      <div className="d-flex justify-content-between small mb-1">
        <span>{label}</span>
        <span className={`font-mono fw-semibold ${valueClass}`}>{valueText}</span>
      </div>
      <div className="progress" style={{ height }}>
        <div className={`progress-bar bg-${variant}`} style={{ width: `${clamped}%` }} />
      </div>
    </div>
  );
}
