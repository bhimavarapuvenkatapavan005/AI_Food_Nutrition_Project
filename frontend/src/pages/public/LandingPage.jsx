import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Leaf, Scan, ChartNoAxesCombined, Sparkles, HeartPulse, Zap,
  ChevronDown, ChevronUp, ArrowRight, Camera, Brain, Utensils,
  Menu, X
} from 'lucide-react'
import './LandingPage.css'

const NAV_LINKS = ['How It Works', 'Features', 'About']

const FEATURES = [
  { icon: Scan,               title: 'Food Recognition',         desc: 'Identify foods from uploaded images using AI-powered visual recognition.' },
  { icon: Camera,             title: 'Food Segmentation',        desc: 'Visualize detected food regions with segmentation overlays.' },
  { icon: Utensils,           title: 'Portion Estimation',       desc: 'Estimate food portion size automatically without manual gram entry.' },
  { icon: ChartNoAxesCombined,title: 'Nutrition Analysis',       desc: 'Calculate calories, protein, carbohydrates, fats and fiber.' },
  { icon: HeartPulse,         title: 'BMI & Energy Insights',    desc: 'Calculate BMI and estimated daily energy requirements from your profile.' },
  { icon: Sparkles,           title: 'AI Recommendations',       desc: 'Receive personalized nutrition insights based on your meals and profile.' },
]

const STEPS = [
  { n: '01', title: 'Upload Your Meal',      desc: 'Take a photo or upload an image of your food.' },
  { n: '02', title: 'AI Identifies Food',    desc: 'Our model recognizes the foods present in the image.' },
  { n: '03', title: 'Estimates Portion',     desc: 'Automatic portion size estimation without manual input.' },
  { n: '04', title: 'Understand Nutrition',  desc: 'Get a complete nutrition breakdown and personalized insights.' },
]

const FOODS = [
  { name: 'Idli',           emoji: '🍚', color: '#F7F8F3' },
  { name: 'Dosa',           emoji: '🫓', color: '#FFF8EE' },
  { name: 'Dal',            emoji: '🍲', color: '#FFF0D6' },
  { name: 'Roti',           emoji: '🫓', color: '#F7F8F3' },
  { name: 'Biryani',        emoji: '🍛', color: '#FFF8EE' },
  { name: 'Paneer',         emoji: '🧀', color: '#F0FDF4' },
  { name: 'Rice',           emoji: '🍚', color: '#F7F8F3' },
  { name: 'Vegetable Curry',emoji: '🥘', color: '#FFF0D6' },
]

const FAQS = [
  { q: 'How does food recognition work?',           a: 'The system uses a deep learning model trained on food image datasets to identify foods from uploaded photos.' },
  { q: 'How does the system estimate portion size?', a: 'Portion estimation uses object detection bounding boxes and depth estimation to approximate food volume and mass.' },
  { q: 'Can it recognize Indian food?',             a: 'Yes. The system includes training data for common Indian foods and continues to improve with additional datasets.' },
  { q: 'How accurate are nutrition estimates?',     a: 'Estimates are based on standard nutrition databases and estimated portion sizes. Results are approximate and for informational purposes only.' },
  { q: 'Does it require manually entering food weight?', a: 'No. The system estimates portion size automatically from the image. Manual entry is not required during normal use.' },
  { q: 'What is BMI?',                              a: 'BMI (Body Mass Index) is a screening measure calculated from height and weight. It does not directly measure body fat.' },
  { q: 'Is this a medical application?',            a: 'No. NutriVision AI is an educational tool. It is not a substitute for professional medical or dietary advice.' },
]

