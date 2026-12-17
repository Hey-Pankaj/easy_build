import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  UploadCloud,
  Cpu,
  CheckCircle2,
  Sparkles,
  Image as ImageIcon,
  Leaf,
  AlertCircle,
  Send,
} from 'lucide-react';
import AppLayout from '../components/Layout/AppLayout';
import StatusBadge from '../components/Common/StatusBadge';
import ImageInspectToggle from '../components/Common/ImageInspectToggle';
import ProgressMetricBar from '../components/Common/ProgressMetricBar';
import { useAuth } from '../context/AuthContext';
import api, { resolveAssetUrl } from '../services/api';

export default function MaterialAssessPage() {
  const { user } = useAuth();
  const [categories, setCategories] = useState([]);
  const [samples, setSamples] = useState([]);

  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [selectedSampleKey, setSelectedSampleKey] = useState('');

  const [form, setForm] = useState({
    category: 'structural_steel',
    quantity: 12,
    virginUnitPrice: 1150,
    ageYears: 1.5,
    exposureLevel: 'outdoor_tarped',
    regionalDemandIndex: 1.05,
  });

  const [assessing, setAssessing] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  // Publish state
  const [publishForm, setPublishForm] = useState({
    title: '',
    siteName: '',
    city: user?.location || 'Austin',
    askingUnitPrice: '',
    conditionNotes: '',
  });
  const [publishing, setPublishing] = useState(false);
  const [publishedListing, setPublishedListing] = useState(null);

  useEffect(() => {
    Promise.all([api.get('/materials/categories'), api.get('/ai/samples')])
      .then(([catRes, sampRes]) => {
        setCategories(catRes.data?.categories || []);
        setSamples(sampRes.data?.samples || []);
      })
      .catch(() => {});
  }, []);

  const handleCategoryChange = (slug) => {
    const cat = categories.find((c) => c.slug === slug);
    setForm((prev) => ({
      ...prev,
      category: slug,
      virginUnitPrice: cat ? cat.virginUnitPrice : prev.virginUnitPrice,
    }));
  };

  const handleFilePick = (file) => {
    if (!file) return;
    setSelectedFile(file);
    setSelectedSampleKey('');
    setPreviewUrl(URL.createObjectURL(file));
    setResult(null);
    setPublishedListing(null);
  };

  const handleSampleSelect = (sample) => {
    setSelectedFile(null);
    setSelectedSampleKey(sample.key);
    setPreviewUrl(sample.imageUrl);
    const cat = categories.find((c) => c.slug === sample.category);
    setForm((prev) => ({
      ...prev,
      category: sample.category,
      quantity: sample.quantity,
      ageYears: sample.ageYears,
      exposureLevel: sample.exposureLevel,
      virginUnitPrice: cat ? cat.virginUnitPrice : prev.virginUnitPrice,
    }));
    setResult(null);
    setPublishedListing(null);
  };

  const handleAssess = async (e) => {
    e.preventDefault();
    setError('');
    setPublishedListing(null);
    if (!selectedFile && !selectedSampleKey) {
      setError('Please upload a material photo or pick one of the construction site sample photos.');
      return;
    }

    setAssessing(true);
    try {
      const fd = new FormData();
      if (selectedFile) fd.append('image', selectedFile);
      if (selectedSampleKey) fd.append('sampleKey', selectedSampleKey);
      fd.append('category', form.category);
      fd.append('quantity', form.quantity);
      fd.append('virginUnitPrice', form.virginUnitPrice);
      fd.append('ageYears', form.ageYears);
      fd.append('exposureLevel', form.exposureLevel);
      fd.append('regionalDemandIndex', form.regionalDemandIndex);

      const { data } = await api.post('/ai/assess', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setResult(data);
      setPublishForm({
        title: `${data.vision.detected_label} (${form.quantity} ${activeCat?.defaultUnit || 'units'})`,
        siteName: `${user?.companyName || 'Site'} Recovery Yard`,
        city: user?.location || 'Austin',
        askingUnitPrice: data.valuation.predicted_unit_price,
        conditionNotes: data.valuation.recommendation,
      });
    } catch (err) {
      setError(err.response?.data?.error || 'AI material assessment failed.');
    } finally {
      setAssessing(false);
    }
  };

  const handlePublish = async (e) => {
    e.preventDefault();
    if (!result) return;
    setPublishing(true);
    setError('');
    try {
      const payload = {
        title: publishForm.title,
        category: result.vision.detected_category,
        categoryLabel: result.vision.detected_label,
        siteName: publishForm.siteName,
        city: publishForm.city,
        quantity: Number(form.quantity),
        unit: activeCat?.defaultUnit || 'units',
        ageYears: Number(form.ageYears),
        exposureLevel: form.exposureLevel,
        conditionNotes: publishForm.conditionNotes,
        originalImageUrl: result.originalImageUrl,
        annotatedImageUrl: result.annotatedImageUrl,
        askingUnitPrice: Number(publishForm.askingUnitPrice),
        aiAssessment: {
          ...result.valuation,
          engineMode: result.vision.engine_mode,
          surfaceMetrics: result.vision.surface_metrics,
          detections: result.vision.detections,
        },
      };
      const { data } = await api.post('/materials', payload);
      setPublishedListing(data.material);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to publish material listing.');
    } finally {
      setPublishing(false);
    }
  };

  const activeCat = categories.find((c) => c.slug === form.category);

  return (
    <AppLayout title="AI Material Scanner & Reusability Assessment">
      <div className="row g-4">
        {/* Left Column: Upload & Parameters */}
        <div className="col-lg-5">
          <div className="rb-card p-4">
            <div className="d-flex align-items-center gap-2 mb-3">
              <Cpu size={20} style={{ color: 'var(--rb-navy)' }} />
              <h2 className="h6 fw-bold mb-0" style={{ color: 'var(--rb-navy)' }}>
                1. Upload Site Photo &amp; Specifications
              </h2>
            </div>

            {error && (
              <div className="alert alert-danger py-2 small d-flex align-items-center gap-2">
                <AlertCircle size={16} /> {error}
              </div>
            )}

            <form onSubmit={handleAssess}>
              <label className="rb-dropzone d-block mb-3">
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="d-none"
                  onChange={(e) => handleFilePick(e.target.files?.[0])}
                />
                {previewUrl ? (
                  <div>
                    <img
                      src={resolveAssetUrl(previewUrl)}
                      alt="Selected material preview"
                      className="img-fluid rounded-3 mb-2"
                      style={{ maxHeight: 190, objectFit: 'cover' }}
                    />
                    <div className="small fw-medium" style={{ color: 'var(--rb-navy)' }}>
                      {selectedFile ? selectedFile.name : 'Sample site image loaded'} · Click to replace
                    </div>
                  </div>
                ) : (
                  <div>
                    <UploadCloud size={32} className="mb-2" style={{ color: 'var(--rb-navy)' }} />
                    <div className="fw-semibold small" style={{ color: 'var(--rb-navy)' }}>
                      Click to upload leftover material photo
                    </div>
                    <div className="small text-muted">Supports JPG, PNG, WEBP (max 8MB)</div>
                  </div>
                )}
              </label>

              {/* Sample Quick-Test Strip */}
              <div className="mb-3">
                <div className="small fw-semibold text-muted mb-2 d-flex align-items-center gap-1">
                  <ImageIcon size={14} /> Or test instantly with site samples:
                </div>
                <div className="d-flex flex-wrap gap-2">
                  {samples.map((s) => (
                    <button
                      key={s.key}
                      type="button"
                      onClick={() => handleSampleSelect(s)}
                      className={`btn btn-sm ${
                        selectedSampleKey === s.key ? 'btn-navy' : 'btn-outline-secondary'
                      }`}
                      style={{ fontSize: '0.76rem' }}
                    >
                      {s.label.split(' ')[0]} {s.label.split(' ')[1]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="row g-3">
                <div className="col-12">
                  <label className="form-label small fw-semibold">Material Category</label>
                  <select
                    className="form-select"
                    value={form.category}
                    onChange={(e) => handleCategoryChange(e.target.value)}
                  >
                    <option value="">Auto-Detect via OpenCV / YOLO</option>
                    {categories.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.name} ({c.defaultUnit})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-6">
                  <label className="form-label small fw-semibold">
                    Quantity ({activeCat?.defaultUnit || 'units'})
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="1"
                    className="form-control"
                    value={form.quantity}
                    onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                    required
                  />
                </div>

                <div className="col-6">
                  <label className="form-label small fw-semibold">New Market Price ($/unit)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.1"
                    className="form-control"
                    value={form.virginUnitPrice}
                    onChange={(e) => setForm({ ...form, virginUnitPrice: e.target.value })}
                    required
                  />
                </div>

                <div className="col-6">
                  <label className="form-label small fw-semibold">Material Age (Years)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="25"
                    className="form-control"
                    value={form.ageYears}
                    onChange={(e) => setForm({ ...form, ageYears: e.target.value })}
                  />
                </div>

                <div className="col-6">
                  <label className="form-label small fw-semibold">Site Storage Exposure</label>
                  <select
                    className="form-select"
                    value={form.exposureLevel}
                    onChange={(e) => setForm({ ...form, exposureLevel: e.target.value })}
                  >
                    <option value="indoor_covered">Indoor / Covered</option>
                    <option value="outdoor_tarped">Outdoor Tarped</option>
                    <option value="outdoor_exposed">Outdoor Exposed</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={assessing}
                className="btn btn-navy w-100 py-2 mt-4 d-flex align-items-center justify-content-center gap-2"
              >
                <Sparkles size={17} />
                {assessing ? 'Running OpenCV & Scikit-learn Pipeline...' : 'Run AI Inspection & Valuation'}
              </button>
            </form>
          </div>
        </div>

        {/* Right Column: AI Results & Publish */}
        <div className="col-lg-7">
          {!result ? (
            <div className="rb-card p-5 text-center h-100 d-flex flex-column justify-content-center align-items-center">
              <div
                className="rounded-circle d-flex align-items-center justify-content-center mb-3"
                style={{ width: 64, height: 64, background: 'var(--rb-navy-soft)', color: 'var(--rb-navy)' }}
              >
                <Cpu size={30} />
              </div>
              <h3 className="h5 fw-bold" style={{ color: 'var(--rb-navy)' }}>
                Ready for Computer Vision &amp; ML Valuation
              </h3>
              <p className="small text-muted mb-0" style={{ maxWidth: 440 }}>
                Select a sample construction material photo or upload your own site image to execute
                OpenCV/YOLO surface analysis and Scikit-learn recovery value prediction.
              </p>
            </div>
          ) : (
            <div className="d-flex flex-column gap-4">
              {/* Inspection Visual + Score Card */}
              <div className="rb-card p-4">
                <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                  <div>
                    <div className="small text-muted fw-semibold text-uppercase">
                      2. AI Diagnostic Report · <span className="font-mono">{result.vision.engine_mode}</span>
                    </div>
                    <h3 className="h5 fw-bold mb-0" style={{ color: 'var(--rb-navy)' }}>
                      {result.vision.detected_label}
                    </h3>
                  </div>
                  <StatusBadge value={result.valuation.grade} />
                </div>

                <ImageInspectToggle
                  annotatedUrl={result.annotatedImageUrl}
                  originalUrl={result.originalImageUrl}
                  alt={result.vision.detected_label}
                  maxHeight={300}
                />

                {/* Key Prediction Metrics */}
                <div className="row g-3 mb-3">
                  <div className="col-sm-4">
                    <div className="p-3 rounded-3 border bg-light h-100">
                      <div className="small text-muted">Reusability Score</div>
                      <div className="h3 fw-bold mb-0" style={{ color: 'var(--rb-navy)' }}>
                        {result.valuation.reusability_score}
                        <span className="fs-6 text-muted">/100</span>
                      </div>
                      <div className="small text-muted mt-1">{result.valuation.grade_label}</div>
                    </div>
                  </div>
                  <div className="col-sm-4">
                    <div className="p-3 rounded-3 border h-100" style={{ background: '#ECFDF5', borderColor: '#A7F3D0' }}>
                      <div className="small" style={{ color: '#065F46' }}>Predicted Recovery Value</div>
                      <div className="h3 fw-bold mb-0" style={{ color: '#047857' }}>
                        ${Number(result.valuation.predicted_total_value).toLocaleString()}
                      </div>
                      <div className="small mt-1" style={{ color: '#065F46' }}>
                        ${result.valuation.predicted_unit_price}/{activeCat?.defaultUnit || 'unit'} ·{' '}
                        {result.valuation.buyer_savings_pct}% savings
                      </div>
                    </div>
                  </div>
                  <div className="col-sm-4">
                    <div className="p-3 rounded-3 border bg-light h-100">
                      <div className="small text-muted d-flex align-items-center gap-1">
                        <Leaf size={14} className="text-success" /> CO₂e Avoided
                      </div>
                      <div className="h3 fw-bold mb-0" style={{ color: 'var(--rb-navy)' }}>
                        {Number(result.valuation.co2_saved_kg).toLocaleString()} <span className="fs-6">kg</span>
                      </div>
                      <div className="small text-muted mt-1">
                        Range: ${result.valuation.confidence_range_total?.low?.toLocaleString()}–$
                        {result.valuation.confidence_range_total?.high?.toLocaleString()}
                      </div>
                    </div>
                  </div>
                </div>

                {/* OpenCV Surface Metrics */}
                <div className="p-3 rounded-3 border bg-light bg-opacity-50 mb-3">
                  <div className="small fw-bold mb-2" style={{ color: 'var(--rb-navy)' }}>
                    OpenCV Surface Condition Analysis
                  </div>
                  <div className="row g-3 small">
                    {[
                      { label: 'Structural Integrity', value: result.vision.surface_metrics.structural_integrity_score, variant: 'success' },
                      { label: 'Surface Wear', value: result.vision.surface_metrics.surface_wear_pct, variant: 'warning' },
                      { label: 'Corrosion / Damage', value: result.vision.surface_metrics.rust_or_damage_pct, variant: 'danger' },
                    ].map((metric) => (
                      <div key={metric.label} className="col-md-4">
                        <ProgressMetricBar
                          label={metric.label}
                          valueText={`${metric.value}%`}
                          percent={metric.value}
                          variant={metric.variant}
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="alert alert-light border small mb-0">
                  <strong>AI Recommendation:</strong> {result.valuation.recommendation}
                </div>
              </div>

              {/* Publish to Exchange Form */}
              <div className="rb-card p-4">
                <h3 className="h6 fw-bold mb-3" style={{ color: 'var(--rb-navy)' }}>
                  3. Publish Assessed Lot to Material Exchange
                </h3>

                {publishedListing ? (
                  <div className="alert alert-success d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2 mb-0">
                    <div className="d-flex align-items-center gap-2 small">
                      <CheckCircle2 size={18} />
                      <span>
                        Published <strong>{publishedListing.sku}</strong> ({publishedListing.status.replace('_', ' ')})!
                      </span>
                    </div>
                    <Link
                      to={publishedListing.status === 'available' ? '/app/marketplace' : '/app/monitoring'}
                      className="btn btn-sm btn-emerald"
                    >
                      View Listing
                    </Link>
                  </div>
                ) : (
                  <form onSubmit={handlePublish}>
                    <div className="row g-3">
                      <div className="col-12">
                        <label className="form-label small fw-semibold">Listing Title</label>
                        <input
                          type="text"
                          className="form-control"
                          value={publishForm.title}
                          onChange={(e) => setPublishForm({ ...publishForm, title: e.target.value })}
                          required
                        />
                      </div>
                      <div className="col-sm-4">
                        <label className="form-label small fw-semibold">Project Site</label>
                        <input
                          type="text"
                          className="form-control"
                          value={publishForm.siteName}
                          onChange={(e) => setPublishForm({ ...publishForm, siteName: e.target.value })}
                          required
                        />
                      </div>
                      <div className="col-sm-4">
                        <label className="form-label small fw-semibold">City / Region</label>
                        <input
                          type="text"
                          className="form-control"
                          value={publishForm.city}
                          onChange={(e) => setPublishForm({ ...publishForm, city: e.target.value })}
                          required
                        />
                      </div>
                      <div className="col-sm-4">
                        <label className="form-label small fw-semibold">Asking Price ($/unit)</label>
                        <input
                          type="number"
                          step="0.01"
                          className="form-control"
                          value={publishForm.askingUnitPrice}
                          onChange={(e) =>
                            setPublishForm({ ...publishForm, askingUnitPrice: e.target.value })
                          }
                          required
                        />
                      </div>
                      <div className="col-12">
                        <label className="form-label small fw-semibold">Inspection &amp; Pickup Notes</label>
                        <textarea
                          rows={2}
                          className="form-control"
                          value={publishForm.conditionNotes}
                          onChange={(e) =>
                            setPublishForm({ ...publishForm, conditionNotes: e.target.value })
                          }
                        />
                      </div>
                    </div>
                    <button
                      type="submit"
                      disabled={publishing}
                      className="btn btn-emerald mt-3 d-inline-flex align-items-center gap-2"
                    >
                      <Send size={16} />
                      {publishing
                        ? 'Submitting...'
                        : ['manager', 'admin'].includes(user?.role)
                        ? 'Publish Directly to Marketplace'
                        : 'Submit for PM Verification & Listing'}
                    </button>
                  </form>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
