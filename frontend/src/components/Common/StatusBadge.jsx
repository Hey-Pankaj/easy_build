import React from 'react';

const STATUS_MAP = {
  available: { label: 'Available', cls: 'rb-pill-green' },
  'Grade A': { label: 'Grade A · Direct Reuse', cls: 'rb-pill-green' },
  'Grade B': { label: 'Grade B · Secondary', cls: 'rb-pill-navy' },
  'Grade C': { label: 'Grade C · Recycle', cls: 'rb-pill-orange' },
  'Recycle Only': { label: 'Recycle Only', cls: 'rb-pill-red' },
  pending_review: { label: 'Pending PM Review', cls: 'rb-pill-orange' },
  pending_supplier: { label: 'Pending Supplier', cls: 'rb-pill-orange' },
  pending_manager: { label: 'Pending PM Sign-off', cls: 'rb-pill-orange' },
  approved: { label: 'Approved', cls: 'rb-pill-green' },
  reserved: { label: 'Reserved', cls: 'rb-pill-navy' },
  in_transit: { label: 'In Transit', cls: 'rb-pill-navy' },
  completed: { label: 'Completed', cls: 'rb-pill-green' },
  exchanged: { label: 'Exchanged', cls: 'rb-pill-green' },
  rejected: { label: 'Rejected', cls: 'rb-pill-red' },
  cancelled: { label: 'Cancelled', cls: 'rb-pill-neutral' },
  supplier: { label: 'Surplus Supplier', cls: 'rb-pill-navy' },
  buyer: { label: 'Material Buyer', cls: 'rb-pill-green' },
  manager: { label: 'Project Manager', cls: 'rb-pill-orange' },
  admin: { label: 'Platform Admin', cls: 'rb-pill-navy' },
};

export default function StatusBadge({ value, labelOverride }) {
  const cfg = STATUS_MAP[value] || {
    label: value ? String(value).replace(/_/g, ' ') : 'Unknown',
    cls: 'rb-pill-neutral',
  };
  return <span className={`rb-pill ${cfg.cls}`}>{labelOverride || cfg.label}</span>;
}
