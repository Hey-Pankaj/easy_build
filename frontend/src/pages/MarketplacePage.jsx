import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Search, MapPin, Leaf, Eye, ShoppingBag, CheckCircle2 } from 'lucide-react';
import AppLayout from '../components/Layout/AppLayout';
import StatusBadge from '../components/Common/StatusBadge';
import ImageInspectToggle from '../components/Common/ImageInspectToggle';
import ModalDialog from '../components/Common/ModalDialog';
import { useAuth } from '../context/AuthContext';
import api, { resolveAssetUrl } from '../services/api';

export default function MarketplacePage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [materials, setMaterials] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    category: 'all',
    grade: 'all',
    sort: 'newest',
  });

  const [selected, setSelected] = useState(null);
  const [claimForm, setClaimForm] = useState({
    requestedQuantity: 1,
    destinationProject: '',
    destinationCity: user?.location || '',
    pickupDate: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
    notes: '',
  });
  const [claimMsg, setClaimMsg] = useState({ type: '', text: '' });
  const [submittingClaim, setSubmittingClaim] = useState(false);

  const fetchMaterials = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/materials', {
        params: {
          search: filters.search || undefined,
          category: filters.category,
          grade: filters.grade,
          sort: filters.sort,
          status: 'available',
        },
      });
      setMaterials(data.materials || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    api.get('/materials/categories').then((res) => setCategories(res.data.categories || []));
  }, []);

  useEffect(() => {
    fetchMaterials();
  }, [filters.category, filters.grade, filters.sort]);

  const openModal = (item) => {
    setSelected(item);
    setClaimMsg({ type: '', text: '' });
    setClaimForm({
      requestedQuantity: Math.min(item.availableQuantity, Math.max(1, Math.round(item.availableQuantity / 2))),
      destinationProject: '',
      destinationCity: user?.location || item.city,
      pickupDate: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
      notes: '',
    });
  };

  const handleClaimSubmit = async (e) => {
    e.preventDefault();
    if (!selected) return;
    setSubmittingClaim(true);
    setClaimMsg({ type: '', text: '' });
    try {
      const { data } = await api.post('/exchanges', {
        listingId: selected._id,
        ...claimForm,
        requestedQuantity: Number(claimForm.requestedQuantity),
      });
      setClaimMsg({
        type: 'success',
        text: `Exchange claim ${data.exchange.referenceCode} submitted! Track status under Orders & Claims.`,
      });
    } catch (err) {
      setClaimMsg({
        type: 'danger',
        text: err.response?.data?.error || 'Could not submit exchange claim.',
      });
    } finally {
      setSubmittingClaim(false);
    }
  };

  return (
    <AppLayout title="Recovered Material Exchange Marketplace">
      <div className="d-flex flex-column gap-4">
        {/* Filter Toolbar */}
        <div className="rb-card p-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              fetchMaterials();
            }}
            className="row g-2 align-items-center"
          >
            <div className="col-md-4">
              <div className="input-group input-group-sm">
                <span className="input-group-text bg-white">
                  <Search size={15} className="text-muted" />
                </span>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Search steel, bricks, SKU, company, city..."
                  value={filters.search}
                  onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                />
              </div>
            </div>
            <div className="col-6 col-md-3">
              <select
                className="form-select form-select-sm"
                value={filters.category}
                onChange={(e) => setFilters({ ...filters, category: e.target.value })}
              >
                <option value="all">All Material Categories</option>
                {categories.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-6 col-md-2">
              <select
                className="form-select form-select-sm"
                value={filters.grade}
                onChange={(e) => setFilters({ ...filters, grade: e.target.value })}
              >
                <option value="all">All Grades</option>
                <option value="Grade A">Grade A (Direct)</option>
                <option value="Grade B">Grade B (Secondary)</option>
                <option value="Grade C">Grade C (Recycle)</option>
              </select>
            </div>
            <div className="col-8 col-md-2">
              <select
                className="form-select form-select-sm"
                value={filters.sort}
                onChange={(e) => setFilters({ ...filters, sort: e.target.value })}
              >
                <option value="newest">Newest Listed</option>
                <option value="score_desc">Highest AI Score</option>
                <option value="price_asc">Lowest Unit Price</option>
                <option value="co2_desc">Highest CO₂ Saved</option>
              </select>
            </div>
            <div className="col-4 col-md-1">
              <button type="submit" className="btn btn-navy btn-sm w-100">
                Filter
              </button>
            </div>
          </form>
        </div>

        {/* Listings Grid */}
        {loading ? (
          <div className="text-center py-5 text-muted">Loading available surplus inventory...</div>
        ) : materials.length === 0 ? (
          <div className="rb-card p-5 text-center text-muted">
            No matching verified surplus listings found. Try adjusting filters or scan a new material.
          </div>
        ) : (
          <div className="row g-4">
            {materials.map((item) => (
              <div key={item._id} className="col-md-6 col-xl-4">
                <div className="rb-card rb-card-hover h-100 d-flex flex-column overflow-hidden">
                  <div className="position-relative" style={{ height: 195, background: '#E2E8F0' }}>
                    <img
                      src={resolveAssetUrl(item.annotatedImageUrl || item.originalImageUrl)}
                      alt={item.title}
                      className="w-100 h-100"
                      style={{ objectFit: 'cover' }}
                    />
                    <div className="position-absolute top-0 start-0 p-2">
                      <StatusBadge value={item.aiAssessment?.grade} />
                    </div>
                    <div className="position-absolute top-0 end-0 p-2">
                      <span className="badge bg-dark bg-opacity-75 font-mono">
                        Score {item.aiAssessment?.reusabilityScore}/100
                      </span>
                    </div>
                  </div>

                  <div className="p-3 d-flex flex-column flex-grow-1">
                    <div className="d-flex justify-content-between align-items-center small text-muted mb-1">
                      <span className="font-mono">{item.sku}</span>
                      <span className="d-inline-flex align-items-center gap-1">
                        <MapPin size={13} /> {item.city}
                      </span>
                    </div>
                    <h3 className="h6 fw-bold mb-1" style={{ color: 'var(--rb-navy)' }}>
                      {item.title}
                    </h3>
                    <div className="small text-muted mb-3">{item.companyName}</div>

                    <div className="row g-2 p-2 rounded-3 bg-light mb-3 small mt-auto">
                      <div className="col-6">
                        <div className="text-muted">Available Qty</div>
                        <div className="fw-bold text-dark">
                          {item.availableQuantity} {item.unit}
                        </div>
                      </div>
                      <div className="col-6 text-end">
                        <div className="text-muted">Recovery Price</div>
                        <div className="fw-bold" style={{ color: 'var(--rb-green-dark)' }}>
                          ${item.askingUnitPrice}/{item.unit}
                        </div>
                      </div>
                    </div>

                    <div className="d-flex justify-content-between align-items-center pt-2 border-top">
                      <span className="small text-success fw-medium d-inline-flex align-items-center gap-1">
                        <Leaf size={14} /> {item.aiAssessment?.buyerSavingsPct}% off ·{' '}
                        {Math.round(item.aiAssessment?.co2SavedKg || 0).toLocaleString()} kg CO₂e
                      </span>
                      <button
                        type="button"
                        onClick={() => openModal(item)}
                        className="btn btn-navy btn-sm d-inline-flex align-items-center gap-1"
                      >
                        <Eye size={14} /> Inspect
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Inspection & Claim Modal */}
      <ModalDialog
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        size="modal-xl"
        header={
          selected && (
            <>
              <span className="font-mono small text-muted me-2">{selected.sku}</span>
              <StatusBadge value={selected.aiAssessment?.grade} />
              <h5 className="modal-title fw-bold mt-1" style={{ color: 'var(--rb-navy)' }}>
                {selected.title}
              </h5>
            </>
          )
        }
      >
        {selected && (
          <div className="row g-4">
            {/* Left: Visual AI Diagnostics */}
            <div className="col-lg-6">
              <ImageInspectToggle
                annotatedUrl={selected.annotatedImageUrl}
                originalUrl={selected.originalImageUrl}
                alt={selected.title}
                maxHeight={280}
              />

                    <div className="p-3 rounded-3 border bg-light small">
                      <div className="fw-bold mb-2" style={{ color: 'var(--rb-navy)' }}>
                        AI Inspection &amp; Engineering Metrics
                      </div>
                      <div className="row g-2">
                        <div className="col-6">
                          Reusability Score: <strong>{selected.aiAssessment?.reusabilityScore}/100</strong>
                        </div>
                        <div className="col-6">
                          Structural Integrity:{' '}
                          <strong>{selected.aiAssessment?.surfaceMetrics?.structural_integrity_score}%</strong>
                        </div>
                        <div className="col-6">
                          Surface Wear: <strong>{selected.aiAssessment?.surfaceMetrics?.surface_wear_pct}%</strong>
                        </div>
                        <div className="col-6">
                          Corrosion/Damage:{' '}
                          <strong>{selected.aiAssessment?.surfaceMetrics?.rust_or_damage_pct}%</strong>
                        </div>
                        <div className="col-12 mt-2 text-muted">
                          {selected.conditionNotes || selected.aiAssessment?.recommendation}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Right: Economics & Claim Form */}
                  <div className="col-lg-6">
                    <div className="row g-2 mb-3">
                      <div className="col-6">
                        <div className="p-3 rounded-3 border bg-light">
                          <div className="small text-muted">Asking Recovery Price</div>
                          <div className="h4 fw-bold mb-0" style={{ color: 'var(--rb-green-dark)' }}>
                            ${selected.askingUnitPrice}
                            <span className="fs-6 text-muted">/{selected.unit}</span>
                          </div>
                          <div className="small text-muted text-decoration-line-through">
                            Virgin: ${selected.aiAssessment?.virginUnitPrice}/{selected.unit}
                          </div>
                        </div>
                      </div>
                      <div className="col-6">
                        <div className="p-3 rounded-3 border bg-light">
                          <div className="small text-muted">Available Inventory</div>
                          <div className="h4 fw-bold mb-0" style={{ color: 'var(--rb-navy)' }}>
                            {selected.availableQuantity}{' '}
                            <span className="fs-6 text-muted">{selected.unit}</span>
                          </div>
                          <div className="small text-muted">
                            {selected.siteName} · {selected.city}
                          </div>
                        </div>
                      </div>
                    </div>

                    {claimMsg.text && (
                      <div className={`alert alert-${claimMsg.type} py-2 small`}>
                        <div className="d-flex justify-content-between align-items-center gap-2">
                          <span>{claimMsg.text}</span>
                          {claimMsg.type === 'success' && (
                            <button
                              type="button"
                              className="btn btn-sm btn-emerald"
                              onClick={() => {
                                setSelected(null);
                                navigate('/app/exchanges');
                              }}
                            >
                              Track Order
                            </button>
                          )}
                        </div>
                      </div>
                    )}

                    {selected.supplierId?._id === user?.id || selected.supplierId === user?.id ? (
                      <div className="alert alert-info small">
                        <CheckCircle2 size={16} className="me-1" /> This surplus lot belongs to your
                        organization ({selected.companyName}). Manage incoming buyer requests in{' '}
                        <strong>Orders &amp; Claims</strong>.
                      </div>
                    ) : (
                      <form onSubmit={handleClaimSubmit} className="border rounded-3 p-3">
                        <h6 className="fw-bold mb-3 d-flex align-items-center gap-2" style={{ color: 'var(--rb-navy)' }}>
                          <ShoppingBag size={17} /> Request Material Exchange Claim
                        </h6>
                        <div className="row g-2">
                          <div className="col-sm-6">
                            <label className="form-label small fw-semibold">
                              Requested Qty ({selected.unit})
                            </label>
                            <input
                              type="number"
                              step="0.5"
                              min="1"
                              max={selected.availableQuantity}
                              className="form-control form-control-sm"
                              value={claimForm.requestedQuantity}
                              onChange={(e) =>
                                setClaimForm({ ...claimForm, requestedQuantity: e.target.value })
                              }
                              required
                            />
                          </div>
                          <div className="col-sm-6">
                            <label className="form-label small fw-semibold">Target Pickup Date</label>
                            <input
                              type="date"
                              className="form-control form-control-sm"
                              value={claimForm.pickupDate}
                              onChange={(e) => setClaimForm({ ...claimForm, pickupDate: e.target.value })}
                              required
                            />
                          </div>
                          <div className="col-sm-7">
                            <label className="form-label small fw-semibold">Destination Project</label>
                            <input
                              type="text"
                              className="form-control form-control-sm"
                              placeholder="e.g., Westside Transit Hub"
                              value={claimForm.destinationProject}
                              onChange={(e) =>
                                setClaimForm({ ...claimForm, destinationProject: e.target.value })
                              }
                              required
                            />
                          </div>
                          <div className="col-sm-5">
                            <label className="form-label small fw-semibold">Destination City</label>
                            <input
                              type="text"
                              className="form-control form-control-sm"
                              value={claimForm.destinationCity}
                              onChange={(e) =>
                                setClaimForm({ ...claimForm, destinationCity: e.target.value })
                              }
                              required
                            />
                          </div>
                          <div className="col-12">
                            <label className="form-label small fw-semibold">Transport &amp; Crane Notes</label>
                            <textarea
                              rows={2}
                              className="form-control form-control-sm"
                              placeholder="Flatbed pickup schedule or crane access requirements..."
                              value={claimForm.notes}
                              onChange={(e) => setClaimForm({ ...claimForm, notes: e.target.value })}
                            />
                          </div>
                        </div>

                        <div className="d-flex justify-content-between align-items-center mt-3 pt-2 border-top">
                          <div className="small">
                            Total Estimate:{' '}
                            <strong style={{ color: 'var(--rb-navy)' }}>
                              $
                              {(
                                Number(claimForm.requestedQuantity || 0) * selected.askingUnitPrice
                              ).toLocaleString()}
                            </strong>
                          </div>
                          <button type="submit" disabled={submittingClaim} className="btn btn-emerald btn-sm px-3">
                            {submittingClaim ? 'Submitting...' : 'Submit Exchange Claim'}
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                </div>
              )}
      </ModalDialog>
    </AppLayout>
  );
}