function FAQItem({ q, a }) {
  const [open, setOpen] = useState(false)
  return (
    <div className={`faq-item ${open ? 'faq-open' : ''}`}>
      <button className="faq-q" onClick={() => setOpen(!open)}>
        {q}
        {open ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            className="faq-a"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22 }}
          >
            <p>{a}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

const fade = (delay = 0) => ({
  initial: { opacity: 0, y: 20 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true },
  transition: { duration: 0.5, delay },
})

export default function LandingPage() {
  const [scrolled, setScrolled] = useState(false)
  const [mobileMenu, setMobileMenu] = useState(false)

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 40)
    window.addEventListener('scroll', fn)
    return () => window.removeEventListener('scroll', fn)
  }, [])

  return (
    <div className="landing">
      {/* ── Navbar ── */}
      <header className={`lnav ${scrolled ? 'lnav-solid' : ''}`}>
        <div className="lnav-inner">
          <Link to="/" className="lnav-brand">
            <div className="lnav-logo"><Leaf size={18} strokeWidth={2.5} /></div>
            <span>NutriVision AI</span>
          </Link>

          <nav className="lnav-links">
            {NAV_LINKS.map(l => (
              <a key={l} href={`#${l.toLowerCase().replace(/ /g, '-')}`} className="lnav-link">{l}</a>
            ))}
          </nav>

          <div className="lnav-actions">
            <Link to="/login" className="btn btn-secondary btn-sm">Sign In</Link>
            <Link to="/register" className="btn btn-primary btn-sm">Get Started</Link>
          </div>

          <button className="lnav-hamburger" onClick={() => setMobileMenu(!mobileMenu)}>
            {mobileMenu ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>

        <AnimatePresence>
          {mobileMenu && (
            <motion.div
              className="lnav-mobile"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
            >
              {NAV_LINKS.map(l => (
                <a key={l} href={`#${l.toLowerCase().replace(/ /g, '-')}`}
                  className="lnav-mobile-link" onClick={() => setMobileMenu(false)}>{l}</a>
              ))}
              <Link to="/login" className="lnav-mobile-link" onClick={() => setMobileMenu(false)}>Sign In</Link>
              <Link to="/register" className="btn btn-primary" style={{ margin: '8px 16px' }} onClick={() => setMobileMenu(false)}>Get Started</Link>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* ── Hero ── */}
      <section className="hero">
        <div className="hero-inner">
          <div className="hero-left">
            <motion.span className="hero-eyebrow" {...fade(0.1)}>
              SMARTER FOOD. BETTER UNDERSTANDING.
            </motion.span>
            <motion.h1 className="hero-headline" {...fade(0.2)}>
              Know What You Eat.<br />
              <span className="hero-headline-accent">Understand What<br />Your Body Needs.</span>
            </motion.h1>
            <motion.p className="hero-desc" {...fade(0.3)}>
              Turn everyday food images into meaningful nutrition insights with AI-powered food recognition,
              automatic portion estimation, and personalized dietary guidance.
            </motion.p>
            <motion.div className="hero-ctas" {...fade(0.4)}>
              <Link to="/register" className="btn btn-primary btn-xl">
                Analyze Your Food <ArrowRight size={18} />
              </Link>
              <a href="#how-it-works" className="btn btn-secondary btn-xl">
                Explore How It Works
              </a>
            </motion.div>
          </div>

          <motion.div
            className="hero-right"
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
          >
            <div className="hero-visual">
              <div className="hero-img-wrap">
                <div className="hero-img-placeholder">
                  <div className="hero-food-emoji">🍛</div>
                  <p className="hero-img-label">Indian Meal</p>
                </div>
              </div>
              {/* Floating UI cards */}
              <motion.div className="hero-float hero-float-tl"
                animate={{ y: [0, -6, 0] }} transition={{ repeat: Infinity, duration: 3, ease: 'easeInOut' }}>
                <Brain size={14} />
                <span>Food Detected</span>
                <strong>Biryani · Dal</strong>
              </motion.div>
              <motion.div className="hero-float hero-float-br"
                animate={{ y: [0, 6, 0] }} transition={{ repeat: Infinity, duration: 3.5, ease: 'easeInOut', delay: 0.5 }}>
                <Zap size={14} />
                <span>Estimated</span>
                <strong>~480 kcal</strong>
              </motion.div>
              <motion.div className="hero-float hero-float-bl"
                animate={{ y: [0, -4, 0] }} transition={{ repeat: Infinity, duration: 4, ease: 'easeInOut', delay: 1 }}>
                <Utensils size={14} />
                <span>Portion</span>
                <strong>~320 g</strong>
              </motion.div>
            </div>
          </motion.div>
        </div>

        {/* Highlights strip */}
        <motion.div className="hero-highlights" {...fade(0.5)}>
          {[
            { icon: Scan,        label: 'AI Food Recognition' },
            { icon: Utensils,    label: 'Portion Estimation' },
            { icon: ChartNoAxesCombined, label: 'Nutrition Breakdown' },
            { icon: Sparkles,    label: 'Personalized Insights' },
          ].map(({ icon: Icon, label }) => (
            <div key={label} className="hero-highlight-item">
              <div className="hero-highlight-icon"><Icon size={18} /></div>
              <span>{label}</span>
            </div>
          ))}
        </motion.div>
      </section>

      {/* ── How It Works ── */}
      <section className="section" id="how-it-works">
        <div className="section-inner">
          <motion.div className="section-header" {...fade()}>
            <span className="section-eyebrow">PROCESS</span>
            <h2 className="section-title">How It Works</h2>
            <p className="section-sub">Four simple steps from photo to nutrition insight.</p>
          </motion.div>
          <div className="steps-grid">
            {STEPS.map((s, i) => (
              <motion.div key={s.n} className="step-card" {...fade(i * 0.1)}>
                <div className="step-num">{s.n}</div>
                <h3 className="step-title">{s.title}</h3>
                <p className="step-desc">{s.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Features ── */}
      <section className="section section-alt" id="features">
        <div className="section-inner">
          <motion.div className="section-header" {...fade()}>
            <span className="section-eyebrow">CAPABILITIES</span>
            <h2 className="section-title">What NutriVision AI Does</h2>
            <p className="section-sub">A complete AI pipeline from image to insight.</p>
          </motion.div>
          <div className="features-grid">
            {FEATURES.map((f, i) => (
              <motion.div key={f.title} className="feature-card" {...fade(i * 0.08)}>
                <div className="feature-icon"><f.icon size={22} /></div>
                <h3 className="feature-title">{f.title}</h3>
                <p className="feature-desc">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Food Showcase ── */}
      <section className="section">
        <div className="section-inner">
          <motion.div className="section-header" {...fade()}>
            <span className="section-eyebrow">FOOD LIBRARY</span>
            <h2 className="section-title">Recognizes Indian Foods</h2>
            <p className="section-sub">Trained on a diverse range of Indian and international foods.</p>
          </motion.div>
          <div className="food-grid">
            {FOODS.map((f, i) => (
              <motion.div key={f.name} className="food-chip" style={{ background: f.color }} {...fade(i * 0.06)}>
                <span className="food-chip-emoji">{f.emoji}</span>
                <span className="food-chip-name">{f.name}</span>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Benefits ── */}
      <section className="section section-forest" id="about">
        <div className="section-inner">
          <motion.div className="section-header" {...fade()}>
            <span className="section-eyebrow" style={{ color: '#76BD91' }}>BENEFITS</span>
            <h2 className="section-title" style={{ color: 'white' }}>Understand Your Food Better</h2>
            <p className="section-sub" style={{ color: 'rgba(255,255,255,0.65)' }}>
              NutriVision AI helps you learn about what you eat — without judgment.
            </p>
          </motion.div>
          <div className="benefits-grid">
            {[
              'Understand the nutritional composition of your meals',
              'Track your daily calorie and macronutrient intake',
              'Learn about estimated portion sizes from photos',
              'Explore nutrition patterns over time',
              'Receive insights based on your profile and meals',
              'Calculate BMI and estimated daily energy needs',
            ].map((b, i) => (
              <motion.div key={b} className="benefit-item" {...fade(i * 0.07)}>
                <div className="benefit-dot" />
                <span>{b}</span>
              </motion.div>
            ))}
          </div>
          <motion.div className="benefits-cta" {...fade(0.4)}>
            <Link to="/register" className="btn btn-xl" style={{ background: '#D8F3DC', color: '#153D35' }}>
              Get Started Free <ArrowRight size={18} />
            </Link>
          </motion.div>
        </div>
      </section>

      {/* ── FAQ ── */}
      <section className="section">
        <div className="section-inner">
          <motion.div className="section-header" {...fade()}>
            <span className="section-eyebrow">FAQ</span>
            <h2 className="section-title">Frequently Asked Questions</h2>
          </motion.div>
          <div className="faq-list">
            {FAQS.map(f => <FAQItem key={f.q} {...f} />)}
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="footer">
        <div className="footer-inner">
          <div className="footer-brand">
            <div className="footer-logo"><Leaf size={18} strokeWidth={2.5} /></div>
            <span className="footer-brand-name">NutriVision AI</span>
            <p className="footer-tagline">See Your Food. Understand Your Nutrition.</p>
          </div>
          <div className="footer-links">
            <div className="footer-col">
              <span className="footer-col-title">Product</span>
              <a href="#how-it-works">How It Works</a>
              <a href="#features">Features</a>
              <a href="#about">About</a>
            </div>
            <div className="footer-col">
              <span className="footer-col-title">Account</span>
              <Link to="/login">Sign In</Link>
              <Link to="/register">Register</Link>
            </div>
            <div className="footer-col">
              <span className="footer-col-title">Legal</span>
              <Link to="/privacy">Privacy Policy</Link>
              <Link to="/terms">Terms of Use</Link>
            </div>
          </div>
        </div>
        <div className="footer-bottom">
          <p>NutriVision AI — Final Year Major Project. For educational and informational purposes only.</p>
          <p>Not a substitute for professional medical or dietary advice.</p>
        </div>
      </footer>
    </div>
  )
}
