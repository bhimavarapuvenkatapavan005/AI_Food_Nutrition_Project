import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { getProfile, getDashboard } from '../../services/api'

function EnergyRing({ consumed, target, color = '#F2B66D' }) {
  const pct = target ? Math.min((consumed / target) * 100, 100) : 0
  const r = 60, circ = 2 * Math.PI * r
  return (
    <div style={{ position: 'relative', width: 148, height: 148 }}>
      <svg width="148" height="148" viewBox="0 0 148 148">
        <circle cx="74" cy="74" r={r} fill="none" stroke="#E4EAE4" strokeWidth="12" />
        <motion.circle cx="74" cy="74" r={r} fill="none" stroke={color} strokeWidth="12"
          strokeLinecap="round" strokeDasharray={circ}
          initial={{ strokeDashoffset: circ }}
          animate={{ strokeDashoffset: circ - (pct / 100) * circ }}
          transition={{ duration: 1, ease: 'easeOut', delay: 0.3 }}
          transform="rotate(-90 74 74)" />
      </svg>
      <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', textAlign: 'center' }}>
        <span style={{ display: 'block', fontSize: '1.5rem', fontWeight: 800, color: '#293B34', lineHeight: 1 }}>{Math.round(pct)}%</span>
        <span style={{ fontSize: '0.7rem', color: '#829088' }}>of target</span>
      </div>
    </div>
  )
}

export default function EnergyPage({ username }) {
  const [profile, setProfile] = useState(null)
  const [today, setToday] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!username) return
    Promise.all([getProfile(username), getDashboard(username)])
      .then(([p, d]) => { setProfile(p); setToday(d?.today) })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [username])

  if (loading) return <div className="loading-box"><div className="spinner" /></div>

  if (!profile) return (
    <div className="card empty-state">
      <div className="empty-icon">⚡</div>
      <p className="empty-title">No profile found.</p>
      <p className="empty-desc">Set up your health profile to see your daily energy estimates.</p>
      <Link to="/app/bmi" className="btn btn-primary" style={{ marginTop: 8 }}>Set Up Profile</Link>
    </div>
  )

  const consumed = today?.calories_consumed || 0
  const tdee = profile.tdee_kcal || 0
  const remaining = Math.max(0, tdee - consumed)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24, maxWidth: 800 }}>
      <div className="page-header">
        <h1 className="page-title">Daily Energy</h1>
        <p className="page-sub">Your estimated daily energy needs based on your profile.</p>
      </div>

      {/* Summary cards */}
      <div className="grid-3">
        {[
          { label: 'BMR', val: `${Math.round(profile.bmr_kcal)} kcal`, desc: 'Basal Metabolic Rate', color: '#6C9CE8' },
          { label: 'TDEE', val: `${Math.round(tdee)} kcal`, desc: 'Total Daily Energy Expenditure', color: '#153D35' },
          { label: 'Consumed Today', val: `${Math.round(consumed)} kcal`, desc: 'From analyzed meals', color: '#F2B66D' },
        ].map((s, i) => (
          <motion.div key={s.label} className="stat-card"
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}>
            <div className="stat-value" style={{ color: s.color }}>{s.val}</div>
            <div className="stat-label">{s.label}</div>
            <p style={{ fontSize: '0.75rem', color: '#A8B5AF', marginTop: 4 }}>{s.desc}</p>
          </motion.div>
        ))}
      </div>

      {/* Progress */}
      <motion.div className="card" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
        <h2 style={{ fontSize: '0.9rem', fontWeight: 700, color: '#293B34', marginBottom: 20 }}>Today's Energy Progress</h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: 40, flexWrap: 'wrap' }}>
          <EnergyRing consumed={consumed} target={tdee} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <span style={{ fontSize: '0.78rem', color: '#829088' }}>Consumed</span>
              <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#F2B66D' }}>{Math.round(consumed)} kcal</div>
            </div>
            <div>
              <span style={{ fontSize: '0.78rem', color: '#829088' }}>Remaining</span>
              <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#153D35' }}>{Math.round(remaining)} kcal</div>
            </div>
            <div>
              <span style={{ fontSize: '0.78rem', color: '#829088' }}>Daily Target (TDEE)</span>
              <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#293B34' }}>{Math.round(tdee)} kcal</div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Calculation explanation */}
      <motion.div className="card" style={{ background: '#F7F8F3' }}
        initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
        <h2 style={{ fontSize: '0.9rem', fontWeight: 700, color: '#293B34', marginBottom: 12 }}>How It's Calculated</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: '0.875rem', color: '#829088' }}>
          <p><strong style={{ color: '#293B34' }}>Formula:</strong> Mifflin-St Jeor equation</p>
          <p><strong style={{ color: '#293B34' }}>Inputs:</strong> Age {profile.age} · Height {profile.height_cm} cm · Weight {profile.weight_kg} kg · {profile.gender}</p>
          <p><strong style={{ color: '#293B34' }}>Activity:</strong> {profile.activity_level?.replace(/_/g, ' ')}</p>
          <p style={{ fontSize: '0.78rem', color: '#A8B5AF', marginTop: 4 }}>
            TDEE = BMR × activity factor. These are estimates. Individual energy needs vary based on many factors not captured here.
          </p>
        </div>
      </motion.div>
    </div>
  )
}
