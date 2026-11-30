import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Scan, Trash2, Clock, Utensils, Scale, ChevronRight } from 'lucide-react'
import { getHistory, deleteMeal, getMealDetail } from '../../services/api'
import './HistoryPage.css'

function MealCard({ meal, onDelete, onView }) {
  const [deleting, setDeleting] = useState(false)

  const handleDelete = async e => {
    e.stopPropagation()
    if (!confirm('Delete this meal from history?')) return
    setDeleting(true)
    try { await deleteMeal(meal.meal_id); onDelete(meal.meal_id) }
    catch { setDeleting(false) }
  }

  const dt = new Date(meal.analyzed_at)
  const dateStr = dt.toLocaleDateString('en', { month: 'short', day: 'numeric' })
  const timeStr = dt.toLocaleTimeString('en', { hour: '2-digit', minute: '2-digit' })

  return (
    <motion.div className="history-card card" layout exit={{ opacity: 0, scale: 0.95 }}
      onClick={() => onView(meal)} style={{ cursor: 'pointer' }}>
      <div className="history-card-img">
        {meal.image_url
          ? <img src={meal.image_url} alt="meal" />
          : <div className="history-img-placeholder"><Utensils size={22} /></div>
        }
      </div>
      <div className="history-card-body">
        <div className="history-card-top">
          <p className="history-foods">{meal.foods?.join(', ') || 'Meal'}</p>
          <button className="btn btn-icon history-delete" onClick={handleDelete} disabled={deleting} title="Delete meal">
            <Trash2 size={14} />
          </button>
        </div>
        <div className="history-meta">
          <span className="history-kcal">{Math.round(meal.total_calories_kcal || 0)} kcal</span>
          {meal.total_mass_g > 0 && (
            <span className="history-meta-item"><Scale size={12} />{Math.round(meal.total_mass_g)}g</span>
          )}
          <span className="history-meta-item"><Clock size={12} />{dateStr} · {timeStr}</span>
        </div>
        <div className="history-macros">
          {meal.total_protein_g > 0 && <span style={{ color: '#6C9CE8' }}>P: {Math.round(meal.total_protein_g)}g</span>}
          {meal.total_carbs_g > 0  && <span style={{ color: '#79C79A' }}>C: {Math.round(meal.total_carbs_g)}g</span>}
          {meal.total_fat_g > 0    && <span style={{ color: '#E8A08B' }}>F: {Math.round(meal.total_fat_g)}g</span>}
        </div>
      </div>
      <ChevronRight size={16} className="history-arrow" />
    </motion.div>
  )
}

function MealDetailModal({ meal, onClose }) {
  const [detail, setDetail] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getMealDetail(meal.meal_id)
      .then(setDetail)
      .catch(() => setDetail(null))
      .finally(() => setLoading(false))
  }, [meal.meal_id])

  return (
    <motion.div className="modal-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onClick={onClose}>
      <motion.div className="modal-box" initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.95 }} onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">Meal Details</h2>
          <button className="btn btn-ghost btn-icon" onClick={onClose}>✕</button>
        </div>
        {loading ? (
          <div className="loading-box"><div className="spinner" /></div>
        ) : detail ? (
          <div className="modal-body">
            {detail.image_url && <img src={detail.image_url} alt="meal" className="modal-img" />}
            <div className="modal-totals">
              <div className="modal-stat"><span>{Math.round(detail.totals?.calories_kcal || 0)}</span><small>kcal</small></div>
              <div className="modal-stat"><span style={{ color: '#6C9CE8' }}>{Math.round(detail.totals?.protein_g || 0)}g</span><small>Protein</small></div>
              <div className="modal-stat"><span style={{ color: '#79C79A' }}>{Math.round(detail.totals?.carbs_g || 0)}g</span><small>Carbs</small></div>
              <div className="modal-stat"><span style={{ color: '#E8A08B' }}>{Math.round(detail.totals?.fat_g || 0)}g</span><small>Fat</small></div>
            </div>
            {detail.food_items?.length > 0 && (
              <div>
                <p className="modal-section-title">Detected Foods</p>
                {detail.food_items.map((f, i) => (
                  <div key={i} className="modal-food-row">
                    <span className="modal-food-name">{f.display_name || f.food_name}</span>
                    <span className="modal-food-kcal">{Math.round(f.calories_kcal || 0)} kcal · {Math.round(f.estimated_mass_g || 0)}g</span>
                  </div>
                ))}
              </div>
            )}
            {detail.recommendations?.length > 0 && (
              <div>
                <p className="modal-section-title">AI Insights</p>
                {detail.recommendations.map((r, i) => (
                  <p key={i} className="modal-rec">{r.message}</p>
                ))}
              </div>
            )}
          </div>
        ) : <p style={{ padding: 24, color: '#829088' }}>Could not load meal details.</p>}
      </motion.div>
    </motion.div>
  )
}

export default function HistoryPage({ username }) {
  const [meals, setMeals] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState(null)

  useEffect(() => {
    if (!username) return
    getHistory(username, 50)
      .then(d => setMeals(d.meals || []))
      .catch(() => setError('Could not load meal history.'))
      .finally(() => setLoading(false))
  }, [username])

  const handleDelete = id => setMeals(m => m.filter(x => x.meal_id !== id))

  if (loading) return <div className="loading-box"><div className="spinner" /><span>Loading history…</span></div>
  if (error) return <div className="empty-state"><p className="empty-title">{error}</p></div>

  return (
    <div className="history-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Meal History</h1>
          <p className="page-sub">Explore your previously analyzed meals and nutrition.</p>
        </div>
        <Link to="/app/scan" className="btn btn-primary"><Scan size={16} /> Analyze Meal</Link>
      </div>

      {meals.length === 0 ? (
        <div className="card empty-state">
          <div className="empty-icon">🍽️</div>
          <p className="empty-title">No meals analyzed yet.</p>
          <p className="empty-desc">Start by uploading a food image and your analysis will appear here.</p>
          <Link to="/app/scan" className="btn btn-primary" style={{ marginTop: 8 }}>
            <Scan size={16} /> Scan Your First Meal
          </Link>
        </div>
      ) : (
        <>
          <p className="history-count">{meals.length} meal{meals.length !== 1 ? 's' : ''} recorded</p>
          <motion.div className="history-grid" layout>
            <AnimatePresence>
              {meals.map((m, i) => (
                <motion.div key={m.meal_id}
                  initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.04 }}>
                  <MealCard meal={m} onDelete={handleDelete} onView={setSelected} />
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        </>
      )}

      <AnimatePresence>
        {selected && <MealDetailModal meal={selected} onClose={() => setSelected(null)} />}
      </AnimatePresence>
    </div>
  )
}
