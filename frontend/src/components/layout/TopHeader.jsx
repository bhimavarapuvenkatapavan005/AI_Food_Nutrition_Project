import { useState, useRef, useEffect } from 'react'
import { useLocation, Link } from 'react-router-dom'
import { UserRound, Menu, Globe, ChevronDown } from 'lucide-react'
import { useLang } from '../../context/LanguageContext'
import './TopHeader.css'

export default function TopHeader({ username, onMenuToggle }) {
  const { pathname } = useLocation()
  const { lang, changeLang, t, languages } = useLang()
  const [open, setOpen] = useState(false)
  const dropRef = useRef()

  const title = t.pageTitle?.[pathname] || 'NutriVision AI'

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e) => { if (dropRef.current && !dropRef.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  return (
    <header className="top-header">
      <div className="top-header-left">
        <button className="mobile-menu-btn" onClick={onMenuToggle} aria-label="Toggle menu">
          <Menu size={20} />
        </button>
        <h1 className="top-header-title">{title}</h1>
      </div>
      <div className="top-header-right">
        {/* Language Switcher */}
        <div ref={dropRef} style={{ position: 'relative' }}>
          <button
            onClick={() => setOpen(!open)}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '6px 12px', borderRadius: 8, border: '1.5px solid var(--border)',
              background: 'white', cursor: 'pointer', fontSize: '0.82rem',
              fontWeight: 600, color: 'var(--text-primary)', transition: 'all 0.15s',
            }}
            title={t.language}
          >
            <Globe size={15} />
            <span>{languages[lang]?.flag} {languages[lang]?.name}</span>
            <ChevronDown size={13} style={{ opacity: 0.6, transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
          </button>

          {open && (
            <div style={{
              position: 'absolute', top: '110%', right: 0, zIndex: 999,
              background: 'white', border: '1px solid var(--border)',
              borderRadius: 12, boxShadow: 'var(--shadow-lg)',
              minWidth: 160, overflow: 'hidden',
            }}>
              {Object.entries(languages).map(([code, info]) => (
                <button
                  key={code}
                  onClick={() => { changeLang(code); setOpen(false) }}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 10,
                    width: '100%', padding: '10px 16px', border: 'none',
                    background: lang === code ? 'var(--mint)' : 'transparent',
                    cursor: 'pointer', fontSize: '0.85rem', fontWeight: lang === code ? 700 : 400,
                    color: lang === code ? 'var(--forest)' : 'var(--text-primary)',
                    textAlign: 'left', transition: 'background 0.1s',
                  }}
                  onMouseEnter={e => { if (lang !== code) e.currentTarget.style.background = '#F7F8F3' }}
                  onMouseLeave={e => { if (lang !== code) e.currentTarget.style.background = 'transparent' }}
                >
                  <span style={{ fontSize: '1.1rem' }}>{info.flag}</span>
                  {info.name}
                  {lang === code && <span style={{ marginLeft: 'auto', fontSize: '0.75rem' }}>✓</span>}
                </button>
              ))}
            </div>
          )}
        </div>

        {username && (
          <Link to="/app/profile" className="top-header-user">
            <div className="top-header-avatar">
              {username[0].toUpperCase()}
            </div>
            <span className="top-header-username">{username}</span>
          </Link>
        )}
      </div>
    </header>
  )
}
