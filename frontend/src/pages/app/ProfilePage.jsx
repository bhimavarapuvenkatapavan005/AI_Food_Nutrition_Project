import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Save, Loader, UserRound } from 'lucide-react'
import { getProfile, saveProfile } from '../../services/api'

export default function ProfilePage({ username, setUsername }) {
  const [form, setForm] = useState({ age: '', gender: 'male', height_cm: '', weight_kg: '', activity_level: 'moderately_active' })
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!username) return
    getProfile(username)
      .then(p => setForm(p ? {
        age: p.age, gender: p.gender,
        height_cm: p.height_cm, weight_kg: p.weight_kg,
        activity_level: p.activity_level
      } : form))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [username])

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }))

  const submit = async e => {
    e.preventDefault()
    setSaving(true); setMsg('')
    try {
      await saveProfile({ username, ...form, age: +form.age, height_cm: +form.height_cm, weight_kg: +form.weight_kg })
      setMsg('Profile updated successfully.')
    } catch (err) {
      setMsg(err.response?.data?.detail || 'Failed to update profile.')
    } finally { setSaving(false) }
  }

  if (loading) return <div className="loading-box"><div className="spinner" /></div>

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24, maxWidth: 640 }}>
      <div className="page-header">
        <h1 className="page-title">My Profile</h1>
        <p className="page-sub">Manage your personal details and body information.</p>
      </div>

      {/* Avatar */}
      <motion.div className="card" style={{ display: 'flex', alignItems: 'center', gap: 16 }}
        initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <div style={{ width: 64, height: 64, background: '#153D35', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.6rem', fontWeight: 800, color: '#D8F3DC', flexShrink: 0 }}>
          {username?.[0]?.toUpperCase()}
        </div>
        <div>
          <p style={{ fontWeight: 700, color: '#293B34', fontSize: '1rem' }}>{username}</p>
          <p style={{ fontSize: '0.82rem', color: '#829088' }}>NutriVision AI Member</p>
        </div>
      </motion.div>

      <motion.div className="card" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <h2 style={{ fontSize: '0.9rem', fontWeight: 700, color: '#293B34', marginBottom: 20 }}>Body Information</h2>
        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Age</label>
              <input className="form-input" type="number" min="5" max="120" value={form.age} onChange={set('age')} placeholder="e.g. 22" />
            </div>
            <div className="form-group">
              <label className="form-label">Gender</label>
              <select className="form-select" value={form.gender} onChange={set('gender')}>
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
            </div>
          </div>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Height (cm)</label>
              <input className="form-input" type="number" min="50" max="300" value={form.height_cm} onChange={set('height_cm')} placeholder="e.g. 170" />
            </div>
            <div className="form-group">
              <label className="form-label">Weight (kg)</label>
              <input className="form-input" type="number" min="10" max="500" value={form.weight_kg} onChange={set('weight_kg')} placeholder="e.g. 65" />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Activity Level</label>
            <select className="form-select" value={form.activity_level} onChange={set('activity_level')}>
              <option value="sedentary">Sedentary — Little or no exercise</option>
              <option value="lightly_active">Lightly Active — 1–3 days/week</option>
              <option value="moderately_active">Moderately Active — 3–5 days/week</option>
              <option value="very_active">Very Active — 6–7 days/week</option>
              <option value="extra_active">Extra Active — Very hard exercise/physical job</option>
            </select>
          </div>

          {msg && <div className={`alert ${msg.includes('success') ? 'alert-success' : 'alert-error'}`}>{msg}</div>}

          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? <><Loader size={16} className="spin" /> Saving…</> : <><Save size={16} /> Save Changes</>}
          </button>
        </form>
      </motion.div>
    </div>
  )
}
