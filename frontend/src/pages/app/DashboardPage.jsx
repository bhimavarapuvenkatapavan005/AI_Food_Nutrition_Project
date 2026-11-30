import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import { Scan, ArrowRight, Utensils, TrendingUp, Clock } from 'lucide-react'
import { getDashboard, getHistory } from '../../services/api'
import './DashboardPage.css'

const fade = (delay = 0) => ({
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.4, delay },
})

function CalorieRing({ consumed, target }) {
  const pct = target ? Math.min((consumed / target) * 100, 100) : 0
  const r = 52, circ = 2 * Math.PI * r
  const dash = (pct / 100) * circ

  return (
    <div className="calorie-ring-wrap">
      <svg width="128" height="128" viewBox="0 0 128 128">
        <circle cx="64" cy="64" r={r} fill="none" stroke="#E4EAE4" strokeWidth="10" />
        <motion.circle
          cx="64" cy="64" r={r} fill="none"
          stroke="#F2B66D" strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circ}
          initial={{ strokeDashoffset: circ }}
          animate={{ strokeDashoffset: circ - dash }}
          transition={{ duration: 1, ease: 'easeOut', delay: 0.3 }}
          transform="rotate(-90 64 64)"
        />
      </svg>
      <div className="calorie-ring-center">
        <span className="calorie-ring-val">{Math.round(consumed)}</span>
        <span className="calorie-ring-unit">kcal</span>
      </div>
    </div>
  )
}

function MacroBar({ label, value, target, color }) {
  const pct = target ? Math.min((value / target) * 100, 100) : 0
  return (
    <div className="macro-bar-item">
      <div className="macro-bar-header">
        <span className="macro-bar-label">{label}</span>
        <span className="macro-bar-val">{Math.round(value)}g</span>
      </div>
      <div className="progress-track">
        <motion.div
          className="progress-fill"
          style={{ background: color }}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.8, ease: 'easeOut', delay: 0.4 }}
        />
      </div>
      {target && <span className="macro-bar-target">of {Math.round(target)}g</span>}
    </div>
  )
}

