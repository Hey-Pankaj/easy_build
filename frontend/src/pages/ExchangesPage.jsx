import React, { useEffect, useState } from 'react';
import { Truck, CheckCircle2, XCircle, Clock, FileText, Trash2 } from 'lucide-react';
import AppLayout from '../components/Layout/AppLayout';
import StatusBadge from '../components/Common/StatusBadge';
import ModalDialog from '../components/Common/ModalDialog';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

export default function ExchangesPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState('orders');
  const [exchanges, setExchanges] = useState([]);
  const [myListings, setMyListings] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedTimeline, setSelectedTimeline] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const [exRes, matRes] = await Promise.all([
        api.get('/exchanges', { params: { status: statusFilter } }),
        api.get('/materials', { params: { mine: 'true' } }),
      ]);
      setExchanges(exRes.data.exchanges || []);
      setMyListings(matRes.data.materials || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [statusFilter]);

  const handleTransition = async (id, nextStatus, note) => {
    await api.patch(`/exchanges/${id}/status`, { status: nextStatus, note });
    loadData();
  };

  const handleDeleteListing = async (id) => {
    await api.delete(`/materials/${id}`);
    loadData();
  };

  return (
    <AppLayout title="Exchange Orders & Surplus Inventory">
      <div className="d-flex flex-column gap-4">
        {/* Tabs & Filter */}
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
          <div className="btn-group">
            <button
              type="button"
              className={`btn btn-sm ${tab === 'orders' ? 'btn-navy' : 'btn-outline-navy'}`}
              onClick={() => setTab('orders')}
            >
              Exchange Requests ({exchanges.length})
            </button>
            <button
              type="button"
              className={`btn btn-sm ${tab === 'inventory' ? 'btn-navy' : 'btn-outline-navy'}`}
              onClick={() => setTab('inventory')}
            >
              My Surplus Listings ({myListings.length})
            </button>
          </div>

          {tab === 'orders' && (
            <select
              className="form-select form-select-sm"
              style={{ width: 210 }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All Order Statuses</option>
              <option value="pending_supplier">Pending Supplier</option>
              <option value="pending_manager">Pending PM Sign-off</option>
              <option value="approved">Approved</option>
              <option value="in_transit">In Transit</option>
              <option value="completed">Completed</option>
            </select>
          )}
        </div>

        {loading ? (
          <div className="text-center py-5 text-muted">Loading transactions...</div>
        ) : tab === 'orders' ? (
          <div className="rb-card overflow-hidden">
            <div className="table-responsive">
              <table className="table table-saas mb-0">
                <thead>
                  <tr>
                    <th>Ref Code</th>
                    <th>Material &amp; Parties</th>
                    <th>Qty &amp; Value</th>
                    <th>Destination &amp; Pickup</th>
                    <th>Status</th>
                    <th className="text-end">Workflow Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {exchanges.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center py-4 text-muted">
                        No exchange requests match the current filter.
                      </td>
                    </tr>
                  ) : (
                    exchanges.map((ex) => {
                      const isSupplier = ex.supplierId === user?.id;
                      const isBuyer = ex.buyerId === user?.id;
                      const isManager = ['manager', 'admin'].includes(user?.role);

                      return (
                        <tr key={ex._id}>
                          <td>
                            <div className="font-mono fw-semibold" style={{ color: 'var(--rb-navy)' }}>
                              {ex.referenceCode}
                            </div>
                            <div className="small text-muted">
                              {Math.round(ex.estimatedCo2SavedKg)} kg CO₂e
                            </div>
                          </td>
                          <td>
                            <div className="fw-semibold text-dark">{ex.listingTitle}</div>
                            <div className="small text-muted">
                              {ex.supplierCompany} → {ex.buyerCompany}
                            </div>
                          </td>
                          <td>
                            <div className="fw-semibold">
                              {ex.requestedQuantity} {ex.unit}
                            </div>
                            <div className="small text-success fw-semibold">
                              ${Number(ex.totalAmount).toLocaleString()}
                            </div>
                          </td>
                          <td>
                            <div className="small fw-medium">{ex.destinationProject}</div>
                            <div className="small text-muted">
                              {ex.destinationCity} · {new Date(ex.pickupDate).toLocaleDateString()}
                            </div>
                          </td>
                          <td>
                            <StatusBadge value={ex.status} />
                          </td>
                          <td className="text-end">
                            <div className="d-inline-flex flex-wrap gap-1 justify-content-end">
                              {ex.status === 'pending_supplier' && (isSupplier || isManager) && (
                                <>
                                  <button
                                    type="button"
                                    className="btn btn-sm btn-emerald"
                                    onClick={() =>
                                      handleTransition(
                                        ex._id,
                                        isManager ? 'approved' : 'pending_manager',
                                        'Staged and cleared by supplier'
                                      )
                                    }
                                  >
                                    <CheckCircle2 size={14} className="me-1" />
                                    {isManager ? 'Approve' : 'Confirm Stage'}
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-sm btn-outline-danger"
                                    onClick={() => handleTransition(ex._id, 'rejected', 'Declined by supplier')}
                                  >
                                    <XCircle size={14} />
                                  </button>
                                </>
                              )}

                              {ex.status === 'pending_manager' && isManager && (
                                <>
                                  <button
                                    type="button"
                                    className="btn btn-sm btn-emerald"
                                    onClick={() =>
                                      handleTransition(ex._id, 'approved', 'PM gate pass & structural clearance issued')
                                    }
                                  >
                                    <CheckCircle2 size={14} className="me-1" /> Approve Gate Pass
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-sm btn-outline-danger"
                                    onClick={() => handleTransition(ex._id, 'rejected', 'Rejected during PM review')}
                                  >
                                    <XCircle size={14} />
                                  </button>
                                </>
                              )}

                              {ex.status === 'approved' && (isSupplier || isManager) && (
                                <button
                                  type="button"
                                  className="btn btn-sm btn-navy"
                                  onClick={() =>
                                    handleTransition(ex._id, 'in_transit', 'Dispatched from supplier yard')
                                  }
                                >
                                  <Truck size={14} className="me-1" /> Mark In Transit
                                </button>
                              )}

                              {ex.status === 'in_transit' && (isBuyer || isManager) && (
                                <button
                                  type="button"
                                  className="btn btn-sm btn-emerald"
                                  onClick={() =>
                                    handleTransition(ex._id, 'completed', 'Delivered & signed off on site')
                                  }
                                >
                                  <CheckCircle2 size={14} className="me-1" /> Confirm Receipt
                                </button>
                              )}

                              <button
                                type="button"
                                className="btn btn-sm btn-outline-secondary"
                                onClick={() => setSelectedTimeline(ex)}
                                title="View Custody Timeline"
                              >
                                <FileText size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="rb-card overflow-hidden">
            <div className="table-responsive">
              <table className="table table-saas mb-0">
                <thead>
                  <tr>
                    <th>SKU &amp; Material</th>
                    <th>Grade &amp; Score</th>
                    <th>Remaining Qty</th>
                    <th>Asking Price</th>
                    <th>Status</th>
                    <th className="text-end">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {myListings.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center py-4 text-muted">
                        You have not listed any surplus materials yet. Use AI Material Scanner to add one!
                      </td>
                    </tr>
                  ) : (
                    myListings.map((m) => (
                      <tr key={m._id}>
                        <td>
                          <div className="fw-semibold text-dark">{m.title}</div>
                          <div className="font-mono small text-muted">{m.sku} · {m.city}</div>
                        </td>
                        <td>
                          <StatusBadge value={m.aiAssessment?.grade} />
                        </td>
                        <td>
                          {m.availableQuantity} / {m.quantity} {m.unit}
                        </td>
                        <td className="fw-semibold">
                          ${m.askingUnitPrice}/{m.unit}
                        </td>
                        <td>
                          <StatusBadge value={m.status} />
                        </td>
                        <td className="text-end">
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => handleDeleteListing(m._id)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Custody Timeline / Certificate Modal */}
      <ModalDialog
        open={Boolean(selectedTimeline)}
        onClose={() => setSelectedTimeline(null)}
        header={
          selectedTimeline && (
            <>
              <div className="font-mono small text-muted">{selectedTimeline.referenceCode}</div>
              <h6 className="modal-title fw-bold" style={{ color: 'var(--rb-navy)' }}>
                Chain-of-Custody &amp; Recovery Audit
              </h6>
            </>
          )
        }
      >
        {selectedTimeline && (
          <>
            <div className="p-3 rounded-3 border bg-light mb-3 small">
              <div>
                <strong>Material:</strong> {selectedTimeline.listingTitle}
              </div>
              <div>
                <strong>Volume:</strong> {selectedTimeline.requestedQuantity} {selectedTimeline.unit} ($
                {Number(selectedTimeline.totalAmount).toLocaleString()})
              </div>
              <div>
                <strong>CO₂ Offset Certified:</strong>{' '}
                <span className="text-success fw-bold">
                  {Math.round(selectedTimeline.estimatedCo2SavedKg)} kg CO₂e
                </span>
              </div>
            </div>

            <div className="d-flex flex-column gap-3">
              {(selectedTimeline.timeline || []).map((ev, idx) => (
                <div key={idx} className="d-flex gap-3">
                  <Clock size={16} className="text-success flex-shrink-0 mt-1" />
                  <div className="small">
                    <div className="fw-semibold text-capitalize">
                      {ev.status.replace('_', ' ')} ·{' '}
                      <span className="text-muted fw-normal">
                        {new Date(ev.timestamp).toLocaleString()}
                      </span>
                    </div>
                    <div className="text-muted">
                      {ev.actorName} ({ev.actorRole}): {ev.note}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </ModalDialog>
    </AppLayout>
  );
}
