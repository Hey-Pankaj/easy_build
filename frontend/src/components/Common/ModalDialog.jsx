import React from 'react';
import { X } from 'lucide-react';

export default function ModalDialog({ open, onClose, header, size = '', children }) {
  if (!open) return null;

  return (
    <div
      className="modal d-block"
      tabIndex="-1"
      style={{ background: 'rgba(15, 39, 68, 0.55)', zIndex: 1060 }}
    >
      <div
        className={`modal-dialog ${size} modal-dialog-scrollable modal-dialog-centered`.trim()}
      >
        <div className="modal-content border-0 rounded-4 overflow-hidden">
          <div className="modal-header bg-light">
            <div>{header}</div>
            <button
              type="button"
              className="btn btn-sm btn-light border rounded-circle p-2"
              onClick={onClose}
              aria-label="Close modal"
            >
              <X size={18} />
            </button>
          </div>
          <div className="modal-body p-4">{children}</div>
        </div>
      </div>
    </div>
  );
}
