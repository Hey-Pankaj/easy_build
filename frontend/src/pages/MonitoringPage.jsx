import React, { useEffect, useState } from 'react';
import { CheckCircle2, XCircle, Download, ClipboardCheck, Building2 } from 'lucide-react';
import AppLayout from '../components/Layout/AppLayout';
import StatusBadge from '../components/Common/StatusBadge';
import ProgressMetricBar from '../components/Common/ProgressMetricBar';
import api, { resolveAssetUrl } from '../services/api';

export default function MonitoringPage() {
  const [pendingListings, setPendingListings] = useState([]);
  const [sites, setSites] = useState([]);
  const [notesMap, setNotesMap] = useState({});
  const [gradeMap, setGradeMap] = useState({});
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const [matRes, siteRes] = await Promise.all([
        api.get('/materials', { params: { status: 'pending_review' } }),
        api.get('/analytics/sites'),
      ]);
      setPendingListings(matRes.data.materials || []);
      setSites(siteRes.data.sites || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleReview = async (id, decision) => {
    await api.patch(`/materials/${id}/review`, {
      decision,
      reviewNotes: notesMap[id] || '',
      overrideGrade: gradeMap[id] || undefined,
    });
    loadData();
  };

  const exportCsv = () => {
    const header = ['Site Code', 'Site Name', 'Company', 'City', 'Waste Identified (t)', 'Recovered (t)', 'Recovery Rate (%)'];
    const rows = sites.map((s) => {
      const rate = s.totalWasteIdentifiedTons
        ? Math.round((s.totalRecoveredTons / s.totalWasteIdentifiedTons) * 100)
        : 0;
      return [s.code, s.name, s.companyName, s.city, s.totalWasteIdentifiedTons, s.totalRecoveredTons, `${rate}%`];
    });
    const csv = [header, ...rows].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reclaimbuild-site-recovery-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AppLayout title="Project Manager Recovery Monitor">
      <div className="d-flex flex-column gap-4">
        {/* Pending Verification Queue */}
        <div className="rb-card p-4">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
            <div className="d-flex align-items-center gap-2">
              <ClipboardCheck size={20} style={{ color: 'var(--rb-orange-dark)' }} />
              <div>
                <h2 className="h6 fw-bold mb-0" style={{ color: 'var(--rb-navy)' }}>
                  Pending Surplus Verification Queue ({pendingListings.length})
                </h2>
                <div className="small text-muted">
                  Inspect AI bounding boxes &amp; surface wear before releasing lots to the exchange
                </div>
              </div>
            </div>
            <span className="rb-pill rb-pill-orange">PM Sign-Off Required</span>
          </div>

          {loading ? (
            <div className="text-muted small py-3">Loading verification queue...</div>
          ) : pendingListings.length === 0 ? (
            <div className="p-4 text-center rounded-3 bg-light text-muted small">
              All submitted material lots have been reviewed.
            </div>
          ) : (
            <div className="row g-3">
              {pendingListings.map((item) => (
                <div key={item._id} className="col-lg-6">
                  <div className="border rounded-3 p-3 h-100 bg-light bg-opacity-25">
                    <div className="row g-3">
                      <div className="col-sm-5">
                        <img
                          src={resolveAssetUrl(item.annotatedImageUrl || item.originalImageUrl)}
                          alt={item.title}
                          className="img-fluid rounded-3 border"
                          style={{ height: 155, width: '100%', objectFit: 'cover' }}
                        />
                      </div>
                      <div className="col-sm-7">
                        <div className="d-flex justify-content-between align-items-center mb-1">
                          <span className="font-mono small text-muted">{item.sku}</span>
                          <StatusBadge value={item.aiAssessment?.grade} />
                        </div>
                        <h3 className="h6 fw-bold mb-1" style={{ color: 'var(--rb-navy)' }}>
                          {item.title}
                        </h3>
                        <div className="small text-muted mb-2">
                          {item.companyName} · {item.quantity} {item.unit} · Est. $
                          {Number(item.aiAssessment?.predictedTotalValue || 0).toLocaleString()}
                        </div>
                        <div className="small mb-2">
                          AI Score: <strong>{item.aiAssessment?.reusabilityScore}/100</strong> · Integrity:{' '}
                          <strong>{item.aiAssessment?.surfaceMetrics?.structural_integrity_score}%</strong> · Rust/Wear:{' '}
                          <strong>{item.aiAssessment?.surfaceMetrics?.rust_or_damage_pct}%</strong>
                        </div>

                        <div className="row g-2 mb-2">
                          <div className="col-6">
                            <select
                              className="form-select form-select-sm"
                              value={gradeMap[item._id] || item.aiAssessment?.grade}
                              onChange={(e) => setGradeMap({ ...gradeMap, [item._id]: e.target.value })}
                            >
                              <option value="Grade A">Grade A</option>
                              <option value="Grade B">Grade B</option>
                              <option value="Grade C">Grade C</option>
                              <option value="Recycle Only">Recycle Only</option>
                            </select>
                          </div>
                          <div className="col-6">
                            <input
                              type="text"
                              className="form-control form-control-sm"
                              placeholder="Inspection notes..."
                              value={notesMap[item._id] || ''}
                              onChange={(e) => setNotesMap({ ...notesMap, [item._id]: e.target.value })}
                            />
                          </div>
                        </div>

                        <div className="d-flex gap-2">
                          <button
                            type="button"
                            className="btn btn-sm btn-emerald flex-grow-1"
                            onClick={() => handleReview(item._id, 'approve')}
                          >
                            <CheckCircle2 size={14} className="me-1" /> Approve &amp; List
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => handleReview(item._id, 'reject')}
                          >
                            <XCircle size={14} className="me-1" /> Reject
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Project Sites Table */}
        <div className="rb-card overflow-hidden">
          <div className="p-3 px-4 border-bottom d-flex flex-wrap justify-content-between align-items-center gap-2">
            <div className="d-flex align-items-center gap-2">
              <Building2 size={19} style={{ color: 'var(--rb-navy)' }} />
              <div>
                <h3 className="h6 fw-bold mb-0" style={{ color: 'var(--rb-navy)' }}>
                  Active Project Site Diversion Tracker
                </h3>
                <div className="small text-muted">LEED &amp; circular recovery compliance per construction site</div>
              </div>
            </div>
            <button type="button" onClick={exportCsv} className="btn btn-outline-navy btn-sm d-inline-flex align-items-center gap-2">
              <Download size={15} /> Export ESG CSV
            </button>
          </div>
          <div className="table-responsive">
            <table className="table table-saas mb-0">
              <thead>
                <tr>
                  <th>Site Code &amp; Project</th>
                  <th>Contractor</th>
                  <th>City</th>
                  <th>Identified Surplus</th>
                  <th>Recovered</th>
                  <th style={{ width: 220 }}>Recovery Rate vs Target</th>
                </tr>
              </thead>
              <tbody>
                {sites.map((site) => {
                  const pct = site.totalWasteIdentifiedTons
                    ? Math.round((site.totalRecoveredTons / site.totalWasteIdentifiedTons) * 100)
                    : 0;
                  const onTrack = pct >= site.targetRecoveryRate;
                  return (
                    <tr key={site._id}>
                      <td>
                        <div className="fw-semibold text-dark">{site.name}</div>
                        <div className="font-mono small text-muted">{site.code}</div>
                      </td>
                      <td>{site.companyName}</td>
                      <td>{site.city}</td>
                      <td>{site.totalWasteIdentifiedTons} tons</td>
                      <td className="fw-bold text-success">{Math.round(site.totalRecoveredTons * 10) / 10} tons</td>
                      <td>
                        <ProgressMetricBar
                          label={`${pct}%`}
                          valueText={`Target ${site.targetRecoveryRate}%`}
                          percent={pct}
                          variant={onTrack ? 'success' : 'warning'}
                          height={7}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
