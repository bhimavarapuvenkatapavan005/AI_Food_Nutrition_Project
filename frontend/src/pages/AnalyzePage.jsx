import { useState, useRef } from 'react'
import { analyzeWithProfile, analyzeQuick } from '../services/api'
import NutritionCard from '../components/NutritionCard'
import MacroChart from '../components/MacroChart'

const PRIORITY_COLOR = {
  high: 'badge-red',
  medium: 'badge-yellow',
  info: 'badge-blue',
  low: 'badge-gray',
}

export default function AnalyzePage({ username }) {
  const [file, setFile]       = useState(null)
  const [preview, setPreview] = useState(null)
  const [result, setResult]   = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState('')
  const inputRef = useRef()

  const handleFile = (f) => {
    setFile(f)
    setPreview(URL.createObjectURL(f))
    setResult(null)
    setError('')
  }

  const handleDrop = (e) => {
    e.preventDefault()
    const f = e.dataTransfer.files[0]
    if (f) handleFile(f)
  }

  const handleAnalyze = async () => {
    if (!file) return
    setLoading(true)
    setError('')
    setResult(null)
    try {
      const res = username
        ? await analyzeWithProfile(file, username)
        : await analyzeQuick(file)
      setResult(res)
    } catch (err) {
      setError(err.response?.data?.detail || err.message || 'Analysis failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const recs = result?.recommendations?.recommendations || []

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Analyze Food</h1>
        <p className="page-subtitle">Upload a food photo to get instant nutrition analysis</p>
      </div>

      {/* Upload zone */}
      <div className="card" style={{ marginBottom: 16 }}>
        <div
          style={{
            border: '2px dashed var(--border)',
            borderRadius: 10,
            padding: '32px 16px',
            textAlign: 'center',
            cursor: 'pointer',
            background: preview ? 'transparent' : '#f8fafc',
            transition: 'border-color 0.2s',
          }}
          onClick={() => inputRef.current.click()}
          onDrop={handleDrop}
          onDragOver={(e) => e.preventDefault()}
        >
          {preview ? (
            <img
              src={preview}
              alt="preview"
              style={{ maxHeight: 280, maxWidth: '100%', borderRadius: 8, objectFit: 'contain' }}
            />
          ) : (
            <>
              <div style={{ fontSize: 48, marginBottom: 8 }}>📷</div>
              <div style={{ fontWeight: 500, marginBottom: 4 }}>Click or drag & drop a food image</div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                JPG, PNG, WEBP — max 10 MB
              </div>
            </>
          )}
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            style={{ display: 'none' }}
            onChange={(e) => e.target.files[0] && handleFile(e.target.files[0])}
          />
        </div>

        {preview && (
          <button
            className="btn btn-secondary"
            style={{ marginTop: 10, fontSize: '0.85rem' }}
            onClick={() => { setFile(null); setPreview(null); setResult(null) }}
          >
            ✕ Remove image
          </button>
        )}
      </div>

      {!username && (
        <div className="alert alert-info" style={{ marginBottom: 12 }}>
          ℹ️ No profile set — running quick analysis (no BMI or recommendations).{' '}
          <a href="/profile" style={{ color: 'var(--primary)' }}>Set up profile →</a>
        </div>
      )}

      <button
        className="btn btn-primary"
        onClick={handleAnalyze}
        disabled={!file || loading}
        style={{ width: '100%', justifyContent: 'center', padding: '12px 0', fontSize: '1rem' }}
      >
        {loading ? '⏳ Analyzing…' : '🔍 Analyze Food'}
      </button>

      {loading && (
        <div className="loading-container" style={{ marginTop: 24 }}>
          <div className="spinner" />
          <span>Running AI analysis — this may take 10–30 seconds on CPU…</span>
        </div>
      )}

      {error && (
        <div className="alert alert-error" style={{ marginTop: 16 }}>{error}</div>
      )}

      {result && (
        <div style={{ marginTop: 28, display: 'flex', flexDirection: 'column', gap: 20 }}>

          {/* Recognition result */}
          {result.recognition?.top_prediction && (
            <div className="card">
              <h3 className="card-title">🤖 AI Recognition</h3>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                <span style={{ fontSize: '1.1rem', fontWeight: 600 }}>
                  {result.recognition.top_prediction.display_name}
                </span>
                <span className={`badge ${
                  result.recognition.top_prediction.confidence >= 0.7 ? 'badge-green' :
                  result.recognition.top_prediction.confidence >= 0.4 ? 'badge-yellow' : 'badge-gray'
                }`}>
                  {Math.round(result.recognition.top_prediction.confidence * 100)}% confidence
                </span>
              </div>

              {result.recognition.all_predictions?.length > 1 && (
                <div style={{ marginTop: 12 }}>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: 6 }}>
                    Other possibilities:
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {result.recognition.all_predictions.slice(1, 5).map((p, i) => (
                      <span key={i} className="badge badge-gray">
                        {p.display_name} {Math.round(p.confidence * 100)}%
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Detection & segmentation summary */}
              <div style={{ marginTop: 12, display: 'flex', gap: 16, fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                <span>🔲 Detections: {result.detection?.count ?? 0}</span>
                <span>🎭 Segments: {result.segmentation?.count ?? 0}</span>
                {result.segmentation?.food_area_ratio != null && (
                  <span>📐 Food area: {Math.round(result.segmentation.food_area_ratio * 100)}%</span>
                )}
                <span>⏱ {result.processing_time_seconds}s</span>
              </div>
            </div>
          )}

          {/* Nutrition card (uses the rich NutritionCard component) */}
          {result.nutrition && (
            <NutritionCard
              nutrition={result.nutrition}
              portionData={result.portion_estimation}
            />
          )}

          {/* Macro pie chart */}
          {result.nutrition?.totals && (
            <MacroChart
              protein={result.nutrition.totals.total_protein_g || 0}
              carbs={result.nutrition.totals.total_carbs_g || 0}
              fat={result.nutrition.totals.total_fat_g || 0}
            />
          )}

          {/* Energy profile */}
          {result.energy_profile && (
            <div className="card">
              <h3 className="card-title">⚡ Your Energy Profile</h3>
              <div className="grid-4">
                {[
                  { label: 'BMI', value: result.energy_profile.bmi, sub: result.energy_profile.bmi_category },
                  { label: 'BMR', value: `${result.energy_profile.bmr_kcal}`, sub: 'kcal/day at rest' },
                  { label: 'TDEE', value: `${result.energy_profile.tdee_kcal}`, sub: 'kcal/day total' },
                  {
                    label: 'Remaining Today',
                    value: result.recommendations?.summary?.remaining_calories_today ?? '—',
                    sub: 'kcal left',
                  },
                ].map(({ label, value, sub }) => (
                  <div key={label} style={{
                    background: 'var(--bg)', borderRadius: 8, padding: '14px',
                    border: '1px solid var(--border)', textAlign: 'center',
                  }}>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 4 }}>{label}</div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--primary)' }}>{value}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{sub}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Recommendations */}
          {recs.length > 0 && (
            <div className="card">
              <h3 className="card-title">💡 Dietary Recommendations</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {recs.map((r, i) => (
                  <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                    <span className={`badge ${PRIORITY_COLOR[r.priority] || 'badge-gray'}`} style={{ flexShrink: 0, marginTop: 2 }}>
                      {r.priority}
                    </span>
                    <span style={{ fontSize: '0.9rem', lineHeight: 1.5 }}>{r.message}</span>
                  </div>
                ))}
              </div>
              {result.recommendations?.disclaimer && (
                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 14, borderTop: '1px solid var(--border)', paddingTop: 10 }}>
                  ⚠️ {result.recommendations.disclaimer}
                </p>
              )}
            </div>
          )}

        </div>
      )}
    </div>
  )
}
