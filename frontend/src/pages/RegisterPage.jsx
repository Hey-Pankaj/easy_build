import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import Logo from '../components/Common/Logo';
import { useAuth } from '../context/AuthContext';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'supplier',
    companyName: '',
    location: '',
    licenseNumber: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await register(form);
      navigate('/app/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-vh-100 d-flex align-items-center py-5" style={{ background: 'var(--rb-bg)' }}>
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-md-8 col-lg-6">
            <div className="rb-card p-4 p-lg-5 bg-white">
              <div className="mb-4">
                <Link to="/" className="text-decoration-none">
                  <Logo size={32} />
                </Link>
              </div>
              <h1 className="h4 fw-bold mb-1" style={{ color: 'var(--rb-navy)' }}>
                Register your construction organization
              </h1>
              <p className="small text-muted mb-4">
                Join the circular construction resource network as a Surplus Supplier, Material Buyer, or Project Manager.
              </p>

              {error && <div className="alert alert-danger py-2 small">{error}</div>}

              <form onSubmit={handleSubmit}>
                <div className="row g-3">
                  <div className="col-sm-6">
                    <label className="form-label small fw-semibold">Full Name</label>
                    <input
                      type="text"
                      name="name"
                      className="form-control"
                      placeholder="Jordan Patel"
                      value={form.name}
                      onChange={handleChange}
                      required
                    />
                  </div>
                  <div className="col-sm-6">
                    <label className="form-label small fw-semibold">Account Role</label>
                    <select
                      name="role"
                      className="form-select"
                      value={form.role}
                      onChange={handleChange}
                    >
                      <option value="supplier">Surplus Material Supplier</option>
                      <option value="buyer">Material Buyer / Contractor</option>
                      <option value="manager">Project Manager / Auditor</option>
                    </select>
                  </div>
                  <div className="col-12">
                    <label className="form-label small fw-semibold">Company / Organization Name</label>
                    <input
                      type="text"
                      name="companyName"
                      className="form-control"
                      placeholder="Skyline Civil Engineering Pvt Ltd"
                      value={form.companyName}
                      onChange={handleChange}
                      required
                    />
                  </div>
                  <div className="col-sm-6">
                    <label className="form-label small fw-semibold">Primary City / Hub</label>
                    <input
                      type="text"
                      name="location"
                      className="form-control"
                      placeholder="Austin, TX"
                      value={form.location}
                      onChange={handleChange}
                    />
                  </div>
                  <div className="col-sm-6">
                    <label className="form-label small fw-semibold">Contractor / LEED License ID</label>
                    <input
                      type="text"
                      name="licenseNumber"
                      className="form-control"
                      placeholder="GC-2026-4410"
                      value={form.licenseNumber}
                      onChange={handleChange}
                    />
                  </div>
                  <div className="col-12">
                    <label className="form-label small fw-semibold">Work Email</label>
                    <input
                      type="email"
                      name="email"
                      className="form-control"
                      placeholder="engineer@company.com"
                      value={form.email}
                      onChange={handleChange}
                      required
                    />
                  </div>
                  <div className="col-12">
                    <label className="form-label small fw-semibold">Password (min. 6 characters)</label>
                    <input
                      type="password"
                      name="password"
                      className="form-control"
                      placeholder="Create a secure password"
                      value={form.password}
                      onChange={handleChange}
                      minLength={6}
                      required
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="btn btn-navy w-100 py-2 mt-4 d-flex align-items-center justify-content-center gap-2"
                >
                  {submitting ? 'Creating Account...' : 'Create Workspace Account'}
                  <ArrowRight size={16} />
                </button>
              </form>

              <div className="text-center mt-4 small text-muted">
                Already registered?{' '}
                <Link to="/login" className="fw-semibold text-decoration-none" style={{ color: 'var(--rb-navy)' }}>
                  Sign in here
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
