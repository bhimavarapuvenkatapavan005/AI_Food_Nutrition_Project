import { NavLink } from 'react-router-dom'
import './Navbar.css'

const links = [
  { to: '/', label: '📊 Dashboard', end: true },
  { to: '/analyze', label: '🔍 Analyze' },
  { to: '/history', label: '📋 History' },
  { to: '/profile', label: '👤 Profile' },
]

export default function Navbar({ username }) {
  return (
    <nav className="navbar">
      <div className="navbar-brand">
        <span className="navbar-logo">🥗</span>
        <span className="navbar-title">NutriAI</span>
      </div>

      {username && (
        <div className="navbar-user">
          <span className="user-avatar">{username[0].toUpperCase()}</span>
          <span className="user-name">{username}</span>
        </div>
      )}

      <ul className="navbar-links">
        {links.map((l) => (
          <li key={l.to}>
            <NavLink
              to={l.to}
              end={l.end}
              className={({ isActive }) =>
                'nav-link' + (isActive ? ' nav-link-active' : '')
              }
            >
              {l.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
