import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Leaf, Eye, EyeOff, ArrowRight, Loader, CheckCircle } from 'lucide-react'
import './AuthPages.css'

export default function RegisterPage({ setUsername }) {
  const [form, setForm] = useState({ username: '', password: '', confirm: '' })
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const navigate = useNavigate()

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }))

  const validate = () => {
    const e = {}
    if (!form.username.trim() || form.username.length < 2) e.username = 'Username must be at least 2 characters.'
    if (form.password.length < 6) e.password = 'Password must be at least 6 characters.'
    if (form.password !== form.confirm) e.confirm = 'Passwords do not match.'
    return e
  }

  const submit = async ev => {
    ev.preventDefault()
    const e = validate()
    if (Object.keys(e).length) return setErrors(e)
    setErrors({})
    setLoading(true)
    await new Promise(r => setTimeout(r, 600))
    setUsername(form.username.trim())
    navigate('/app/bmi')
  }

  const pwStrength = pw => {
    if (!pw) return 0
    let s = 0
    if (pw.length >= 6) s++
    if (pw.length >= 10) s++
    if (/[A-Z]/.test(pw)) s++
    if (/[0-9]/.test(pw)) s++
    return s
  }
  const strength = pwStrength(form.password)
  const strengthLabel = ['', 'Weak', 'Fair', 'Good', 'Strong'][strength]
  const strengthColor = ['', '#E8A08B', '#F2B66D', '#76BD91', '#153D35'][strength]

  return (
    <div className="auth-page">
      <div className="auth-left">
        <div className="auth-left-content">
          <div className="auth-brand">
            <div className="auth-logo"><Leaf size={20} strokeWidth={2.5} /></div>
            <span>NutriVision AI</span>
          </div>
          <h2 className="auth-left-title">Start Your Nutrition Journey</h2>
          <p className="auth-left-sub">Create your account and set up your health profile to get personalized nutrition insights.</p>
          <div className="auth-steps-preview">
            {['Create account', 'Set up health profile', 'Analyze your first meal'].map((s, i) => (
              <div key={s} className="auth-step-item">
                <div className="auth-step-num">{i + 1}</div>
                <span>{s}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="auth-right">
        <motion.div
          className="auth-form-wrap"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <div className="auth-form-header">
            <h1 className="auth-form-title">Create account</h1>
            <p className="auth-form-sub">Join NutriVision AI — it's free</p>
          </div>

          <form onSubmit={submit} className="auth-form" noValidate>
            <div className="form-group">
              <label className="form-label">Username</label>
              <input
                className={`form-input ${errors.username ? 'input-error' : ''}`}
                type="text"
                placeholder="Choose a username"
                value={form.username}
                onChange={set('username')}
                autoFocus
              />
              {errors.username && <span className="form-error">{errors.username}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">Password</label>
              <div className="input-pw-wrap">
                <input
                  className={`form-input ${errors.password ? 'input-error' : ''}`}
                  type={showPw ? 'text' : 'password'}
                  placeholder="Create a password"
                  value={form.password}
                  onChange={set('password')}
                />
                <button type="button" className="pw-toggle" onClick={() => setShowPw(!showPw)}>
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {form.password && (
                <div className="pw-strength">
                  <div className="pw-strength-bar">
                    {[1,2,3,4].map(n => (
                      <div key={n} className="pw-strength-seg"
                        style={{ background: n <= strength ? strengthColor : '#E4EAE4' }} />
                    ))}
                  </div>
                  <span style={{ color: strengthColor }}>{strengthLabel}</span>
                </div>
              )}
              {errors.password && <span className="form-error">{errors.password}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">Confirm Password</label>
              <div className="input-pw-wrap">
                <input
                  className={`form-input ${errors.confirm ? 'input-error' : ''}`}
                  type={showPw ? 'text' : 'password'}
                  placeholder="Repeat your password"
                  value={form.confirm}
                  onChange={set('confirm')}
                />
                {form.confirm && form.confirm === form.password && (
                  <CheckCircle size={16} style={{ position: 'absolute', right: 12, color: '#76BD91' }} />
                )}
              </div>
              {errors.confirm && <span className="form-error">{errors.confirm}</span>}
            </div>

            <button type="submit" className="btn btn-primary btn-lg auth-submit" disabled={loading}>
              {loading ? <><Loader size={16} className="spin" /> Creating account…</> : <>Create Account <ArrowRight size={16} /></>}
            </button>
          </form>

          <p className="auth-switch">
            Already have an account? <Link to="/login">Sign in</Link>
          </p>
          <p className="auth-switch" style={{ marginTop: 4 }}>
            <Link to="/" style={{ color: '#829088', fontSize: '0.82rem' }}>← Back to home</Link>
          </p>
        </motion.div>
      </div>
    </div>
  )
}
