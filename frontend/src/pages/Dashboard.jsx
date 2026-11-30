import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { getDashboard } from '../services/api'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'

export default function Dashboard({ username }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!username) return
    setLoading(true)
    getDashboard(username)
      .then((r) => setData(r))
      .catch((e) => setError(e.response?.data?.detail || 'Failed to load dashboard'))
      .finally(() => setLoading(false))
  }, [username])

  if (!username) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Dashboard</h1>
        </div>
        <div className="alert alert-info">
          👋 Welcome! Please <Link to="/profile" style={{ color: '#2563eb' }}>set up your profile</Link> to get started.
        </div>
      </div>
    )
  }

  if (loading) return <div className="loading-container"><div className="spinner" /><span>Loading dashboard...</span></div>
  if (error) return <div className="alert alert-error">{error}</div>
  if (!data) return null

  const { today, profile, recent_meals } = data
  const caloriePercent = profile?.tdee_kcal
    ? Math.min(Math.round((today.calories_consumed / profile.tdee_kcal) * 100), 100)
    : 0

  const bmiColor = {
    'Underweight': '#3b82f6',
    'Normal weight': '#10b981',
    'Overweight': '#f59e0b',
    'Obese': '#ef4444',
  }[profile?.bmi_category] || '#64748b'

  const macroData = [
    { name: 'Protein', value: today.protein_g, color: '#10b981' },
    { name: 'Carbs', value: today.carbs_g, color: '#3b82f6' },
    { name: 'Fat', value: today.fat_g, color: '#f59e0b' },
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Today's nutrition summary — {today.date}</p>
      </div>

      {/* Top stats */}
      <div className="grid-4" style={{ marginBottom: 24 }}>
        <div className="stat-card">
          <div className="stat-value" style={{ color: '#2563eb' }}>{today.calories_consumed}</div>
          <div className="stat-label">Calories consumed (kcal)</div>
          <div className="progress-bar" style={{ marginTop: 8 }}>
            <div className="progress-fill" style={{ width: `${caloriePercent}%`, background: '#2563eb' }} />
          </div>
          <div style={{ fontSize: '0.78rem', color: '#94a3b8', marginTop: 4 }}>
            {today.calories_remaining !== null ? `${today.calories_remaining} kcal remaining` : '—'}
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-value" style={{ color: '#10b981' }}>{today.protein_g}g</div>
          <div className="stat-label">Protein today</div>
        </div>

        <div className="stat-card">
          <div className="stat-value" style={{ color: '#f59e0b' }}>{today.meal_count}</div>
          <div className="stat-label">Meals analyzed today</div>
        </div>

        <div className="stat-card">
          <div className="stat-value" style={{ color: bmiColor }}>{profile?.bmi ?? '—'}</div>
          <div className="stat-label">BMI</div>
          {profile?.bmi_category && (
            <span className={`badge ${
              profile.bmi_category === 'Normal weight' ? 'badge-green' :
              profile.bmi_category === 'Underweight' ? 'badge-blue' :
              profile.bmi_category === 'Overweight' ? 'badge-yellow' : 'badge-red'
            }`} style={{ marginTop: 6 }}>
              {profile.bmi_category}
            </span>
          )}
        </div>
      </div>

      <div className="grid-2" style={{ marginBottom: 24 }}>
        {/* Macro bar chart */}
        <div className="card">
          <h3 className="card-title">Today's Macronutrients</h3>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={macroData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip formatter={(v) => `${v}g`} />
              <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                {macroData.map((d, i) => <Cell key={i} fill={d.color} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Daily energy */}
        <div className="card">
          <h3 className="card-title">Daily Energy Budget</h3>
          {profile?.tdee_kcal ? (
            <>
              <div style={{ marginBottom: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: 4 }}>
                  <span style={{ color: '#64748b' }}>Consumed</span>
                  <span style={{ fontWeight: 600 }}>{today.calories_consumed} kcal</span>
                </div>
                <div className="progress-bar">
                  <div className="progress-fill" style={{
                    width: `${caloriePercent}%`,
                    background: caloriePercent > 90 ? '#ef4444' : caloriePercent > 70 ? '#f59e0b' : '#10b981'
                  }} />
                </div>
              </div>
              <div className="macro-row">
                <span className="macro-name">Daily target (TDEE)</span>
                <span className="macro-value">{profile.tdee_kcal} kcal</span>
              </div>
              <div className="macro-row">
                <span className="macro-name">Remaining</span>
                <span className="macro-value" style={{ color: '#10b981' }}>{today.calories_remaining} kcal</span>
              </div>
              <div className="macro-row">
                <span className="macro-name">BMR</span>
                <span className="macro-value">{profile.bmr_kcal ?? '—'} kcal</span>
              </div>
            </>
          ) : (
            <div className="alert alert-info">
              <Link to="/profile" style={{ color: '#2563eb' }}>Complete your profile</Link> to see your daily energy budget.
            </div>
          )}
        </div>
      </div>

      {/* Recent meals */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h3 className="card-title" style={{ marginBottom: 0 }}>Recent Meals</h3>
          <Link to="/history" style={{ fontSize: '0.85rem', color: '#2563eb' }}>View all →</Link>
        </div>

        {recent_meals.length === 0 ? (
          <div className="alert alert-info">
            No meals yet. <Link to="/analyze" style={{ color: '#2563eb' }}>Analyze your first meal →</Link>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {recent_meals.map((meal) => (
              <div key={meal.meal_id} style={{
                display: 'flex', alignItems: 'center', gap: 14,
                padding: '10px 14px', background: '#f8fafc',
                borderRadius: 8, border: '1px solid #e2e8f0',
              }}>
                {meal.image_url && (
                  <img src={meal.image_url} alt="meal"
                    style={{ width: 52, height: 52, borderRadius: 8, objectFit: 'cover', flexShrink: 0 }} />
                )}
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 500, fontSize: '0.9rem' }}>
                    {meal.foods?.join(', ') || 'Unknown food'}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#64748b' }}>
                    {new Date(meal.analyzed_at).toLocaleString()}
                  </div>
                </div>
                <div style={{ textAlign: 'right', fontSize: '0.85rem' }}>
                  <div style={{ fontWeight: 600, color: '#2563eb' }}>{meal.calories_kcal} kcal</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
