import React, { useEffect, useState } from 'react';
import { RefreshCw, ShieldCheck, Database, Cpu, Plus } from 'lucide-react';
import AppLayout from '../components/Layout/AppLayout';
import StatusBadge from '../components/Common/StatusBadge';
import api from '../services/api';

export default function AdminPage() {
  const [users, setUsers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [health, setHealth] = useState(null);
  const [retraining, setRetraining] = useState(false);
  const [msg, setMsg] = useState('');

  const [catForm, setCatForm] = useState({
    slug: '',
    name: '',
    defaultUnit: 'units',
    virginUnitPrice: '',
    co2KgPerUnit: '',
  });

  const loadAdminData = async () => {
    const [uRes, cRes, hRes] = await Promise.all([
      api.get('/admin/users'),
      api.get('/materials/categories'),
      api.get('/admin/health'),
    ]);
    setUsers(uRes.data.users || []);
    setCategories(cRes.data.categories || []);
    setHealth(hRes.data);
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  const toggleUserActive = async (userObj) => {
    await api.patch(`/admin/users/${userObj.id}`, { active: !userObj.active });
    loadAdminData();
  };

  const handleRetrain = async () => {
    setRetraining(true);
    setMsg('');
    try {
      const { data } = await api.post('/ai/retrain');
      setMsg(`Scikit-learn model retrained cleanly! R² = ${data.metrics.r2_score}, MAE = ${data.metrics.mae_ratio}`);
      await loadAdminData();
    } finally {
      setRetraining(false);
    }
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    await api.post('/admin/categories', catForm);
    setCatForm({ slug: '', name: '', defaultUnit: 'units', virginUnitPrice: '', co2KgPerUnit: '' });
    loadAdminData();
  };

  return (
    <AppLayout title="Platform Administration & AI Engine Ops">
      <div className="d-flex flex-column gap-4">
        {msg && <div className="alert alert-success py-2 small mb-0">{msg}</div>}

        {/* Infrastructure Health Strip */}
        <div className="row g-3">
          <div className="col-md-4">
            <div className="rb-card p-3 h-100 d-flex align-items-center gap-3">
              <div className="p-2 rounded-3" style={{ background: 'var(--rb-navy-soft)', color: 'var(--rb-navy)' }}>
                <Database size={22} />
              </div>
              <div>
                <div className="small text-muted">MongoDB Connection</div>
                <div className="fw-bold font-mono small" style={{ color: 'var(--rb-navy)' }}>
                  {health?.database?.mode || 'checking...'}
                </div>
                <div className="small text-muted">
                  {health?.counts?.listings || 0} listings · {health?.counts?.exchanges || 0} orders
                </div>
              </div>
            </div>
          </div>

          <div className="col-md-4">
            <div className="rb-card p-3 h-100 d-flex align-items-center gap-3">
              <div className="p-2 rounded-3" style={{ background: 'var(--rb-green-soft)', color: 'var(--rb-green-dark)' }}>
                <Cpu size={22} />
              </div>
              <div>
                <div className="small text-muted">Python CV &amp; Scikit-learn</div>
                <div className="fw-bold small" style={{ color: 'var(--rb-navy)' }}>
                  R² {health?.aiEngine?.metrics?.r2_score || '0.889'} · {health?.aiEngine?.engine_mode || 'opencv_roi'}
                </div>
                <div className="small text-muted">{health?.counts?.assessments || 0} total AI inspections</div>
              </div>
            </div>
          </div>

          <div className="col-md-4">
            <div className="rb-card p-3 h-100 d-flex justify-content-between align-items-center">
              <div>
                <div className="small text-muted">Model Lifecycle</div>
                <div className="fw-bold small" style={{ color: 'var(--rb-navy)' }}>
                  Retrain Price Regressor
                </div>
              </div>
              <button
                type="button"
                disabled={retraining}
                onClick={handleRetrain}
                className="btn btn-navy btn-sm d-inline-flex align-items-center gap-2"
              >
                <RefreshCw size={14} /> {retraining ? 'Training...' : 'Retrain AI'}
              </button>
            </div>
          </div>
        </div>

        {/* User Accounts */}
        <div className="rb-card overflow-hidden">
          <div className="p-3 px-4 border-bottom d-flex align-items-center gap-2">
            <ShieldCheck size={18} style={{ color: 'var(--rb-navy)' }} />
            <h2 className="h6 fw-bold mb-0" style={{ color: 'var(--rb-navy)' }}>
              Registered Organizations &amp; Accounts ({users.length})
            </h2>
          </div>
          <div className="table-responsive">
            <table className="table table-saas mb-0">
              <thead>
                <tr>
                  <th>Name &amp; Email</th>
                  <th>Organization</th>
                  <th>Role</th>
                  <th>Location</th>
                  <th>Status</th>
                  <th className="text-end">Action</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <div className="fw-semibold text-dark">{u.name}</div>
                      <div className="font-mono small text-muted">{u.email}</div>
                    </td>
                    <td>{u.companyName}</td>
                    <td>
                      <StatusBadge value={u.role} />
                    </td>
                    <td>{u.location}</td>
                    <td>
                      <span className={`rb-pill ${u.active ? 'rb-pill-green' : 'rb-pill-red'}`}>
                        {u.active ? 'Active' : 'Suspended'}
                      </span>
                    </td>
                    <td className="text-end">
                      {u.role !== 'admin' && (
                        <button
                          type="button"
                          onClick={() => toggleUserActive(u)}
                          className={`btn btn-sm ${u.active ? 'btn-outline-danger' : 'btn-emerald'}`}
                        >
                          {u.active ? 'Suspend' : 'Activate'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Material Categories Benchmark */}
        <div className="rb-card p-4">
          <h3 className="h6 fw-bold mb-3" style={{ color: 'var(--rb-navy)' }}>
            Material Benchmarks &amp; Carbon Emission Factors
          </h3>
          <form onSubmit={handleAddCategory} className="row g-2 mb-3">
            <div className="col-sm-2">
              <input
                type="text"
                className="form-control form-control-sm"
                placeholder="slug (e.g. copper)"
                value={catForm.slug}
                onChange={(e) => setCatForm({ ...catForm, slug: e.target.value })}
                required
              />
            </div>
            <div className="col-sm-3">
              <input
                type="text"
                className="form-control form-control-sm"
                placeholder="Display Name"
                value={catForm.name}
                onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
                required
              />
            </div>
            <div className="col-sm-2">
              <input
                type="text"
                className="form-control form-control-sm"
                placeholder="Unit (tons)"
                value={catForm.defaultUnit}
                onChange={(e) => setCatForm({ ...catForm, defaultUnit: e.target.value })}
                required
              />
            </div>
            <div className="col-sm-2">
              <input
                type="number"
                step="0.01"
                className="form-control form-control-sm"
                placeholder="Virgin $/unit"
                value={catForm.virginUnitPrice}
                onChange={(e) => setCatForm({ ...catForm, virginUnitPrice: e.target.value })}
                required
              />
            </div>
            <div className="col-sm-2">
              <input
                type="number"
                step="0.1"
                className="form-control form-control-sm"
                placeholder="CO2 kg/unit"
                value={catForm.co2KgPerUnit}
                onChange={(e) => setCatForm({ ...catForm, co2KgPerUnit: e.target.value })}
                required
              />
            </div>
            <div className="col-sm-1">
              <button type="submit" className="btn btn-navy btn-sm w-100" title="Save benchmark">
                <Plus size={15} />
              </button>
            </div>
          </form>

          <div className="table-responsive">
            <table className="table table-saas mb-0">
              <thead>
                <tr>
                  <th>Slug</th>
                  <th>Category Name</th>
                  <th>Unit</th>
                  <th>Virgin Price</th>
                  <th>CO₂ Factor</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((c) => (
                  <tr key={c._id}>
                    <td className="font-mono small">{c.slug}</td>
                    <td className="fw-semibold">{c.name}</td>
                    <td>{c.defaultUnit}</td>
                    <td>${c.virginUnitPrice}</td>
                    <td>{c.co2KgPerUnit} kgCO₂e</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
