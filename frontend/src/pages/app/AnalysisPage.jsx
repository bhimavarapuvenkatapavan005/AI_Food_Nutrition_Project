import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import { ArrowLeft, Scan, CheckCircle, Scale, Zap, Leaf, Sparkles, Brain, AlertCircle, Edit2 } from 'lucide-react'
import { searchFoods } from '../../services/api'
import api from '../../services/api'
import './AnalysisPage.css'

const MACRO_COLORS = { Protein: '#6C9CE8', Carbs: '#79C79A', Fat: '#E8A08B' }

function NutrientRow({ label, value, unit, highlight }) {
  return (
    <div className={`nutrient-row ${highlight ? 'nutrient-row-highlight' : ''}`}>
      <span className="nutrient-label">{label}</span>
      <span className="nutrient-val">
        {value != null && value > 0 ? `${Math.round(value * 10) / 10} ${unit}` : '—'}
      </span>
    </div>
  )
}

function ConfidenceBadge({ confidence }) {
  if (!confidence) return null
  const pct = Math.round(confidence * 100)
  const color = pct >= 70 ? '#76BD91' : pct >= 40 ? '#F2B66D' : '#E8A08B'
  const bg   = pct >= 70 ? '#F0FDF4' : pct >= 40 ? '#FFF8EE' : '#FFF5F0'
  return (
    <span style={{ background: bg, color, padding: '2px 10px', borderRadius: 999, fontSize: '0.75rem', fontWeight: 700 }}>
      {pct}% confidence
    </span>
  )
}

