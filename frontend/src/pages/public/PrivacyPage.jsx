import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Leaf, Shield, Database, Image, Trash2, Lock, ArrowLeft } from 'lucide-react'
import './LegalPages.css'

const SECTIONS = [
  {
    icon: Database,
    title: 'Account Information',
    content: `When you create an account, your chosen username is stored locally in the application database (SQLite). No email address or real name is required. Your username is used to associate your meal history and health profile with your account.`,
  },
  {
    icon: Image,
    title: 'Uploaded Food Images',
    content: `Food images you upload for analysis are stored on the server in the uploads directory. These images are used to display your meal history and to run the AI analysis pipeline. Images are associated with your username and meal records.`,
  },
  {
    icon: Database,
    title: 'Meal History & Nutrition Data',
    content: `Analyzed meal results — including detected foods, estimated portion sizes, calorie estimates, and macronutrient data — are stored in a local SQLite database. This data is used to display your meal history, dashboard, and analytics.`,
  },
  {
    icon: Shield,
    title: 'Health Profile Data',
    content: `Your health profile information (age, height, weight, gender, activity level) is stored to calculate BMI, BMR, and TDEE estimates. This information is stored per username in the local database and is not shared externally.`,
  },
  {
    icon: Lock,
    title: 'Data Storage & Security',
    content: `All data is stored in a local SQLite database on the server running this application. This is an academic project running in a local or controlled environment. Standard production security measures such as encryption at rest, HTTPS enforcement, or cloud security controls may not be fully implemented. Do not store sensitive personal information beyond what is needed for the application to function.`,
  },
  {
    icon: Trash2,
    title: 'Data Deletion',
    content: `You can delete individual meals from your history using the delete option in the Meal History page. To remove your account and all associated data, contact the project administrator or delete the database file directly if you have server access. There is no automated account deletion feature in this version.`,
  },
  {
    icon: Shield,
    title: 'Third-Party Sharing',
    content: `No data is shared with third parties. NutriVision AI is an academic project. No analytics services, advertising networks, or external APIs receive your personal data. The nutrition database used is a local JSON file included with the project.`,
  },
]

const fade = (delay = 0) => ({
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.4, delay },
})

export default function PrivacyPage() {
  return (
    <div className="legal-page">
      {/* Navbar */}
      <header className="legal-nav">
        <Link to="/" className="legal-nav-brand">
          <div className="legal-nav-logo"><Leaf size={16} strokeWidth={2.5} /></div>
          <span>NutriVision AI</span>
        </Link>
        <Link to="/" className="btn btn-ghost btn-sm">
          <ArrowLeft size={14} /> Back to Home
        </Link>
      </header>

      <div className="legal-content">
        <motion.div className="legal-header" {...fade(0)}>
          <div className="legal-header-icon">
            <Shield size={28} />
          </div>
          <span className="legal-eyebrow">LEGAL</span>
          <h1 className="legal-title">Privacy Policy</h1>
          <p className="legal-sub">
            This page explains what information NutriVision AI collects, how it is stored, and how it is used.
            This is an academic project. Please read this carefully.
          </p>
          <p className="legal-date">Last updated: 2025</p>
        </motion.div>

        <motion.div className="legal-alert" {...fade(0.1)}>
          <Shield size={16} />
          <p>
            NutriVision AI is a final-year academic project. It is not a commercial product.
            Data handling practices reflect the scope of an educational project and may not meet
            the standards of a production application.
          </p>
        </motion.div>

        <div className="legal-sections">
          {SECTIONS.map((s, i) => (
            <motion.div key={s.title} className="legal-section" {...fade(0.1 + i * 0.05)}>
              <div className="legal-section-icon">
                <s.icon size={18} />
              </div>
              <div className="legal-section-body">
                <h2 className="legal-section-title">{s.title}</h2>
                <p className="legal-section-text">{s.content}</p>
              </div>
            </motion.div>
          ))}
        </div>

        <motion.div className="legal-footer-note" {...fade(0.5)}>
          <p>
            If you have questions about data handling in this project, please contact the project author
            through your institution's academic channels.
          </p>
          <div className="legal-footer-links">
            <Link to="/terms">Terms of Use</Link>
            <Link to="/login">Sign In</Link>
            <Link to="/">Home</Link>
          </div>
        </motion.div>
      </div>

      {/* Footer */}
      <footer className="legal-page-footer">
        <p>NutriVision AI — Final Year Major Project. For educational purposes only.</p>
      </footer>
    </div>
  )
}
