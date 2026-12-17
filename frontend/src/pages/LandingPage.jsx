import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Camera,
  Cpu,
  ShieldCheck,
  ArrowLeftRight,
  Leaf,
  TrendingDown,
  DollarSign,
  Building2,
  CheckCircle2,
  ArrowRight,
  Layers,
} from 'lucide-react';
import Logo from '../components/Common/Logo';
import ProgressMetricBar from '../components/Common/ProgressMetricBar';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function LandingPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    tonsDiverted: 265,
    recoveryValueUsd: 78400,
    co2AvoidedTons: 44.8,
    avgCostSavingsPct: 36,
    activeListings: 5,
    partnerCompanies: 3,
  });

  useEffect(() => {
    api
      .get('/analytics/public')
      .then((res) => {
        if (res.data?.stats) {
          setStats((prev) => ({
            ...prev,
            ...res.data.stats,
            tonsDiverted: res.data.stats.tonsDiverted || prev.tonsDiverted,
            recoveryValueUsd: res.data.stats.recoveryValueUsd || prev.recoveryValueUsd,
            co2AvoidedTons: res.data.stats.co2AvoidedTons || prev.co2AvoidedTons,
          }));
        }
      })
      .catch(() => {});
  }, []);

  const steps = [
    {
      num: '01',
      icon: Camera,
      title: 'Capture & Detect Surplus',
      desc: 'Site engineers upload photos of leftover steel, bricks, timber, or MEP piping. Our OpenCV & YOLO adapter extracts regions and inspects surface wear and oxidation.',
    },
    {
      num: '02',
      icon: Cpu,
      title: 'AI Reusability & Price Valuation',
      desc: 'A trained Scikit-learn Random Forest regressor grades structural reusability (Grade A/B/C) and predicts fair market recovery pricing against virgin benchmarks.',
    },
    {
      num: '03',
      icon: ShieldCheck,
      title: 'Project Manager Sign-Off',
      desc: 'Quality managers review AI inspection bounding boxes, verify structural tolerances, and certify lots for safe cross-project deployment.',
    },
    {
      num: '04',
      icon: ArrowLeftRight,
      title: 'Match & Exchange Locally',
      desc: 'Contractors claim verified nearby materials at 30–50% savings, schedule site pickup, and generate automated CO₂ diversion audit logs.',
    },
  ];

  const benefits = [
    {
      icon: TrendingDown,
      tone: 'green',
      title: 'Lower Procurement Costs',
      desc: 'Source structural-grade surplus steel, masonry, and formwork at 30–48% below new supplier pricing without lead-time bottlenecks.',
    },
    {
      icon: DollarSign,
      tone: 'navy',
      title: 'Monetize Idle Site Surplus',
      desc: 'Turn leftover project inventory and demolition salvage into recoverable revenue instead of paying landfill haulage and tipping fees.',
    },
    {
      icon: Leaf,
      tone: 'green',
      title: 'Quantified ESG & LEED Impact',
      desc: 'Automatically track embodied carbon (tCO₂e) avoided and landfill tonnage diverted across every construction site for compliance audits.',
    },
    {
      icon: Building2,
      tone: 'orange',
      title: 'Standardized QA Workflow',
      desc: 'Combine computer-vision surface diagnostics with Project Manager gatekeeping so buyers know exact condition grades before pickup.',
    },
  ];

  return (
    <div style={{ background: '#FFFFFF', color: 'var(--rb-text)' }}>
      {/* Top Navbar */}
      <header className="border-bottom bg-white sticky-top">
        <div className="container py-3 d-flex align-items-center justify-content-between">
          <Link to="/" className="text-decoration-none">
            <Logo size={34} />
          </Link>
          <nav className="d-none d-md-flex align-items-center gap-4 small fw-medium">
            <a href="#how-it-works" className="text-decoration-none text-secondary">
              How It Works
            </a>
            <a href="#metrics" className="text-decoration-none text-secondary">
              Key Metrics
            </a>
            <a href="#benefits" className="text-decoration-none text-secondary">
              Benefits
            </a>
          </nav>
          <div className="d-flex align-items-center gap-2">
            {user ? (
              <Link to="/app/dashboard" className="btn btn-navy btn-sm px-3 py-2">
                Open Dashboard <ArrowRight size={15} className="ms-1" />
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn btn-outline-navy btn-sm px-3 py-2">
                  Sign In
                </Link>
                <Link to="/register" className="btn btn-navy btn-sm px-3 py-2">
                  Register Company
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-5" style={{ background: '#F4F6F9', borderBottom: '1px solid #E2E8F0' }}>
        <div className="container py-lg-4">
          <div className="row align-items-center g-5">
            <div className="col-lg-6">
              <div className="rb-pill rb-pill-green mb-3">
                <Layers size={14} /> AI-Powered Circular Construction Exchange
              </div>
              <h1
                className="fw-bold mb-3"
                style={{
                  fontSize: 'clamp(2rem, 3.8vw, 2.95rem)',
                  lineHeight: 1.14,
                  letterSpacing: '-0.03em',
                  color: 'var(--rb-navy)',
                }}
              >
                Assess, Value &amp; Exchange Surplus Construction Materials.
              </h1>
              <p className="lead mb-4" style={{ fontSize: '1.08rem', color: '#475569' }}>
                ReclaimBuild uses computer vision (OpenCV &amp; YOLO integration) and Scikit-learn
                predictive pricing to inspect leftover structural materials, certify reusability
                grades, and connect surplus sites with nearby buyers.
              </p>

              <div className="d-flex flex-wrap gap-3 mb-4">
                <Link
                  to={user ? '/app/assess' : '/register'}
                  className="btn btn-navy px-4 py-2 d-inline-flex align-items-center gap-2"
                >
                  {user ? 'Launch AI Material Scanner' : 'Create Company Account'}
                  <ArrowRight size={17} />
                </Link>
                <Link to="/login" className="btn btn-outline-navy px-4 py-2">
                  Explore Demo Workspaces
                </Link>
              </div>

              <div className="d-flex flex-wrap gap-4 small text-muted">
                <span className="d-inline-flex align-items-center gap-1">
                  <CheckCircle2 size={15} className="text-success" /> OpenCV + YOLO Surface Inspection
                </span>
                <span className="d-inline-flex align-items-center gap-1">
                  <CheckCircle2 size={15} className="text-success" /> Scikit-learn Value Prediction
                </span>
                <span className="d-inline-flex align-items-center gap-1">
                  <CheckCircle2 size={15} className="text-success" /> Multi-Role PM Governance
                </span>
              </div>
            </div>

            {/* Hero Diagnostic Preview Card */}
            <div className="col-lg-6">
              <div className="rb-card p-4">
                <div className="d-flex justify-content-between align-items-center pb-3 mb-3 border-bottom">
                  <div>
                    <div className="small text-muted fw-semibold text-uppercase">
                      Live Inspection Snapshot
                    </div>
                    <div className="fw-bold" style={{ color: 'var(--rb-navy)' }}>
                      W12x40 Structural Steel I-Beams · 14 Tons
                    </div>
                  </div>
                  <span className="rb-pill rb-pill-green">Grade A · 86.2 / 100</span>
                </div>

                <div className="row g-3 mb-3">
                  <div className="col-6">
                    <div className="p-3 rounded-3" style={{ background: '#F8FAFC', border: '1px solid #E2E8F0' }}>
                      <div className="small text-muted">Predicted Recovery Value</div>
                      <div className="h4 fw-bold mb-0 mt-1" style={{ color: 'var(--rb-navy)' }}>
                        $10,465
                      </div>
                      <div className="small text-success fw-medium mt-1">35% savings vs. virgin</div>
                    </div>
                  </div>
                  <div className="col-6">
                    <div className="p-3 rounded-3" style={{ background: '#ECFDF5', border: '1px solid #A7F3D0' }}>
                      <div className="small" style={{ color: '#065F46' }}>Embodied Carbon Saved</div>
                      <div className="h4 fw-bold mb-0 mt-1" style={{ color: '#047857' }}>
                        23.8 tCO₂e
                      </div>
                      <div className="small mt-1" style={{ color: '#065F46' }}>Diverted from scrap/landfill</div>
                    </div>
                  </div>
                </div>

                <div className="p-3 rounded-3" style={{ background: '#F8FAFC', border: '1px solid #E2E8F0' }}>
                  <ProgressMetricBar
                    label="Structural Integrity (OpenCV)"
                    valueText="88.4%"
                    percent={88}
                    variant="success"
                    height={7}
                    className="mb-2"
                  />
                  <ProgressMetricBar
                    label="Surface Oxidation / Wear"
                    valueText="9.2% (Low)"
                    percent={9}
                    variant="warning"
                    height={7}
                    valueClass="text-warning"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Key Statistics Bar */}
      <section id="metrics" className="py-5 border-bottom bg-white">
        <div className="container">
          <div className="row g-4 text-center text-md-start">
            <div className="col-6 col-lg-3">
              <div className="rb-card rb-kpi-accent-green p-4 h-100">
                <div className="small text-muted fw-semibold text-uppercase">Materials Diverted</div>
                <div className="display-6 fw-bold mt-1" style={{ color: 'var(--rb-navy)' }}>
                  {stats.tonsDiverted} <span className="fs-5 text-muted">tons</span>
                </div>
                <div className="small text-success mt-1">Verified site recovery</div>
              </div>
            </div>
            <div className="col-6 col-lg-3">
              <div className="rb-card rb-kpi-accent-navy p-4 h-100">
                <div className="small text-muted fw-semibold text-uppercase">Recovery Valuation</div>
                <div className="display-6 fw-bold mt-1" style={{ color: 'var(--rb-navy)' }}>
                  ${Number(stats.recoveryValueUsd).toLocaleString()}
                </div>
                <div className="small text-muted mt-1">Circulating marketplace lots</div>
              </div>
            </div>
            <div className="col-6 col-lg-3">
              <div className="rb-card rb-kpi-accent-green p-4 h-100">
                <div className="small text-muted fw-semibold text-uppercase">CO₂e Offset</div>
                <div className="display-6 fw-bold mt-1" style={{ color: 'var(--rb-green-dark)' }}>
                  {stats.co2AvoidedTons} <span className="fs-5">t</span>
                </div>
                <div className="small text-muted mt-1">Embodied emissions saved</div>
              </div>
            </div>
            <div className="col-6 col-lg-3">
              <div className="rb-card rb-kpi-accent-orange p-4 h-100">
                <div className="small text-muted fw-semibold text-uppercase">Buyer Cost Savings</div>
                <div className="display-6 fw-bold mt-1" style={{ color: 'var(--rb-navy)' }}>
                  {stats.avgCostSavingsPct}%
                </div>
                <div className="small text-warning fw-medium mt-1">Average discount vs. new</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-5" style={{ background: '#F4F6F9' }}>
        <div className="container py-3">
          <div className="text-center mb-5">
            <div className="small fw-bold text-uppercase mb-1" style={{ color: 'var(--rb-green-dark)', letterSpacing: '0.06em' }}>
              Platform Workflow
            </div>
            <h2 className="h2 fw-bold" style={{ color: 'var(--rb-navy)' }}>
              How ReclaimBuild Works
            </h2>
            <p className="text-muted mx-auto" style={{ maxWidth: 620 }}>
              From site leftover identification to verified cross-project delivery in four structured steps.
            </p>
          </div>

          <div className="row g-4">
            {steps.map((s) => {
              const Icon = s.icon;
              return (
                <div key={s.num} className="col-md-6 col-lg-3">
                  <div className="rb-card p-4 h-100 d-flex flex-column">
                    <div className="d-flex justify-content-between align-items-center mb-3">
                      <div
                        className="rounded-3 d-flex align-items-center justify-content-center"
                        style={{ width: 44, height: 44, background: 'var(--rb-navy-soft)', color: 'var(--rb-navy)' }}
                      >
                        <Icon size={21} />
                      </div>
                      <span className="font-mono fw-bold" style={{ color: '#94A3B8' }}>
                        {s.num}
                      </span>
                    </div>
                    <h3 className="h6 fw-bold mb-2" style={{ color: 'var(--rb-navy)' }}>
                      {s.title}
                    </h3>
                    <p className="small text-muted mb-0">{s.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section id="benefits" className="py-5 bg-white border-top">
        <div className="container py-3">
          <div className="row align-items-end mb-4">
            <div className="col-lg-7">
              <div className="small fw-bold text-uppercase mb-1" style={{ color: 'var(--rb-green-dark)', letterSpacing: '0.06em' }}>
                Why Circular Construction
              </div>
              <h2 className="h2 fw-bold mb-0" style={{ color: 'var(--rb-navy)' }}>
                Built for Suppliers, Buyers, Project Managers &amp; Regulators
              </h2>
            </div>
            <div className="col-lg-5 text-lg-end mt-3 mt-lg-0">
              <Link to="/register" className="btn btn-emerald px-4 py-2">
                Start Recovering Materials
              </Link>
            </div>
          </div>

          <div className="row g-4">
            {benefits.map((b) => {
              const Icon = b.icon;
              const bg =
                b.tone === 'green'
                  ? 'var(--rb-green-soft)'
                  : b.tone === 'orange'
                  ? 'var(--rb-orange-soft)'
                  : 'var(--rb-navy-soft)';
              const fg =
                b.tone === 'green'
                  ? 'var(--rb-green-dark)'
                  : b.tone === 'orange'
                  ? 'var(--rb-orange-dark)'
                  : 'var(--rb-navy)';

              return (
                <div key={b.title} className="col-md-6">
                  <div className="rb-card p-4 h-100 d-flex gap-3">
                    <div
                      className="rounded-3 d-flex align-items-center justify-content-center flex-shrink-0"
                      style={{ width: 48, height: 48, background: bg, color: fg }}
                    >
                      <Icon size={22} />
                    </div>
                    <div>
                      <h3 className="h6 fw-bold mb-1" style={{ color: 'var(--rb-navy)' }}>
                        {b.title}
                      </h3>
                      <p className="small text-muted mb-0">{b.desc}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-4 text-white" style={{ background: 'var(--rb-navy)' }}>
        <div className="container d-flex flex-column flex-md-row justify-content-between align-items-center gap-3">
          <Logo light size={30} />
          <div className="small text-secondary text-center">
            AI-Powered Construction Material Recovery, Reusability Assessment &amp; Resource Exchange Management System
          </div>
          <div className="d-flex gap-3 small">
            <Link to="/login" className="text-light text-decoration-none">
              Login
            </Link>
            <Link to="/register" className="text-info text-decoration-none">
              Register
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
