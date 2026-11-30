import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Leaf, Eye, EyeOff, ArrowRight, Loader } from 'lucide-react'
import './AuthPages.css'

export default function LoginPage({ setUsername }) {
  const [form, setForm] = useState({ username: '', password: '' })
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }))

  const submit = async e => {
    e.preventDefault()
    setError('')
    if (!form.username.trim()) return setError('Please enter your username.')
    if (!form.password) return setError('Please enter your password.')
    setLoading(true)
    // Simulate auth — backend uses username-based profile, no password auth yet
    await new Promise(r => setTimeout(r, 600))
    setUsername(form.username.trim())
    navigate('/app')
  }

  return (
    <div className="auth-page">
      <div className="auth-left">
        <div className="auth-left-content">
          <div className="auth-brand">
            <div className="auth-logo"><Leaf size={20} strokeWidth={2.5} /></div>
            <span>NutriVision AI</span>
          </div>
          <h2 className="auth-left-title">See Your Food.<br />Understand Your Nutrition.</h2>
          <p className="auth-left-sub">AI-powered food recognition, portion estimation, and personalized dietary insights.</p>
          <div className="auth-food-preview">
            <div className="auth-food-emoji">🍛</div>
            <div className="auth-food-tags">
              <span className="auth-tag">Biryani detected</span>
              <span className="auth-tag">~480 kcal</span>
              <span className="auth-tag">~320 g</span>
            </div>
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
            <h1 className="auth-form-title">Welcome back</h1>
            <p className="auth-form-sub">Sign in to continue to NutriVision AI</p>
          </div>

          <form onSubmit={submit} className="auth-form" noValidate>
            <div className="form-group">
              <label className="form-label">Username</label>
              <input
                className="form-input"
                type="text"
                placeholder="Enter your username"
                value={form.username}
                onChange={set('username')}
                autoComplete="username"
                autoFocus
              />
            </div>

            <div className="form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label className="form-label">Password</label>
                <Link to="/forgot-password" style={{ fontSize: '0.78rem', color: '#829088', fontWeight: 500 }}>Forgot password?</Link>
              </div>
              <div className="input-pw-wrap">
                <input
                  className="form-input"
                  type={showPw ? 'text' : 'password'}
                  placeholder="Enter your password"
                  value={form.password}
                  onChange={set('password')}
                  autoComplete="current-password"
                />
                <button type="button" className="pw-toggle" onClick={() => setShowPw(!showPw)}>
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {error && (
              <motion.p className="auth-error" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                {error}
              </motion.p>
            )}

            <button type="submit" className="btn btn-primary btn-lg auth-submit" disabled={loading}>
              {loading ? <><Loader size={16} className="spin" /> Signing in…</> : <>Sign In <ArrowRight size={16} /></>}
            </button>
          </form>

          <p className="auth-switch">
            Don't have an account? <Link to="/register">Create one</Link>
          </p>
          <p className="auth-switch" style={{ marginTop: 4 }}>
            <Link to="/" style={{ color: '#829088', fontSize: '0.82rem' }}>← Back to home</Link>
          </p>
        </motion.div>
      </div>
    </div>
  )
}
