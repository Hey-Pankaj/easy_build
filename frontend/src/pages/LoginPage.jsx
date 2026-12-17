import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, Mail, ArrowRight, UserCheck } from 'lucide-react';
import Logo from '../components/Common/Logo';
import StatusBadge from '../components/Common/StatusBadge';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [demoAccounts, setDemoAccounts] = useState([]);

  useEffect(() => {
    api
      .get('/auth/demo-accounts')
      .then((res) => setDemoAccounts(res.data?.accounts || []))
      .catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email, password);
      navigate('/app/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Unable to sign in. Please verify your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const quickDemoLogin = async (demoEmail) => {
    setError('');
    setEmail(demoEmail);
    setPassword('Demo@123');
    setSubmitting(true);
    try {
      await login(demoEmail, 'Demo@123');
      navigate('/app/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Demo sign-in failed.');
      setSubmitting(false);
    }
  };

  return (
    <div className="min-vh-100 d-flex align-items-center py-5" style={{ background: 'var(--rb-bg)' }}>
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-lg-10 col-xl-9">
            <div className="rb-card overflow-hidden">
              <div className="row g-0">
                {/* Left Login Form */}
                <div className="col-md-7 p-4 p-lg-5 bg-white">
                  <div className="mb-4">
                    <Link to="/" className="text-decoration-none">
                      <Logo size={32} />
                    </Link>
                  </div>
                  <h1 className="h4 fw-bold mb-1" style={{ color: 'var(--rb-navy)' }}>
                    Sign in to your workspace
                  </h1>
                  <p className="small text-muted mb-4">
                    Access AI material diagnostics, exchange marketplace, and site recovery dashboards.
                  </p>

                  {error && (
                    <div className="alert alert-danger py-2 small" role="alert">
                      {error}
                    </div>
                  )}

                  <form onSubmit={handleSubmit}>
                    <div className="mb-3">
                      <label className="form-label small fw-semibold">Work Email</label>
                      <div className="input-group">
                        <span className="input-group-text bg-light">
                          <Mail size={16} className="text-muted" />
                        </span>
                        <input
                          type="email"
                          className="form-control"
                          placeholder="name@company.com"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          required
                        />
                      </div>
                    </div>

                    <div className="mb-4">
                      <label className="form-label small fw-semibold">Password</label>
                      <div className="input-group">
                        <span className="input-group-text bg-light">
                          <Lock size={16} className="text-muted" />
                        </span>
                        <input
                          type="password"
                          className="form-control"
                          placeholder="Enter your password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          required
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="btn btn-navy w-100 py-2 d-flex align-items-center justify-content-center gap-2"
                    >
                      {submitting ? 'Signing in...' : 'Sign In'}
                      <ArrowRight size={16} />
                    </button>
                  </form>

                  <div className="text-center mt-4 small text-muted">
                    New construction firm?{' '}
                    <Link to="/register" className="fw-semibold text-decoration-none" style={{ color: 'var(--rb-navy)' }}>
                      Register your account
                    </Link>
                  </div>
                </div>

                {/* Right Demo Account Switcher */}
                <div className="col-md-5 p-4 p-lg-5 text-white d-flex flex-column justify-content-between" style={{ background: 'var(--rb-navy)' }}>
                  <div>
                    <div className="d-inline-flex align-items-center gap-2 small fw-semibold text-info mb-2">
                      <UserCheck size={16} /> Instant Role Demo Access
                    </div>
                    <h2 className="h5 fw-bold mb-2">Test Any Platform Role</h2>
                    <p className="small mb-4" style={{ color: '#CBD5E1' }}>
                      Click any seeded account below to sign in immediately with password{' '}
                      <code className="text-warning">Demo@123</code>.
                    </p>

                    <div className="d-flex flex-column gap-2">
                      {demoAccounts.map((acc) => (
                        <button
                          key={acc.email}
                          type="button"
                          disabled={submitting}
                          onClick={() => quickDemoLogin(acc.email)}
                          className="btn text-start p-3 rounded-3"
                          style={{
                            background: 'rgba(255,255,255,0.08)',
                            border: '1px solid rgba(255,255,255,0.14)',
                            color: '#FFFFFF',
                          }}
                        >
                          <div className="d-flex justify-content-between align-items-center mb-1">
                            <span className="fw-semibold small">{acc.companyName}</span>
                            <StatusBadge value={acc.role} />
                          </div>
                          <div className="font-mono" style={{ fontSize: '0.75rem', color: '#CBD5E1' }}>
                            {acc.email}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-top border-secondary border-opacity-25 small" style={{ color: '#94A3B8' }}>
                    Secured with JWT + bcryptjs authentication &amp; role-based access control.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
