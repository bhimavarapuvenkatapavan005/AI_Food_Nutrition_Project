import { useState, useEffect } from 'react'
import { createProfile, getProfile } from '../services/api'

const ACTIVITY_OPTIONS = [
  { value: 'sedentary', label: 'Sedentary (desk job, no exercise)' },
  { value: 'lightly_active', label: 'Lightly active (1–3 days/week)' },
  { value: 'moderately_active', label: 'Moderately active (3–5 days/week)' },
  { value: 'very_active', label: 'Very active (6–7 days/week)' },
  { value: 'extra_active', label: 'Extra active (physical job)' },
]

export default function ProfilePage({ username, setUsername }) {
  const [form, setForm] = useState({
    username: username || '',
    age: '', gender: 'male', height_cm: '', weight_kg: '', activity_level: 'moderately_active',
  })
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (username) {
      getProfile(username).then(p => {
        setForm(f => ({ ...f, ...p, username }))
      }).catch(() => {})
    }
  }, [username])

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(''); setResult(null); setLoading(true)
    try {
      const res = await createProfile({
        ...form,
        age: Number(form.age),
        height_cm: Number(form.height_cm),
        weight_kg: Number(form.weight_kg),
      })
      setResult(res.energy_profile)
      setUsername(form.username)
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to save profile.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page">
      <h1 style={{ marginBottom: 20 }}>My Profile</h1>
      <div className="card" style={{ maxWidth: 480 }}>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <label>Username</label>
            <input value={form.username} onChange={set('username')} required placeholder="e.g. john_doe" />
          </div>
          <div className="grid-2">
            <div>
              <label>Age</label>
              <input type="number" value={form.age} onChange={set('age')} required min={5} max={120} />
            </div>
            <div>
              <label>Gender</label>
              <select value={form.gender} onChange={set('gender')}>
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
            </div>
          </div>
          <div className="grid-2">
            <div>
              <label>Height (cm)</label>
              <input type="number" value={form.height_cm} onChange={set('height_cm')} required min={50} max={300} />
            </div>
            <div>
              <label>Weight (kg)</label>
              <input type="number" value={form.weight_kg} onChange={set('weight_kg')} required min={10} max={500} />
            </div>
          </div>
          <div>
            <label>Activity Level</label>
            <select value={form.activity_level} onChange={set('activity_level')}>
              {ACTIVITY_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          {error && <p className="error-msg">{error}</p>}
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Saving…' : 'Save Profile'}
          </button>
        </form>
      </div>

      {result && (
        <div className="card" style={{ maxWidth: 480, marginTop: 20 }}>
          <h3 style={{ marginBottom: 12 }}>Your Energy Profile</h3>
          <div className="grid-2" style={{ gap: 10 }}>
            {[
              { label: 'BMI', value: result.bmi },
              { label: 'Category', value: result.bmi_category },
              { label: 'BMR', value: `${result.bmr_kcal} kcal` },
              { label: 'TDEE', value: `${result.tdee_kcal} kcal` },
            ].map(({ label, value }) => (
              <div key={label} style={{ background: 'var(--bg)', borderRadius: 8, padding: '10px 14px' }}>
                <div style={{ fontSize: 12, color: 'var(--muted)' }}>{label}</div>
                <div style={{ fontWeight: 700 }}>{value}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