export default function DashboardPage({ username }) {
  const [dash, setDash] = useState(null)
  const [weekData, setWeekData] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!username) return
    Promise.all([getDashboard(username), getHistory(username, 30)])
      .then(([d, h]) => {
        setDash(d)
        const days = {}
        for (let i = 6; i >= 0; i--) {
          const dt = new Date(); dt.setDate(dt.getDate() - i)
          const key = dt.toISOString().slice(0, 10)
          days[key] = { date: dt.toLocaleDateString('en', { weekday: 'short' }), kcal: 0 }
        }
        h.meals?.forEach(m => {
          const k = m.analyzed_at?.slice(0, 10)
          if (days[k]) days[k].kcal += m.total_calories_kcal || 0
        })
        setWeekData(Object.values(days).map(d => ({ ...d, kcal: Math.round(d.kcal) })))
      })
      .catch(err => {
        // Only show error for real failures, not missing profile
        if (err?.response?.status !== 404) setError('Could not load dashboard data.')
        else setDash({ today: {}, profile: {}, recent_meals: [] })
      })
      .finally(() => setLoading(false))
  }, [username])

  const today = new Date().toLocaleDateString('en', { weekday: 'long', month: 'long', day: 'numeric' })
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'

  if (loading) return (
    <div className="loading-box">
      <div className="spinner" />
      <span>Loading your dashboard…</span>
    </div>
  )

  if (error) return (
    <div className="empty-state">
      <div className="empty-icon">⚠️</div>
      <p className="empty-title">{error}</p>
      <button className="btn btn-primary" onClick={() => window.location.reload()}>Retry</button>
    </div>
  )

  const t = dash?.today || {}
  const p = dash?.profile || {}
  const tdee = p.tdee_kcal
  const remaining = tdee ? Math.max(0, tdee - (t.calories_consumed || 0)) : null

  return (
    <div className="dashboard">
      {/* Welcome */}
      <motion.div className="dash-welcome" {...fade(0)}>
        <div>
          <h1 className="dash-greeting">{greeting}, {username}.</h1>
          <p className="dash-date">{today} · Here's your nutrition overview.</p>
        </div>
        <Link to="/app/scan" className="btn btn-primary">
          <Scan size={16} /> Analyze Meal
        </Link>
      </motion.div>

      {/* Top row: Calories + Macros */}
      <div className="dash-top-row">
        {/* Calorie card */}
        <motion.div className="card dash-calorie-card" {...fade(0.1)}>
          <div className="dash-calorie-header">
            <div>
              <h2 className="card-section-title">Today's Calories</h2>
              {tdee && <p className="dash-calorie-target">Target: {Math.round(tdee)} kcal</p>}
            </div>
            {remaining !== null && (
              <div className="dash-remaining">
                <span className="dash-remaining-val">{Math.round(remaining)}</span>
                <span className="dash-remaining-label">remaining</span>
              </div>
            )}
          </div>
          <div className="dash-calorie-body">
            <CalorieRing consumed={t.calories_consumed || 0} target={tdee} />
            <div className="dash-calorie-stats">
              <div className="dash-calorie-stat">
                <span className="dash-calorie-stat-val" style={{ color: '#F2B66D' }}>
                  {Math.round(t.calories_consumed || 0)}
                </span>
                <span className="dash-calorie-stat-label">Consumed</span>
              </div>
              {tdee && (
                <div className="dash-calorie-stat">
                  <span className="dash-calorie-stat-val">{Math.round(tdee)}</span>
                  <span className="dash-calorie-stat-label">Daily Target</span>
                </div>
              )}
              <div className="dash-calorie-stat">
                <span className="dash-calorie-stat-val">{t.meal_count || 0}</span>
                <span className="dash-calorie-stat-label">Meals Today</span>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Macros card */}
        <motion.div className="card dash-macros-card" {...fade(0.15)}>
          <h2 className="card-section-title">Macronutrients</h2>
          <div className="dash-macros-list">
            <MacroBar label="Protein"       value={t.protein_g || 0} target={tdee ? tdee * 0.25 / 4 : null} color="#6C9CE8" />
            <MacroBar label="Carbohydrates" value={t.carbs_g || 0}   target={tdee ? tdee * 0.50 / 4 : null} color="#79C79A" />
            <MacroBar label="Fat"           value={t.fat_g || 0}     target={tdee ? tdee * 0.25 / 9 : null} color="#E8A08B" />
          </div>
          {!tdee && (
            <p className="dash-macros-hint">
              <Link to="/app/bmi">Set up your profile</Link> to see macro targets.
            </p>
          )}
        </motion.div>

        {/* BMI card */}
        {p.bmi && (
          <motion.div className="card dash-bmi-card" {...fade(0.2)}>
            <h2 className="card-section-title">BMI</h2>
            <div className="dash-bmi-val">{p.bmi.toFixed(1)}</div>
            <div className="badge badge-green dash-bmi-badge">{p.bmi_category}</div>
            <Link to="/app/bmi" className="btn btn-ghost btn-sm" style={{ marginTop: 12 }}>
              View details <ArrowRight size={14} />
            </Link>
          </motion.div>
        )}
      </div>

      {/* Weekly chart */}
      <motion.div className="card dash-chart-card" {...fade(0.25)}>
        <div className="dash-chart-header">
          <h2 className="card-section-title">Weekly Calories</h2>
          <span className="dash-chart-sub">Last 7 days</span>
        </div>
        {weekData.some(d => d.kcal > 0) ? (
          <ResponsiveContainer width="100%" height={180}>
            <AreaChart data={weekData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="calGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#F2B66D" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#F2B66D" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#829088' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#829088' }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ background: 'white', border: '1px solid #E4EAE4', borderRadius: 10, fontSize: 13 }}
                formatter={v => [`${v} kcal`, 'Calories']}
              />
              <Area type="monotone" dataKey="kcal" stroke="#F2B66D" strokeWidth={2.5} fill="url(#calGrad)" dot={{ fill: '#F2B66D', r: 4 }} />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div className="dash-chart-empty">
            <TrendingUp size={28} style={{ opacity: 0.3 }} />
            <p>Analyze meals to see your weekly calorie trend.</p>
          </div>
        )}
      </motion.div>

      {/* Recent meals */}
      <motion.div {...fade(0.3)}>
        <div className="dash-section-header">
          <h2 className="card-section-title">Recent Meals</h2>
          <Link to="/app/history" className="btn btn-ghost btn-sm">View all <ArrowRight size={14} /></Link>
        </div>

        {dash?.recent_meals?.length ? (
          <div className="dash-meals-grid">
            {dash.recent_meals.map((m, i) => (
              <motion.div key={m.meal_id} className="card dash-meal-card"
                initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.35 + i * 0.06 }}>
                <div className="dash-meal-img">
                  {m.image_url
                    ? <img src={m.image_url} alt="meal" />
                    : <div className="dash-meal-img-placeholder"><Utensils size={24} /></div>
                  }
                </div>
                <div className="dash-meal-info">
                  <p className="dash-meal-foods">{m.foods?.join(', ') || 'Meal'}</p>
                  <div className="dash-meal-meta">
                    <span className="dash-meal-kcal">{Math.round(m.calories_kcal || 0)} kcal</span>
                    <span className="dash-meal-time">
                      <Clock size={12} />
                      {new Date(m.analyzed_at).toLocaleTimeString('en', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="card empty-state">
            <div className="empty-icon">🍽️</div>
            <p className="empty-title">Your nutrition journey starts with your first meal.</p>
            <p className="empty-desc">Upload a food photo to get started.</p>
            <Link to="/app/scan" className="btn btn-primary" style={{ marginTop: 8 }}>
              <Scan size={16} /> Analyze a Meal
            </Link>
          </div>
        )}
      </motion.div>
    </div>
  )
}
