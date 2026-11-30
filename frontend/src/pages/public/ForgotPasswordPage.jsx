import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Leaf, ArrowLeft, Mail, Loader, CheckCircle, AlertCircle } from 'lucide-react'
import './AuthPages.css'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState('idle') // idle | loading | success | error
  const [error, setError] = useState('')

  const submit = async e => {
    e.preventDefault()
    if (!email.trim()) return setError('Please enter your email address.')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError('Please enter a valid email address.')
    setError('')
    setStatus('loading')
    // Password reset is not implemented in the backend yet
    await new Promise(r => setTimeout(r, 800))
    setStatus('error')
    setError('Password reset is not available in this version. Please contact the project administrator.')
  }

  return (
    <div className="auth-page auth-page-centered">
      <motion.div
        className="auth-form-wrap auth-form-wrap-solo"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        {/* Brand */}
        <Link to="/" className="auth-brand-solo">
          <div className="auth-logo"><Leaf size={18} strokeWidth={2.5} /></div>
          <span>NutriVision AI</span>
        </Link>

        <AnimatePresence mode="wait">
          {status === 'success' ? (
            <motion.div
              key="success"
              className="forgot-success"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3 }}
            >
              <div className="forgot-success-icon">
                <CheckCircle size={40} strokeWidth={1.5} />
              </div>
              <h2 className="auth-form-title">Check your email</h2>
              <p className="auth-form-sub">
                If an account exists for <strong>{email}</strong>, reset instructions have been sent.
              </p>
              <Link to="/login" className="btn btn-primary btn-lg auth-submit" style={{ marginTop: 8 }}>
                Back to Sign In
              </Link>
            </motion.div>
          ) : (
            <motion.div key="form" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <div className="auth-form-header">
                <h1 className="auth-form-title">Forgot password?</h1>
                <p className="auth-form-sub">
                  Enter your email and we'll send reset instructions.
                </p>
              </div>

              <form onSubmit={submit} className="auth-form" noValidate>
                <div className="form-group">
                  <label className="form-label">Email address</label>
                  <div className="input-icon-wrap">
                    <Mail size={16} className="input-icon" />
                    <input
                      className={`form-input input-with-icon ${error ? 'input-error' : ''}`}
                      type="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={e => { setEmail(e.target.value); setError('') }}
                      autoFocus
                      autoComplete="email"
                    />
                  </div>
                  {error && (
                    <motion.span className="form-error" style={{ display: 'flex', alignItems: 'center', gap: 4 }}
                      initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                      <AlertCircle size={13} /> {error}
                    </motion.span>
                  )}
                </div>

                <button
                  type="submit"
                  className="btn btn-primary btn-lg auth-submit"
                  disabled={status === 'loading'}
                >
                  {status === 'loading'
                    ? <><Loader size={16} className="spin" /> Sending…</>
                    : 'Send Reset Instructions'
                  }
                </button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>

        <p className="auth-switch" style={{ marginTop: 20 }}>
          <Link to="/login" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#829088', fontSize: '0.875rem' }}>
            <ArrowLeft size={14} /> Back to Sign In
          </Link>
        </p>
      </motion.div>
    </div>
  )
}
