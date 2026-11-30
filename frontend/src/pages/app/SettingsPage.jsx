import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { LogOut, Trash2, Moon, Sun, Monitor } from 'lucide-react'

export default function SettingsPage({ username, setUsername }) {
  const [theme, setTheme] = useState('light')
  const navigate = useNavigate()

  const logout = () => {
    setUsername('')
    localStorage.removeItem('food_app_username')
    navigate('/')
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24, maxWidth: 640 }}>
      <div className="page-header">
        <h1 className="page-title">Settings</h1>
        <p className="page-sub">Manage your account and application preferences.</p>
      </div>

      {/* Account */}
      <motion.div className="card" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <h2 style={{ fontSize: '0.9rem', fontWeight: 700, color: '#293B34', marginBottom: 16 }}>Account</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0', borderBottom: '1px solid #E4EAE4' }}>
            <div>
              <p style={{ fontSize: '0.875rem', fontWeight: 600, color: '#293B34' }}>Username</p>
              <p style={{ fontSize: '0.82rem', color: '#829088' }}>{username}</p>
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0' }}>
            <div>
              <p style={{ fontSize: '0.875rem', fontWeight: 600, color: '#293B34' }}>Sign Out</p>
              <p style={{ fontSize: '0.82rem', color: '#829088' }}>Sign out of your NutriVision AI account</p>
            </div>
            <button className="btn btn-secondary btn-sm" onClick={logout}>
              <LogOut size={14} /> Sign Out
            </button>
          </div>
        </div>
      </motion.div>

      {/* Appearance */}
      <motion.div className="card" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <h2 style={{ fontSize: '0.9rem', fontWeight: 700, color: '#293B34', marginBottom: 16 }}>Appearance</h2>
        <div style={{ display: 'flex', gap: 10 }}>
          {[
            { val: 'light',  label: 'Light',  icon: Sun },
            { val: 'dark',   label: 'Dark',   icon: Moon },
            { val: 'system', label: 'System', icon: Monitor },
          ].map(({ val, label, icon: Icon }) => (
            <button key={val}
              className={`btn btn-sm ${theme === val ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setTheme(val)}>
              <Icon size={14} /> {label}
            </button>
          ))}
        </div>
        <p style={{ fontSize: '0.78rem', color: '#A8B5AF', marginTop: 10 }}>Dark mode is available as a preview. Full dark theme support coming soon.</p>
      </motion.div>

      {/* Privacy */}
      <motion.div className="card" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
        <h2 style={{ fontSize: '0.9rem', fontWeight: 700, color: '#293B34', marginBottom: 16 }}>Privacy & Data</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: '0.875rem', color: '#829088', lineHeight: 1.6 }}>
          <p>Uploaded food images are stored on the server to display in your meal history.</p>
          <p>Your health profile (age, height, weight, activity level) is stored to calculate BMI and energy estimates.</p>
          <p>Meal history and nutrition data are stored per username in a local SQLite database.</p>
          <p>No data is shared with third parties. This is a local academic project.</p>
        </div>
      </motion.div>

      {/* About */}
      <motion.div className="card" style={{ background: '#F7F8F3' }}
        initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
        <h2 style={{ fontSize: '0.9rem', fontWeight: 700, color: '#293B34', marginBottom: 8 }}>About NutriVision AI</h2>
        <p style={{ fontSize: '0.82rem', color: '#829088', lineHeight: 1.6 }}>
          Version 1.0.0 · Final Year Major Project<br />
          AI-Based Food Detection, Calorie Estimation and BMI-Based Dietary Recommendation System
        </p>
      </motion.div>
    </div>
  )
}
