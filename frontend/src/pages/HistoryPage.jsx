import { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { getHistory, getMealDetail, deleteMeal } from '../services/api'
import MacroChart from '../components/MacroChart'

export default function HistoryPage({ username }) {
  const [meals, setMeals] = useState([])
  const [selected, setSelected] = useState(null)
  const [detail, setDetail] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [searchParams] = useSearchParams()

  useEffect(() => {
    if (!username) return
    setLoading(true)
    getHistory(username)
      .then(d => setMeals(d.meals))
      .catch(() => setError('Failed to load history.'))
      .finally(() => setLoading(false))
  }, [username])

  useEffect(() => {
    const mealId = searchParams.get('meal')
    if (mealId) openDetail(Number(mealId))
  }, [searchParams])

  const openDetail = (id) => {
    setSelected(id); setDetail(null)
    getMealDetail(id).then(setDetail).catch(() => {})
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this meal?')) return
    await deleteMeal(id)
    setMeals(m => m.filter(x => x.meal_id !== id))
    if (selected === id) { setSelected(null); setDetail(null) }
  }

  if (!username) return <div className="page"><p style={{ color: 'var(--muted)' }}>Please set up a profile first.</p></div>
  if (loading) return <div className="spinner" />
  if (error) return <div className="page"><p className="error-msg">{error}</p></div>

  return (
    <div className="page">
      <h1 style={{ marginBottom: 20 }}>Meal History</h1>

      {meals.length === 0
        ? <p style={{ color: 'var(--muted)' }}>No meals recorded yet.</p>
        : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {meals.map(m => (
              <div key={m.meal_id} className="card" style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
                {m.image_url && (
                  <img src={m.image_url} alt="meal" style={{ width: 56, height: 56, objectFit: 'cover', borderRadius: 8, flexShrink: 0 }} />
                )}
                <div style={{ flex: 1, cursor: 'pointer' }} onClick={() => openDetail(m.meal_id)}>
                  <div style={{ fontWeight: 600 }}>{m.foods?.join(', ') || 'Unknown'}</div>
                  <div style={{ fontSize: 12, color: 'var(--muted)' }}>{new Date(m.analyzed_at).toLocaleString()}</div>
                  <div style={{ fontSize: 13, marginTop: 2 }}>
                    <span style={{ color: 'var(--primary)', fontWeight: 700 }}>{m.total_calories_kcal} kcal</span>
                    {' · '}{m.total_protein_g}g protein · {m.total_carbs_g}g carbs · {m.total_fat_g}g fat
                  </div>
                </div>
                <button className="btn-danger" style={{ padding: '6px 12px', fontSize: 12 }} onClick={() => handleDelete(m.meal_id)}>Delete</button>
              </div>
            ))}
          </div>
        )
      }

      {/* Detail panel */}
      {selected && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200, padding: 16,
        }} onClick={() => { setSelected(null); setDetail(null) }}>
          <div className="card" style={{ maxWidth: 560, width: '100%', maxHeight: '90vh', overflowY: 'auto' }}
            onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
              <h2>Meal Detail</h2>
              <button className="btn-outline" style={{ padding: '4px 12px' }} onClick={() => { setSelected(null); setDetail(null) }}>✕</button>
            </div>
            {!detail ? <div className="spinner" /> : (
              <>
                {detail.image_url && (
                  <img src={detail.image_url} alt="meal" style={{ width: '100%', borderRadius: 8, marginBottom: 16, maxHeight: 220, objectFit: 'cover' }} />
                )}
                <p style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 12 }}>{new Date(detail.analyzed_at).toLocaleString()}</p>

                <h3 style={{ marginBottom: 8 }}>Food Items</h3>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, marginBottom: 16 }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--muted)' }}>
                      <th style={{ textAlign: 'left', padding: '4px 0' }}>Food</th>
                      <th style={{ textAlign: 'right' }}>Mass</th>
                      <th style={{ textAlign: 'right' }}>kcal</th>
                      <th style={{ textAlign: 'right' }}>P</th>
                      <th style={{ textAlign: 'right' }}>C</th>
                      <th style={{ textAlign: 'right' }}>F</th>
                    </tr>
                  </thead>
                  <tbody>
                    {detail.food_items.map((fi, i) => (
                      <tr key={i} style={{ borderBottom: '1px solid var(--border)' }}>
                        <td style={{ padding: '6px 0' }}>{fi.display_name || fi.food_name}</td>
                        <td style={{ textAlign: 'right' }}>{fi.estimated_mass_g}g</td>
                        <td style={{ textAlign: 'right' }}>{fi.calories_kcal ?? '—'}</td>
                        <td style={{ textAlign: 'right' }}>{fi.protein_g ?? '—'}</td>
                        <td style={{ textAlign: 'right' }}>{fi.carbs_g ?? '—'}</td>
                        <td style={{ textAlign: 'right' }}>{fi.fat_g ?? '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <MacroChart
                  protein={detail.totals.protein_g}
                  carbs={detail.totals.carbs_g}
                  fat={detail.totals.fat_g}
                />

                {detail.recommendations?.length > 0 && (
                  <>
                    <h3 style={{ margin: '16px 0 8px' }}>Recommendations</h3>
                    {detail.recommendations.map((r, i) => (
                      <p key={i} style={{ fontSize: 13, marginBottom: 6 }}>• {r.message}</p>
                    ))}
                  </>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