function FoodCorrectionModal({ mealId, itemIndex, currentName, onClose, onCorrected }) {
  const [query, setQuery] = useState(currentName || '')
  const [suggestions, setSuggestions] = useState([])
  const [selected, setSelected] = useState(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!query.trim()) { setSuggestions([]); return }
    const t = setTimeout(async () => {
      try {
        const res = await searchFoods(query, 8)
        setSuggestions(res.results || [])
      } catch { setSuggestions([]) }
    }, 300)
    return () => clearTimeout(t)
  }, [query])

  const handleSave = async () => {
    const foodName = selected?.name || query.trim().toLowerCase().replace(/ /g, '_')
    if (!foodName) return setError('Please select or type a food name.')
    setSaving(true)
    try {
      const res = await api.post('/correct', {
        meal_id: mealId,
        food_item_index: itemIndex,
        corrected_food_name: foodName,
      })
      onCorrected(res.data)
      onClose()
    } catch (e) {
      setError(e.response?.data?.detail || 'Correction failed. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
        style={{ background: 'white', borderRadius: 16, padding: 24, width: 420, maxWidth: '92vw', boxShadow: '0 20px 60px rgba(0,0,0,0.2)' }}>
        <h3 style={{ marginBottom: 8, color: '#293B34', fontSize: '1.05rem' }}>Correct Food Prediction</h3>
        <p style={{ fontSize: '0.85rem', color: '#829088', marginBottom: 16 }}>
          AI identified: <strong>{currentName}</strong>. What is the correct food?
        </p>
        <div style={{ position: 'relative', marginBottom: 12 }}>
          <input className="form-input" placeholder="Type correct food name…"
            value={query} onChange={e => { setQuery(e.target.value); setSelected(null) }}
            autoFocus />
          <AnimatePresence>
            {suggestions.length > 0 && (
              <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: 'white',
                  border: '1px solid #D4E4D4', borderRadius: 8, zIndex: 10,
                  boxShadow: '0 4px 12px rgba(0,0,0,0.1)', marginTop: 4 }}>
                {suggestions.map((f, i) => (
                  <div key={i}
                    onClick={() => { setSelected(f); setQuery(f.display_name || f.name); setSuggestions([]) }}
                    style={{ padding: '9px 14px', cursor: 'pointer', fontSize: '0.875rem',
                      borderBottom: i < suggestions.length - 1 ? '1px solid #F0F4F0' : 'none',
                      display: 'flex', justifyContent: 'space-between' }}
                    onMouseEnter={e => e.currentTarget.style.background = '#F5FAF5'}
                    onMouseLeave={e => e.currentTarget.style.background = 'white'}>
                    <span style={{ fontWeight: 600, color: '#293B34' }}>{f.display_name || f.name}</span>
                    <span style={{ color: '#829088', fontSize: '0.75rem' }}>{f.calories_per_100g} kcal/100g</span>
                  </div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        {error && <div className="alert alert-error" style={{ marginBottom: 10, fontSize: '0.85rem' }}>{error}</div>}
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 4 }}>
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving…' : 'Save Correction'}
          </button>
        </div>
      </motion.div>
    </div>
  )
}

export default function AnalysisPage() {
  const [result, setResult] = useState(null)
  const [correctionModal, setCorrectionModal] = useState(null) // {itemIndex, currentName}
  const [correctionSuccess, setCorrectionSuccess] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    const raw = sessionStorage.getItem('lastAnalysis')
    if (raw) {
      try { setResult(JSON.parse(raw)) } catch { /* ignore */ }
    }
  }, [])

  const handleNewScan = () => {
    sessionStorage.removeItem('lastAnalysis')
    navigate('/app/scan')
  }

  const handleCorrected = (data) => {
    setCorrectionSuccess(`Corrected to "${data.corrected_food}"! Nutrition recalculated.`)
    // Update result in state and sessionStorage
    setResult(prev => {
      if (!prev) return prev
      const updated = { ...prev }
      if (updated.nutrition?.totals) {
        updated.nutrition.totals.total_calories_kcal = data.new_meal_totals.calories_kcal
        updated.nutrition.totals.total_protein_g = data.new_meal_totals.protein_g
        updated.nutrition.totals.total_carbs_g = data.new_meal_totals.carbs_g
        updated.nutrition.totals.total_fat_g = data.new_meal_totals.fat_g
      }
      sessionStorage.setItem('lastAnalysis', JSON.stringify(updated))
      return updated
    })
    setTimeout(() => setCorrectionSuccess(''), 4000)
  }

  if (!result) return (
    <div className="empty-state">
      <div className="empty-icon">🔍</div>
      <p className="empty-title">No analysis result found.</p>
      <p className="empty-desc">Go to the scanner to analyze a meal first.</p>
      <button className="btn btn-primary" onClick={handleNewScan} style={{ marginTop: 8 }}>
        <Scan size={16} /> Go to Scanner
      </button>
    </div>
  )

  const totals   = result.nutrition?.totals || {}
  const items    = result.portion_estimation || []
  const nutItems = result.nutrition?.items || []
  const recs     = result.recommendations?.recommendations || []
  const imageUrl = result.image_url
  const topPred  = result.recognition?.top_prediction
  const mealId   = result.meal_id

  const macroData = [
    { name: 'Protein', value: Math.round(totals.total_protein_g || 0) },
    { name: 'Carbs',   value: Math.round(totals.total_carbs_g   || 0) },
    { name: 'Fat',     value: Math.round(totals.total_fat_g     || 0) },
  ].filter(d => d.value > 0)

  const hasNutrition = (totals.total_calories_kcal || 0) > 0

  // Show low-confidence warning
  const topConf = topPred?.confidence || 0
  const showUncertainWarning = topConf < 0.10

  return (
    <div className="analysis-page">
      {correctionModal && (
        <FoodCorrectionModal
          mealId={mealId}
          itemIndex={correctionModal.itemIndex}
          currentName={correctionModal.currentName}
          onClose={() => setCorrectionModal(null)}
          onCorrected={handleCorrected}
        />
      )}

      {/* Header */}
      <div className="analysis-header">
        <button className="btn btn-ghost btn-sm" onClick={() => navigate(-1)}>
          <ArrowLeft size={16} /> Back
        </button>
        <div>
          <h1 className="page-title">Meal Analysis</h1>
          <p className="page-sub">
            {result.meal_id ? `Meal #${result.meal_id} · ` : ''}
            {new Date().toLocaleString('en', { dateStyle: 'medium', timeStyle: 'short' })}
            {result.processing_time_seconds ? ` · ${result.processing_time_seconds}s` : ''}
          </p>
        </div>
        <button className="btn btn-primary btn-sm" onClick={handleNewScan}>
          <Scan size={14} /> Scan Another
        </button>
      </div>

      {/* Correction success */}
      <AnimatePresence>
        {correctionSuccess && (
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="alert" style={{ background: '#F0FDF4', border: '1px solid #BBF7D0', color: '#166534', marginBottom: 8 }}>
            <CheckCircle size={14} /> {correctionSuccess}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Low confidence warning */}
      {showUncertainWarning && (
        <div className="alert alert-warning" style={{ marginBottom: 12 }}>
          <AlertCircle size={14} />
          <span>Unable to identify this food confidently. Please verify the result below and use the "Correct" button if needed.</span>
        </div>
      )}

      {/* Top grid: image + calorie summary */}
      <div className="analysis-grid">
        <motion.div className="card analysis-img-card" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          {imageUrl
            ? <img src={imageUrl} alt="Analyzed meal" className="analysis-img" />
            : <div className="analysis-img-placeholder">🍽️</div>
          }
          {topPred && (
            <div className="analysis-recognition-badge">
              <Brain size={13} />
              <span>AI recognised: <strong>{topPred.display_name}</strong></span>
              <ConfidenceBadge confidence={topPred.confidence} />
            </div>
          )}
          {mealId && topPred && (
            <button
              className="btn btn-ghost btn-sm"
              style={{ marginTop: 8, width: '100%', fontSize: '0.8rem' }}
              onClick={() => setCorrectionModal({ itemIndex: 0, currentName: topPred.display_name })}
            >
              <Edit2 size={13} /> Wrong food? Correct it
            </button>
          )}
        </motion.div>

        <motion.div className="card analysis-summary-card"
          initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <div className="analysis-kcal">
            <Zap size={20} style={{ color: '#F2B66D' }} />
            <span className="analysis-kcal-val">{Math.round(totals.total_calories_kcal || 0)}</span>
            <span className="analysis-kcal-unit">kcal</span>
          </div>
          <p className="analysis-kcal-label">Total Estimated Calories</p>
          <hr className="divider" />
          <div className="analysis-macro-pills">
            <div className="macro-pill" style={{ background: '#EBF3FF', color: '#2B5BA8' }}>
              <span>{Math.round(totals.total_protein_g || 0)}g</span>
              <span>Protein</span>
            </div>
            <div className="macro-pill" style={{ background: '#F0FDF4', color: '#166534' }}>
              <span>{Math.round(totals.total_carbs_g || 0)}g</span>
              <span>Carbs</span>
            </div>
            <div className="macro-pill" style={{ background: '#FFF5F0', color: '#9A3412' }}>
              <span>{Math.round(totals.total_fat_g || 0)}g</span>
              <span>Fat</span>
            </div>
            {(totals.total_fiber_g || 0) > 0 && (
              <div className="macro-pill" style={{ background: '#F0FDF4', color: '#166534' }}>
                <span>{Math.round(totals.total_fiber_g)}g</span>
                <span>Fiber</span>
              </div>
            )}
          </div>
          {(totals.total_mass_g || 0) > 0 && (
            <div className="analysis-mass">
              <Scale size={14} /> Total estimated weight: <strong>{Math.round(totals.total_mass_g)} g</strong>
            </div>
          )}
        </motion.div>
      </div>

      {/* Detected foods */}
      {items.length > 0 && (
        <motion.div className="card"
          initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
          <h2 className="card-section-title">Detected Foods</h2>
          <div className="detected-grid">
            {items.map((item, i) => {
              const nut = nutItems[i] || {}
              const foodLabel = item.display_name || item.food_name?.replace(/_/g, ' ') || 'Unknown food'
              const kcal = nut.calories_kcal ?? 0
              const protein = nut.protein_g ?? 0
              const carbs = nut.carbs_g ?? 0
              const fat = nut.fat_g ?? 0
              const mass = item.estimated_mass_g ?? 0
              return (
                <div key={i} className="detected-card">
                  <div className="detected-header">
                    <div className="detected-name-wrap">
                      <Leaf size={14} style={{ color: '#153D35' }} />
                      <span className="detected-name">{foodLabel}</span>
                    </div>
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                      <ConfidenceBadge confidence={item.detection_confidence} />
                      {mealId && (
                        <button
                          className="btn btn-ghost btn-sm"
                          style={{ padding: '2px 8px', fontSize: '0.72rem' }}
                          onClick={() => setCorrectionModal({ itemIndex: i, currentName: foodLabel })}
                          title="Correct this food"
                        >
                          <Edit2 size={11} /> Fix
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="detected-stats">
                    {mass > 0 && (
                      <div className="detected-stat">
                        <span className="detected-stat-val">{Math.round(mass)}g</span>
                        <span className="detected-stat-label">Est. weight</span>
                      </div>
                    )}
                    {kcal > 0 && (
                      <div className="detected-stat">
                        <span className="detected-stat-val" style={{ color: '#F2B66D' }}>{Math.round(kcal)}</span>
                        <span className="detected-stat-label">kcal</span>
                      </div>
                    )}
                    {protein > 0 && (
                      <div className="detected-stat">
                        <span className="detected-stat-val" style={{ color: '#6C9CE8' }}>{Math.round(protein)}g</span>
                        <span className="detected-stat-label">protein</span>
                      </div>
                    )}
                    {carbs > 0 && (
                      <div className="detected-stat">
                        <span className="detected-stat-val" style={{ color: '#79C79A' }}>{Math.round(carbs)}g</span>
                        <span className="detected-stat-label">carbs</span>
                      </div>
                    )}
                    {fat > 0 && (
                      <div className="detected-stat">
                        <span className="detected-stat-val" style={{ color: '#E8A08B' }}>{Math.round(fat)}g</span>
                        <span className="detected-stat-label">fat</span>
                      </div>
                    )}
                  </div>

                  <div className="detected-footer">
                    {item.source && (
                      <span className="detected-source">
                        Source: {item.source.replace(/_/g, ' ')}
                      </span>
                    )}
                    {item.estimation_method && (
                      <span className="detected-source">
                        · Method: {item.estimation_method.replace(/_/g, ' ')}
                      </span>
                    )}
                  </div>

                  {!nut.nutrition_available && (
                    <div className="detected-warn">
                      <AlertCircle size={12} /> Nutrition estimated from closest match
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </motion.div>
      )}

      {/* Macro chart + Nutrition table */}
      <div className="analysis-bottom-grid">
        {macroData.length > 0 && (
          <motion.div className="card"
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            <h2 className="card-section-title">Macronutrient Distribution</h2>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={macroData} cx="50%" cy="50%" innerRadius={55} outerRadius={85}
                  paddingAngle={3} dataKey="value">
                  {macroData.map(d => <Cell key={d.name} fill={MACRO_COLORS[d.name]} />)}
                </Pie>
                <Tooltip formatter={(v, n) => [`${v}g`, n]}
                  contentStyle={{ borderRadius: 10, fontSize: 13 }} />
                <Legend iconType="circle" iconSize={10}
                  formatter={v => <span style={{ fontSize: 13, color: '#293B34' }}>{v}</span>} />
              </PieChart>
            </ResponsiveContainer>
          </motion.div>
        )}

        <motion.div className="card"
          initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
          <h2 className="card-section-title">Nutrition Breakdown</h2>
          <div className="nutrient-table">
            <NutrientRow label="Calories"     value={totals.total_calories_kcal} unit="kcal" highlight />
            <NutrientRow label="Protein"       value={totals.total_protein_g}    unit="g" />
            <NutrientRow label="Carbohydrates" value={totals.total_carbs_g}      unit="g" />
            <NutrientRow label="Fat"           value={totals.total_fat_g}        unit="g" />
            {(totals.total_fiber_g || 0) > 0 &&
              <NutrientRow label="Fiber" value={totals.total_fiber_g} unit="g" />}
            {(totals.total_mass_g || 0) > 0 &&
              <NutrientRow label="Est. Weight" value={totals.total_mass_g} unit="g" />}
          </div>
          {!hasNutrition && (
            <div className="alert alert-warning" style={{ marginTop: 12 }}>
              <AlertCircle size={14} />
              <span>Nutrition data could not be calculated. Try a clearer photo or correct the food name.</span>
            </div>
          )}
        </motion.div>
      </div>

      {/* Top-5 recognition predictions */}
      {result.recognition?.all_predictions?.length > 1 && (
        <motion.div className="card"
          initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.28 }}>
          <h2 className="card-section-title">Top Recognition Results</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {result.recognition.all_predictions.slice(0, 5).map((p, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ width: 20, fontSize: '0.78rem', color: '#829088', fontWeight: 700 }}>#{i + 1}</span>
                <span style={{ flex: 1, fontSize: '0.875rem', fontWeight: i === 0 ? 700 : 400, color: '#293B34' }}>
                  {p.display_name}
                </span>
                <div style={{ width: 120, height: 6, background: '#E4EAE4', borderRadius: 999, overflow: 'hidden' }}>
                  <div style={{ width: `${Math.round(p.confidence * 100)}%`, height: '100%',
                    background: i === 0 ? '#153D35' : '#76BD91', borderRadius: 999 }} />
                </div>
                <span style={{ fontSize: '0.78rem', color: '#829088', width: 36, textAlign: 'right' }}>
                  {Math.round(p.confidence * 100)}%
                </span>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* AI Recommendations */}
      {recs.length > 0 && (
        <motion.div className="card"
          initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <div className="recs-header">
            <Sparkles size={18} style={{ color: '#153D35' }} />
            <h2 className="card-section-title" style={{ margin: 0 }}>AI Nutrition Insights</h2>
          </div>
          <div className="recs-list">
            {recs.map((r, i) => (
              <div key={i} className={`rec-item rec-${r.priority || 'info'}`}>
                <CheckCircle size={15} />
                <p>{r.message}</p>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      <div className="analysis-disclaimer">
        <p>Nutrition values are estimates based on AI food recognition and portion estimation. Results may be inaccurate. Not a substitute for professional dietary advice.</p>
      </div>
    </div>
  )
}
