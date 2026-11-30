import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Save, Loader, Info } from 'lucide-react'
import { getProfile, saveProfile } from '../../services/api'
import './BMIPage.css'

const ACTIVITY_OPTIONS = [
  { value: 'sedentary',          label: 'Sedentary',           desc: 'Little or no exercise' },
  { value: 'lightly_active',     label: 'Lightly Active',      desc: '1–3 days/week' },
  { value: 'moderately_active',  label: 'Moderately Active',   desc: '3–5 days/week' },
  { value: 'very_active',        label: 'Very Active',         desc: '6–7 days/week' },
  { value: 'extra_active',       label: 'Extra Active',        desc: 'Very hard exercise/physical job' },
]

function BMIScale({ bmi }) {
  if (!bmi) return null
  // Clamp position 0–100% across range 15–40
  const pct = Math.min(Math.max(((bmi - 15) / 25) * 100, 0), 100)
  const cat = bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Normal weight' : bmi < 30 ? 'Overweight' : 'Obese'
  const catColor = bmi < 18.5 ? '#6C9CE8' : bmi < 25 ? '#76BD91' : bmi < 30 ? '#F2B66D' : '#E8A08B'

  return (
    <div className="bmi-scale-wrap">
      <div className="bmi-scale-bar">
        <div className="bmi-scale-seg" style={{ flex: 3.5, background: '#EBF3FF' }} />
        <div className="bmi-scale-seg" style={{ flex: 6.5, background: '#D8F3DC' }} />
        <div className="bmi-scale-seg" style={{ flex: 5,   background: '#FFF0D6' }} />
        <div className="bmi-scale-seg" style={{ flex: 10,  background: '#FFE8E0' }} />
        <motion.div
          className="bmi-scale-marker"
          style={{ left: `${pct}%`, background: catColor }}
          initial={{ left: '0%' }}
          animate={{ left: `${pct}%` }}
          transition={{ duration: 0.8, ease: 'easeOut', delay: 0.3 }}
        />
      </div>
      <div className="bmi-scale-labels">
        <span>15</span><span>18.5</span><span>25</span><span>30</span><span>40</span>
      </div>
      <div className="bmi-scale-cats">
        <span style={{ color: '#6C9CE8' }}>Underweight</span>
        <span style={{ color: '#76BD91' }}>Normal</span>
        <span style={{ color: '#F2B66D' }}>Overweight</span>
        <span style={{ color: '#E8A08B' }}>Obese</span>
      </div>
      <div className="bmi-result">
        <span className="bmi-val">{bmi.toFixed(1)}</span>
        <span className="bmi-cat" style={{ color: catColor }}>{cat}</span>
      </div>
    </div>
  )
}

