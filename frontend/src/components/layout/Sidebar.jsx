import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  LayoutDashboard, Scan, History, BarChart2,
  HeartPulse, Zap, Sparkles, Settings,
  CircleHelp, UserRound, LogOut, ChevronLeft, ChevronRight, Leaf,
  PenLine, MessageCircle
} from 'lucide-react'
import { useLang } from '../../context/LanguageContext'
import './Sidebar.css'

export default function Sidebar({ username, onLogout }) {
  const { t } = useLang()

  const NAV = [
    { to: '/app',             label: t.dashboard,       icon: LayoutDashboard, end: true },
    { to: '/app/scan',        label: t.scanner,         icon: Scan },
    { to: '/app/manual',      label: t.manual,          icon: PenLine },
    { to: '/app/history',     label: t.history,         icon: History },
    { to: '/app/analytics',   label: t.analytics,       icon: BarChart2 },
    { to: '/app/bmi',         label: t.bmi,             icon: HeartPulse },
    { to: '/app/energy',      label: t.energy,          icon: Zap },
    { to: '/app/recommendations', label: t.recommendations, icon: Sparkles },
    { to: '/app/chat',        label: t.chat,            icon: MessageCircle },
  ]

  const BOTTOM = [
    { to: '/app/help',     label: t.help,     icon: CircleHelp },
    { to: '/app/settings', label: t.settings, icon: Settings },
  ]
  const [collapsed, setCollapsed] = useState(false)
  const navigate = useNavigate()

  return (
    <motion.aside
      className={`sidebar ${collapsed ? 'sidebar-collapsed' : ''}`}
      animate={{ width: collapsed ? 68 : 256 }}
      transition={{ duration: 0.25, ease: 'easeInOut' }}
    >
      {/* Brand */}
      <div className="sidebar-brand">
        <div className="sidebar-logo">
          <Leaf size={20} strokeWidth={2.5} />
        </div>
        <AnimatePresence>
          {!collapsed && (
            <motion.span
              className="sidebar-brand-name"
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -8 }}
              transition={{ duration: 0.2 }}
            >
              NutriVision AI
            </motion.span>
          )}
        </AnimatePresence>
        <button
          className="sidebar-collapse-btn"
          onClick={() => setCollapsed(!collapsed)}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
      </div>

      {/* User */}
      {username && (
        <div className="sidebar-user">
          <div className="sidebar-avatar">
            {username[0].toUpperCase()}
          </div>
          <AnimatePresence>
            {!collapsed && (
              <motion.div
                className="sidebar-user-info"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                <span className="sidebar-username">{username}</span>
                <span className="sidebar-user-role">{t.member}</span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Main nav */}
      <nav className="sidebar-nav">
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) => `sidebar-link ${isActive ? 'sidebar-link-active' : ''}`}
            title={collapsed ? label : undefined}
          >
            <Icon size={18} strokeWidth={2} />
            <AnimatePresence>
              {!collapsed && (
                <motion.span
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.15 }}
                >
                  {label}
                </motion.span>
              )}
            </AnimatePresence>
          </NavLink>
        ))}
      </nav>

      {/* Bottom nav */}
      <div className="sidebar-bottom">
        {BOTTOM.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) => `sidebar-link ${isActive ? 'sidebar-link-active' : ''}`}
            title={collapsed ? label : undefined}
          >
            <Icon size={18} strokeWidth={2} />
            <AnimatePresence>
              {!collapsed && (
                <motion.span
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.15 }}
                >
                  {label}
                </motion.span>
              )}
            </AnimatePresence>
          </NavLink>
        ))}

        <button
          className="sidebar-link sidebar-logout"
          onClick={() => { onLogout?.(); navigate('/') }}
          title={collapsed ? 'Sign out' : undefined}
        >
          <LogOut size={18} strokeWidth={2} />
          <AnimatePresence>
            {!collapsed && (
              <motion.span
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
              >
                {t.signOut}
              </motion.span>
            )}
          </AnimatePresence>
        </button>
      </div>
    </motion.aside>
  )
}
