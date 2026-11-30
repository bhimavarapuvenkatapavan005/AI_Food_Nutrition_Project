import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronDown, ChevronUp, Leaf } from 'lucide-react'

const FAQS = [
  { q: 'How does food scanning work?', a: 'You upload a food image. The AI pipeline runs food recognition, object detection, segmentation, and portion estimation to produce a nutrition estimate.' },
  { q: 'How accurate are the nutrition estimates?', a: 'Estimates are based on AI food recognition and portion estimation from images. Results are approximate and may be inaccurate. They are for informational purposes only.' },
  { q: 'Can it recognize Indian food?', a: 'Yes. The system includes training data for common Indian foods. Recognition accuracy varies by food type and image quality.' },
  { q: 'How is portion size estimated?', a: 'Portion estimation uses object detection bounding boxes and depth estimation to approximate food volume and mass. No manual weight entry is required.' },
  { q: 'What is BMI?', a: 'BMI (Body Mass Index) is calculated as weight (kg) divided by height (m) squared. It is a screening measure and does not directly measure body fat.' },
  { q: 'What is TDEE?', a: 'TDEE (Total Daily Energy Expenditure) is an estimate of daily calorie needs based on BMR and activity level, calculated using the Mifflin-St Jeor formula.' },
  { q: 'Is this a medical application?', a: 'No. NutriVision AI is an educational project. It is not a substitute for professional medical or dietary advice.' },
]

const TECH = [
  { cat: 'AI / ML', items: ['YOLOv8 (Detection & Segmentation)', 'ViT (Food Recognition)', 'Depth Estimation', 'FoodSeg103 Dataset'] },
  { cat: 'Backend', items: ['FastAPI', 'SQLAlchemy', 'SQLite', 'Python'] },
  { cat: 'Frontend', items: ['React 18', 'Vite', 'Framer Motion', 'Recharts', 'Lucide React'] },
]

function FAQItem({ q, a }) {
  const [open, setOpen] = useState(false)
  return (
    <div style={{ borderBottom: '1px solid #E4EAE4' }}>
      <button style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 0', fontSize: '0.9rem', fontWeight: 600, color: '#293B34', textAlign: 'left', gap: 12 }}
        onClick={() => setOpen(!open)}>
        {q}
        {open ? <ChevronUp size={16} style={{ flexShrink: 0, color: '#829088' }} /> : <ChevronDown size={16} style={{ flexShrink: 0, color: '#829088' }} />}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }}>
            <p style={{ fontSize: '0.875rem', color: '#829088', lineHeight: 1.7, paddingBottom: 16 }}>{a}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default function HelpPage() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24, maxWidth: 800 }}>
      <div className="page-header">
        <h1 className="page-title">Help & About</h1>
        <p className="page-sub">Learn how NutriVision AI works and find answers to common questions.</p>
      </div>

      {/* About */}
      <motion.div className="card" style={{ background: '#153D35', color: 'white' }}
        initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
          <div style={{ width: 40, height: 40, background: 'rgba(255,255,255,0.12)', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Leaf size={20} style={{ color: '#D8F3DC' }} />
          </div>
          <div>
            <p style={{ fontWeight: 700, fontSize: '1rem' }}>NutriVision AI</p>
            <p style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.55)' }}>Final Year Major Project</p>
          </div>
        </div>
        <p style={{ fontSize: '0.875rem', color: 'rgba(255,255,255,0.75)', lineHeight: 1.7 }}>
          AI-Based Food Detection, Calorie Estimation and BMI-Based Dietary Recommendation System.
          This project demonstrates an end-to-end AI pipeline from food image input to personalized nutrition insights.
        </p>
      </motion.div>

      {/* How it works */}
      <motion.div className="card" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <h2 style={{ fontSize: '0.9rem', fontWeight: 700, color: '#293B34', marginBottom: 16 }}>How the AI Pipeline Works</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {[
            { n: '1', title: 'Food Recognition', desc: 'A Vision Transformer (ViT) model classifies the food type from the uploaded image.' },
            { n: '2', title: 'Food Detection',   desc: 'YOLOv8 detects individual food items and their bounding boxes within the image.' },
            { n: '3', title: 'Segmentation',     desc: 'A segmentation model identifies food regions at the pixel level.' },
            { n: '4', title: 'Portion Estimation', desc: 'Depth estimation and bounding box geometry are used to estimate food volume and mass.' },
            { n: '5', title: 'Nutrition Calculation', desc: 'Estimated mass is combined with a nutrition database to calculate calories and macronutrients.' },
            { n: '6', title: 'BMI & Recommendations', desc: 'User profile data is used to calculate BMI, TDEE, and generate personalized insights.' },
          ].map(s => (
            <div key={s.n} style={{ display: 'flex', gap: 14, padding: '10px 0', borderBottom: '1px solid #F7F8F3' }}>
              <div style={{ width: 28, height: 28, background: '#D8F3DC', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.78rem', fontWeight: 800, color: '#153D35', flexShrink: 0 }}>{s.n}</div>
              <div>
                <p style={{ fontSize: '0.875rem', fontWeight: 600, color: '#293B34' }}>{s.title}</p>
                <p style={{ fontSize: '0.82rem', color: '#829088', marginTop: 2, lineHeight: 1.5 }}>{s.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </motion.div>

      {/* FAQ */}
      <motion.div className="card" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
        <h2 style={{ fontSize: '0.9rem', fontWeight: 700, color: '#293B34', marginBottom: 8 }}>Frequently Asked Questions</h2>
        {FAQS.map(f => <FAQItem key={f.q} {...f} />)}
      </motion.div>

      {/* Technologies */}
      <motion.div className="card" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
        <h2 style={{ fontSize: '0.9rem', fontWeight: 700, color: '#293B34', marginBottom: 16 }}>Technologies Used</h2>
        <div className="grid-3">
          {TECH.map(t => (
            <div key={t.cat} style={{ background: '#F7F8F3', borderRadius: 12, padding: '14px 16px' }}>
              <p style={{ fontSize: '0.78rem', fontWeight: 700, color: '#153D35', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>{t.cat}</p>
              {t.items.map(i => <p key={i} style={{ fontSize: '0.82rem', color: '#829088', padding: '3px 0' }}>{i}</p>)}
            </div>
          ))}
        </div>
      </motion.div>

      {/* Disclaimer */}
      <div className="alert alert-warning">
        <p style={{ fontSize: '0.82rem', lineHeight: 1.6 }}>
          <strong>Disclaimer:</strong> NutriVision AI provides estimated food and nutrition information for educational and informational purposes.
          Food recognition, portion size and nutrition estimates may be inaccurate. The application is not a substitute for professional medical or dietary advice.
        </p>
      </div>
    </div>
  )
}