export default function BMIPage({ username, setUsername }) {
  const [form, setForm] = useState({ age: '', gender: 'male', height_cm: '', weight_kg: '', activity_level: 'moderately_active' })
  const [profile, setProfile] = useState(null)
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')
  const [errors, setErrors] = useState({})

  useEffect(() => {
    if (!username) return
    getProfile(username).then(p => {
      if (!p) return
      setProfile(p)
      setForm({
        age: p.age, gender: p.gender,
        height_cm: p.height_cm, weight_kg: p.weight_kg,
        activity_level: p.activity_level
      })
    }).catch(() => {})
  }, [username])

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }))

  const validate = () => {
    const e = {}
    if (!form.age || form.age < 5 || form.age > 120) e.age = 'Age must be 5–120.'
    if (!form.height_cm || form.height_cm < 50 || form.height_cm > 300) e.height_cm = 'Height must be 50–300 cm.'
    if (!form.weight_kg || form.weight_kg < 10 || form.weight_kg > 500) e.weight_kg = 'Weight must be 10–500 kg.'
    return e
  }

  const submit = async e => {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length) return setErrors(errs)
    setErrors({}); setSaving(true); setMsg('')
    try {
      const res = await saveProfile({ username, ...form, age: +form.age, height_cm: +form.height_cm, weight_kg: +form.weight_kg })
      setProfile(res.energy_profile)
      setMsg('Profile saved successfully.')
      if (setUsername) setUsername(username)
    } catch (err) {
      setMsg(err.response?.data?.detail || 'Failed to save profile.')
    } finally { setSaving(false) }
  }

  return (
    <div className="bmi-page">
      <div className="page-header">
        <h1 className="page-title">BMI & Health Profile</h1>
        <p className="page-sub">Enter your details to calculate BMI and estimated daily energy needs.</p>
      </div>

      <div className="bmi-layout">
        {/* Form */}
        <motion.div className="card" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
          <h2 style={{ fontSize: '0.9rem', fontWeight: 700, color: '#293B34', marginBottom: 20 }}>Health Profile</h2>
          <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Age</label>
                <input className={`form-input ${errors.age ? 'input-error' : ''}`} type="number" min="5" max="120"
                  placeholder="e.g. 22" value={form.age} onChange={set('age')} />
                {errors.age && <span className="form-error">{errors.age}</span>}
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
                <input className={`form-input ${errors.height_cm ? 'input-error' : ''}`} type="number" min="50" max="300"
                  placeholder="e.g. 170" value={form.height_cm} onChange={set('height_cm')} />
                {errors.height_cm && <span className="form-error">{errors.height_cm}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">Weight (kg)</label>
                <input className={`form-input ${errors.weight_kg ? 'input-error' : ''}`} type="number" min="10" max="500"
                  placeholder="e.g. 65" value={form.weight_kg} onChange={set('weight_kg')} />
                {errors.weight_kg && <span className="form-error">{errors.weight_kg}</span>}
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Activity Level</label>
              <div className="activity-options">
                {ACTIVITY_OPTIONS.map(o => (
                  <label key={o.value} className={`activity-option ${form.activity_level === o.value ? 'activity-selected' : ''}`}>
                    <input type="radio" name="activity" value={o.value} checked={form.activity_level === o.value}
                      onChange={set('activity_level')} style={{ display: 'none' }} />
                    <span className="activity-label">{o.label}</span>
                    <span className="activity-desc">{o.desc}</span>
                  </label>
                ))}
              </div>
            </div>

            {msg && (
              <div className={`alert ${msg.includes('success') ? 'alert-success' : 'alert-error'}`}>{msg}</div>
            )}

            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? <><Loader size={16} className="spin" /> Saving…</> : <><Save size={16} /> Save Profile</>}
            </button>
          </form>
        </motion.div>

        {/* BMI result */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {profile?.bmi && (
            <motion.div className="card" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
              <h2 style={{ fontSize: '0.9rem', fontWeight: 700, color: '#293B34', marginBottom: 16 }}>BMI Result</h2>
              <BMIScale bmi={profile.bmi} />
              <div className="alert alert-info" style={{ marginTop: 16 }}>
                <Info size={15} />
                <span>BMI is a screening measure based on height and weight. It does not directly measure body fat or provide a complete picture of health.</span>
              </div>
            </motion.div>
          )}

          {profile?.bmr_kcal && (
            <motion.div className="card" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
              <h2 style={{ fontSize: '0.9rem', fontWeight: 700, color: '#293B34', marginBottom: 16 }}>Energy Estimates</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {[
                  { label: 'BMR (Basal Metabolic Rate)', val: `${Math.round(profile.bmr_kcal)} kcal/day`, desc: 'Calories needed at complete rest' },
                  { label: 'TDEE (Total Daily Energy Expenditure)', val: `${Math.round(profile.tdee_kcal)} kcal/day`, desc: 'Estimated daily calorie need with activity' },
                ].map(s => (
                  <div key={s.label} style={{ background: '#F7F8F3', borderRadius: 12, padding: '14px 16px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.82rem', color: '#829088' }}>{s.label}</span>
                      <span style={{ fontSize: '1.1rem', fontWeight: 800, color: '#153D35' }}>{s.val}</span>
                    </div>
                    <p style={{ fontSize: '0.75rem', color: '#A8B5AF', marginTop: 4 }}>{s.desc}</p>
                  </div>
                ))}
              </div>
              <p style={{ fontSize: '0.75rem', color: '#A8B5AF', marginTop: 12 }}>
                Calculated using the Mifflin-St Jeor formula. These are estimates and individual needs may vary.
              </p>
            </motion.div>
          )}

          {!profile && (
            <div className="card empty-state">
              <div className="empty-icon">📋</div>
              <p className="empty-title">No profile yet.</p>
              <p className="empty-desc">Fill in your details and save to calculate your BMI and energy needs.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
