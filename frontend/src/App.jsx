import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useState } from 'react'
import '../src/styles/design-system.css'

// Layout
import Sidebar from './components/layout/Sidebar'
import TopHeader from './components/layout/TopHeader'

// Public pages
import LandingPage          from './pages/public/LandingPage'
import LoginPage            from './pages/public/LoginPage'
import RegisterPage         from './pages/public/RegisterPage'
import ForgotPasswordPage   from './pages/public/ForgotPasswordPage'
import PrivacyPage          from './pages/public/PrivacyPage'
import TermsPage            from './pages/public/TermsPage'

// App pages
import DashboardPage        from './pages/app/DashboardPage'
import ScannerPage          from './pages/app/ScannerPage'
import AnalysisPage         from './pages/app/AnalysisPage'
import HistoryPage          from './pages/app/HistoryPage'
import AnalyticsPage        from './pages/app/AnalyticsPage'
import BMIPage              from './pages/app/BMIPage'
import EnergyPage           from './pages/app/EnergyPage'
import RecommendationsPage  from './pages/app/RecommendationsPage'
import ProfilePage          from './pages/app/ProfilePage'
import SettingsPage         from './pages/app/SettingsPage'
import HelpPage             from './pages/app/HelpPage'
import ManualEntryPage      from './pages/app/ManualEntryPage'
import ChatbotPage          from './pages/app/ChatbotPage'

import { useUsername } from './hooks/useUsername'

function AppShell({ username, setUsername }) {
  const [mobileOpen, setMobileOpen] = useState(false)

  const handleLogout = () => {
    setUsername('')
    localStorage.removeItem('food_app_username')
  }

  return (
    <div className="app-shell">
      <Sidebar
        username={username}
        onLogout={handleLogout}
        className={mobileOpen ? 'mobile-open' : ''}
      />
      <div className="app-main">
        <TopHeader
          username={username}
          onMenuToggle={() => setMobileOpen(!mobileOpen)}
        />
        <div className="page-content">
          <Routes>
            <Route path=""              element={<DashboardPage       username={username} />} />
            <Route path="scan"          element={<ScannerPage         username={username} />} />
            <Route path="analysis"      element={<AnalysisPage />} />
            <Route path="history"       element={<HistoryPage         username={username} />} />
            <Route path="analytics"     element={<AnalyticsPage       username={username} />} />
            <Route path="bmi"           element={<BMIPage             username={username} setUsername={setUsername} />} />
            <Route path="energy"        element={<EnergyPage          username={username} />} />
            <Route path="recommendations" element={<RecommendationsPage username={username} />} />
            <Route path="manual"        element={<ManualEntryPage     username={username} />} />
            <Route path="chat"          element={<ChatbotPage         username={username} />} />
            <Route path="profile"       element={<ProfilePage         username={username} setUsername={setUsername} />} />
            <Route path="settings"      element={<SettingsPage        username={username} setUsername={setUsername} />} />
            <Route path="help"          element={<HelpPage />} />
          </Routes>
        </div>
      </div>
    </div>
  )
}

export default function App() {
  const [username, setUsername] = useUsername()

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/"               element={<LandingPage />} />
        <Route path="/login"          element={<LoginPage    setUsername={setUsername} />} />
        <Route path="/register"       element={<RegisterPage setUsername={setUsername} />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/privacy"        element={<PrivacyPage />} />
        <Route path="/terms"          element={<TermsPage />} />
        <Route
          path="/app/*"
          element={
            username
              ? <AppShell username={username} setUsername={setUsername} />
              : <Navigate to="/login" replace />
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
