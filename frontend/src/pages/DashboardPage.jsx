import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  PackageCheck,
  DollarSign,
  AlertTriangle,
  Leaf,
  ScanSearch,
  Store,
  ArrowRight,
} from 'lucide-react';
import AppLayout from '../components/Layout/AppLayout';
import KpiCard from '../components/Common/KpiCard';
import StatusBadge from '../components/Common/StatusBadge';
import RecoveryTrendChart from '../components/Charts/RecoveryTrendChart';
import CategoryDoughnutChart from '../components/Charts/CategoryDoughnutChart';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const KPI_ICONS = [PackageCheck, DollarSign, AlertTriangle, Leaf];

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/analytics/dashboard')
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AppLayout title="Recovery & Exchange Overview">
      {loading ? (
        <div className="text-center py-5 text-muted">Loading workspace metrics...</div>
      ) : (
        <div className="d-flex flex-column gap-4">
          {/* Welcome Banner */}
          <div className="rb-card p-3 p-md-4 d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
            <div>
              <div className="small text-muted fw-medium">
                Welcome back, {user?.name} ({user?.companyName})
              </div>
              <h2 className="h5 fw-bold mb-0 mt-1" style={{ color: 'var(--rb-navy)' }}>
                Circular Material Recovery &amp; Exchange Control Center
              </h2>
            </div>
            <div className="d-flex flex-wrap gap-2">
              <Link to="/app/assess" className="btn btn-navy btn-sm px-3 py-2 d-inline-flex align-items-center gap-2">
                <ScanSearch size={16} /> Scan New Material
              </Link>
              <Link to="/app/marketplace" className="btn btn-outline-navy btn-sm px-3 py-2 d-inline-flex align-items-center gap-2">
                <Store size={16} /> Browse Exchange
              </Link>
            </div>
          </div>

          {/* KPI Cards */}
          <div className="row g-3">
            {(data?.kpis || []).map((kpi, idx) => (
              <div key={kpi.label} className="col-sm-6 col-xl-3">
                <KpiCard
                  label={kpi.label}
                  value={kpi.value}
                  sub={kpi.sub}
                  tone={kpi.tone}
                  icon={KPI_ICONS[idx % KPI_ICONS.length]}
                />
              </div>
            ))}
          </div>

          {/* Charts Row */}
          <div className="row g-3">
            <div className="col-lg-8">
              <div className="rb-card p-4 h-100">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <div>
                    <h3 className="h6 fw-bold mb-0" style={{ color: 'var(--rb-navy)' }}>
                      Monthly Surplus Assessed vs. Recovered Value
                    </h3>
                    <div className="small text-muted">6-month circular recovery financial volume</div>
                  </div>
                  <span className="rb-pill rb-pill-green">Live Portfolio</span>
                </div>
                <RecoveryTrendChart data={data?.monthlyTrend || []} />
              </div>
            </div>

            <div className="col-lg-4">
              <div className="rb-card p-4 h-100">
                <h3 className="h6 fw-bold mb-1" style={{ color: 'var(--rb-navy)' }}>
                  Value by Material Category
                </h3>
                <div className="small text-muted mb-3">Distribution of assessed inventory</div>
                <CategoryDoughnutChart data={data?.categoryBreakdown || []} />
              </div>
            </div>
          </div>

          {/* Recent Lots & Active Exchanges */}
          <div className="row g-3">
            <div className="col-xl-7">
              <div className="rb-card overflow-hidden h-100">
                <div className="p-3 px-4 border-bottom d-flex justify-content-between align-items-center">
                  <h3 className="h6 fw-bold mb-0" style={{ color: 'var(--rb-navy)' }}>
                    Recently Assessed Material Lots
                  </h3>
                  <Link to="/app/marketplace" className="small text-decoration-none fw-semibold d-inline-flex align-items-center gap-1" style={{ color: 'var(--rb-navy)' }}>
                    View Marketplace <ArrowRight size={14} />
                  </Link>
                </div>
                <div className="table-responsive">
                  <table className="table table-saas mb-0">
                    <thead>
                      <tr>
                        <th>Material / SKU</th>
                        <th>Qty</th>
                        <th>AI Score</th>
                        <th>Est. Value</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(data?.recentListings || []).map((item) => (
                        <tr key={item._id}>
                          <td>
                            <div className="fw-semibold text-dark text-truncate" style={{ maxWidth: 230 }}>
                              {item.title}
                            </div>
                            <div className="font-mono small text-muted">{item.sku} · {item.city}</div>
                          </td>
                          <td className="text-nowrap">
                            {item.availableQuantity} {item.unit}
                          </td>
                          <td>
                            <span className="fw-bold" style={{ color: 'var(--rb-navy)' }}>
                              {item.aiAssessment?.reusabilityScore}
                            </span>
                            <span className="small text-muted">/100</span>
                          </td>
                          <td className="fw-semibold">${Number(item.aiAssessment?.predictedTotalValue || 0).toLocaleString()}</td>
                          <td>
                            <StatusBadge value={item.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="col-xl-5">
              <div className="rb-card overflow-hidden h-100">
                <div className="p-3 px-4 border-bottom d-flex justify-content-between align-items-center">
                  <h3 className="h6 fw-bold mb-0" style={{ color: 'var(--rb-navy)' }}>
                    Active Exchange Transactions
                  </h3>
                  <Link to="/app/exchanges" className="small text-decoration-none fw-semibold d-inline-flex align-items-center gap-1" style={{ color: 'var(--rb-navy)' }}>
                    Manage Orders <ArrowRight size={14} />
                  </Link>
                </div>
                <div className="p-3 d-flex flex-column gap-2">
                  {(data?.recentExchanges || []).length === 0 ? (
                    <div className="text-muted small py-4 text-center">No exchange orders yet.</div>
                  ) : (
                    data.recentExchanges.map((ex) => (
                      <div key={ex._id} className="border rounded-3 p-3 bg-light bg-opacity-50">
                        <div className="d-flex justify-content-between align-items-start gap-2 mb-1">
                          <span className="font-mono small fw-semibold" style={{ color: 'var(--rb-navy)' }}>
                            {ex.referenceCode}
                          </span>
                          <StatusBadge value={ex.status} />
                        </div>
                        <div className="fw-semibold small text-dark text-truncate">{ex.listingTitle}</div>
                        <div className="d-flex justify-content-between small text-muted mt-1">
                          <span>
                            {ex.requestedQuantity} {ex.unit} → {ex.destinationProject}
                          </span>
                          <span className="fw-semibold text-dark">${Number(ex.totalAmount).toLocaleString()}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
