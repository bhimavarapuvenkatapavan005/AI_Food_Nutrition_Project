import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Sparkles, Scan, Info, Utensils, Apple } from 'lucide-react'
import { getHistory, getProfile } from '../../services/api'
import { useLang } from '../../context/LanguageContext'

const PRIORITY_STYLE = {
  high:   { bg: '#FFF8EE', color: '#7A4F1A', border: '#F2D4A0' },
  medium: { bg: '#F0FDF4', color: '#166534', border: '#BBF7D0' },
  low:    { bg: '#F7F8F3', color: '#829088', border: '#E4EAE4' },
  info:   { bg: '#EBF5FF', color: '#1E4A8A', border: '#BDD7F5' },
}

// BMI-based food recommendations with specific food names
const BMI_FOOD_RECOMMENDATIONS = {
  Underweight: {
    color: '#6C9CE8',
    bg: '#EBF3FF',
    border: '#BDD7F5',
    goal: 'Increase calorie intake with nutrient-dense foods',
    eat: [
      { name: 'Nuts & Dry Fruits', foods: ['Almonds', 'Cashews', 'Walnuts', 'Raisins', 'Dates'], reason: 'High in healthy fats and calories' },
      { name: 'Dairy Products', foods: ['Full-fat Milk', 'Paneer', 'Curd', 'Ghee', 'Cheese'], reason: 'Rich in protein, fat and calcium' },
      { name: 'Whole Grains', foods: ['Brown Rice', 'Whole Wheat Roti', 'Oats', 'Bajra', 'Jowar'], reason: 'Complex carbs for sustained energy' },
      { name: 'Protein Foods', foods: ['Eggs', 'Chicken', 'Dal', 'Rajma', 'Chole', 'Soya'], reason: 'Essential for muscle building' },
      { name: 'Calorie-Dense Foods', foods: ['Banana', 'Mango', 'Avocado', 'Peanut Butter', 'Sweet Potato'], reason: 'Natural calorie boost' },
    ],
    avoid: ['Excessive tea/coffee (reduces appetite)', 'Low-calorie diet foods', 'Skipping meals'],
    tip: 'Eat 5–6 small meals per day. Add a glass of full-fat milk with banana as a snack.',
  },
  'Normal weight': {
    color: '#76BD91',
    bg: '#F0FDF4',
    border: '#BBF7D0',
    goal: 'Maintain your healthy weight with a balanced diet',
    eat: [
      { name: 'Vegetables', foods: ['Spinach', 'Broccoli', 'Carrot', 'Tomato', 'Capsicum', 'Beans'], reason: 'Vitamins, minerals and fiber' },
      { name: 'Lean Proteins', foods: ['Dal', 'Eggs', 'Chicken Breast', 'Fish', 'Paneer', 'Tofu'], reason: 'Muscle maintenance and satiety' },
      { name: 'Whole Grains', foods: ['Brown Rice', 'Multigrain Roti', 'Oats', 'Quinoa', 'Millet'], reason: 'Steady energy and fiber' },
      { name: 'Fruits', foods: ['Apple', 'Papaya', 'Guava', 'Orange', 'Pomegranate', 'Berries'], reason: 'Antioxidants and natural sugars' },
      { name: 'Healthy Fats', foods: ['Olive Oil', 'Coconut', 'Flaxseeds', 'Chia Seeds', 'Almonds'], reason: 'Heart health and brain function' },
    ],
    avoid: ['Processed snacks', 'Sugary drinks', 'Excessive fried foods'],
    tip: 'Follow a balanced plate: ½ vegetables, ¼ protein, ¼ whole grains at each meal.',
  },
  Overweight: {
    color: '#F2B66D',
    bg: '#FFF8EE',
    border: '#F2D4A0',
    goal: 'Reduce calorie intake with high-fiber, low-fat foods',
    eat: [
      { name: 'High-Fiber Vegetables', foods: ['Cucumber', 'Lauki', 'Tinda', 'Karela', 'Palak', 'Methi'], reason: 'Low calorie, high fiber and filling' },
      { name: 'Lean Proteins', foods: ['Moong Dal', 'Egg White', 'Grilled Chicken', 'Fish', 'Sprouts'], reason: 'Keeps you full, builds muscle' },
      { name: 'Low-GI Fruits', foods: ['Apple', 'Pear', 'Guava', 'Papaya', 'Watermelon', 'Berries'], reason: 'Low sugar, high fiber' },
      { name: 'Whole Grains', foods: ['Oats', 'Barley', 'Ragi', 'Jowar', 'Brown Rice'], reason: 'Slow digestion, reduces hunger' },
      { name: 'Hydrating Foods', foods: ['Cucumber', 'Tomato', 'Coconut Water', 'Buttermilk', 'Green Tea'], reason: 'Hydration with minimal calories' },
    ],
    avoid: ['White rice in large portions', 'Maida (refined flour)', 'Fried snacks', 'Sugary drinks', 'Full-fat dairy in excess'],
    tip: 'Eat slowly, chew well. Replace white rice with millets or reduce portion by 25%.',
  },
  Obese: {
    color: '#E8A08B',
    bg: '#FFF5F2',
    border: '#F5C6B8',
    goal: 'Focus on low-calorie, high-nutrition foods — consult a dietitian',
    eat: [
      { name: 'Non-Starchy Vegetables', foods: ['Spinach', 'Cabbage', 'Cauliflower', 'Broccoli', 'Zucchini', 'Mushroom'], reason: 'Very low calorie, high nutrition' },
      { name: 'Lean Proteins', foods: ['Moong Dal Soup', 'Egg White', 'Grilled Fish', 'Chicken Soup', 'Sprouts'], reason: 'Satiety without excess calories' },
      { name: 'Low-Sugar Fruits', foods: ['Guava', 'Papaya', 'Watermelon', 'Strawberry', 'Lemon Water'], reason: 'Vitamins with low sugar load' },
      { name: 'Fiber-Rich Foods', foods: ['Oats', 'Psyllium Husk (Isabgol)', 'Flaxseeds', 'Chia Seeds', 'Rajma'], reason: 'Improves digestion and fullness' },
      { name: 'Healthy Beverages', foods: ['Green Tea', 'Jeera Water', 'Lemon Water', 'Buttermilk (low fat)', 'Coconut Water'], reason: 'Metabolism support, hydration' },
    ],
    avoid: ['Fried foods', 'Sweets & mithai', 'Sugary drinks & juices', 'Refined carbs', 'Alcohol', 'Processed foods'],
    tip: 'Start with a 500 kcal daily deficit. Walk 30 minutes daily. Consult a registered dietitian.',
  },
}

export default function RecommendationsPage({ username }) {
  const { t } = useLang()
  const [recs, setRecs] = useState([])
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [hasMeals, setHasMeals] = useState(false)

  useEffect(() => {
    if (!username) return
    Promise.all([getHistory(username, 5), getProfile(username)])
      .then(([h, p]) => {
        setProfile(p)
        const meals = h.meals || []
        setHasMeals(meals.length > 0)
        const raw = sessionStorage.getItem('lastAnalysis')
        if (raw) {
          const r = JSON.parse(raw)
          setRecs(r.recommendations?.recommendations || [])
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [username])

  if (loading) return <div className="loading-box"><div className="spinner" /></div>

  const bmiCategory = profile?.bmi_category
  const bmiRec = BMI_FOOD_RECOMMENDATIONS[bmiCategory]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24, maxWidth: 860 }}>
      <div className="page-header">
        <h1 className="page-title">{t.recTitle}</h1>
        <p className="page-sub">{t.recSub}</p>
      </div>

      {/* Profile check */}
      {!profile && (
        <div className="alert alert-warning">
          <Info size={16} />
          <span>{t.recNoProfile} <Link to="/app/bmi" style={{ fontWeight: 600 }}>{t.recSetupLink}</Link></span>
        </div>
      )}

      {/* BMI-based food recommendations */}
      {bmiRec && (
        <motion.div className="card" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
          style={{ border: `1.5px solid ${bmiRec.border}`, background: bmiRec.bg }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
            <Apple size={18} style={{ color: bmiRec.color }} />
            <h2 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#293B34' }}>{t.recBmiTitle}</h2>
            <span style={{
              marginLeft: 'auto', background: bmiRec.color, color: 'white',
              borderRadius: 20, padding: '3px 12px', fontSize: '0.78rem', fontWeight: 700,
            }}>
              BMI {profile.bmi?.toFixed(1)} — {bmiCategory}
            </span>
          </div>
          <p style={{ fontSize: '0.82rem', color: '#829088', marginBottom: 20 }}>{t.recBmiSub}</p>

          {/* Goal */}
          <div style={{ background: 'white', borderRadius: 10, padding: '12px 16px', marginBottom: 16, border: `1px solid ${bmiRec.border}` }}>
            <p style={{ fontSize: '0.82rem', fontWeight: 700, color: bmiRec.color, marginBottom: 2 }}>🎯 Goal</p>
            <p style={{ fontSize: '0.875rem', color: '#293B34' }}>{bmiRec.goal}</p>
          </div>

          {/* Food categories */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 16 }}>
            {bmiRec.eat.map((cat, i) => (
              <motion.div key={cat.name}
                initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.06 }}
                style={{ background: 'white', borderRadius: 10, padding: '12px 16px', border: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                  <Utensils size={14} style={{ color: bmiRec.color, flexShrink: 0 }} />
                  <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#293B34' }}>{cat.name}</span>
                  <span style={{ fontSize: '0.75rem', color: '#829088', marginLeft: 4 }}>— {cat.reason}</span>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {cat.foods.map(food => (
                    <span key={food} style={{
                      background: bmiRec.bg, border: `1px solid ${bmiRec.border}`,
                      borderRadius: 20, padding: '3px 10px', fontSize: '0.78rem',
                      fontWeight: 600, color: bmiRec.color,
                    }}>
                      {food}
                    </span>
                  ))}
                </div>
              </motion.div>
            ))}
          </div>

          {/* Avoid */}
          <div style={{ background: '#FEF2F2', borderRadius: 10, padding: '12px 16px', marginBottom: 12, border: '1px solid #FECACA' }}>
            <p style={{ fontSize: '0.82rem', fontWeight: 700, color: '#9B2C2C', marginBottom: 6 }}>⚠️ Limit / Avoid</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {bmiRec.avoid.map(item => (
                <span key={item} style={{
                  background: 'white', border: '1px solid #FECACA',
                  borderRadius: 20, padding: '3px 10px', fontSize: '0.78rem', color: '#9B2C2C',
                }}>
                  {item}
                </span>
              ))}
            </div>
          </div>

          {/* Tip */}
          <div style={{ background: 'white', borderRadius: 10, padding: '12px 16px', border: `1px solid ${bmiRec.border}` }}>
            <p style={{ fontSize: '0.82rem', fontWeight: 700, color: bmiRec.color, marginBottom: 2 }}>💡 Tip</p>
            <p style={{ fontSize: '0.875rem', color: '#293B34', lineHeight: 1.6 }}>{bmiRec.tip}</p>
          </div>
        </motion.div>
      )}

      {/* Recommendations from last analysis */}
      {recs.length > 0 && (
        <motion.div className="card" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
            <Sparkles size={18} style={{ color: '#153D35' }} />
            <h2 style={{ fontSize: '0.9rem', fontWeight: 700, color: '#293B34' }}>{t.recFromAnalysis}</h2>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {recs.map((r, i) => {
              const s = PRIORITY_STYLE[r.priority] || PRIORITY_STYLE.info
              return (
                <motion.div key={i}
                  style={{ background: s.bg, border: `1px solid ${s.border}`, borderRadius: 12, padding: '14px 16px', color: s.color, fontSize: '0.875rem', lineHeight: 1.6 }}
                  initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.07 }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                    <Sparkles size={14} style={{ flexShrink: 0, marginTop: 2 }} />
                    <p>{r.message}</p>
                  </div>
                </motion.div>
              )
            })}
          </div>
        </motion.div>
      )}

      {/* No meals state */}
      {!hasMeals && !bmiRec && (
        <div className="card empty-state">
          <div className="empty-icon">🥗</div>
          <p className="empty-title">{t.recNoMeals}</p>
          <p className="empty-desc">{t.recNoMealsDesc}</p>
          <Link to="/app/scan" className="btn btn-primary" style={{ marginTop: 8 }}>
            <Scan size={16} /> {t.recScanBtn}
          </Link>
        </div>
      )}

      {/* General guidance */}
      <motion.div className="card" style={{ background: '#F0F7F2' }}
        initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
        <h2 style={{ fontSize: '0.9rem', fontWeight: 700, color: '#293B34', marginBottom: 16 }}>{t.recGeneral}</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {[
            { title: 'Meal Balance', desc: 'Aim for a variety of foods including vegetables, proteins, and whole grains in each meal.' },
            { title: 'Protein Sources', desc: 'Include protein-rich foods like dal, paneer, eggs, or legumes to support daily protein needs.' },
            { title: 'Fiber-Rich Foods', desc: 'Vegetables, fruits, and whole grains contribute to fiber intake which supports digestive health.' },
            { title: 'Food Variety', desc: 'Eating a diverse range of foods helps ensure a broader range of nutrients.' },
          ].map((g, i) => (
            <div key={g.title} style={{ display: 'flex', gap: 12, padding: '10px 0', borderBottom: i < 3 ? '1px solid #E4EAE4' : 'none' }}>
              <div style={{ width: 6, height: 6, background: '#76BD91', borderRadius: '50%', flexShrink: 0, marginTop: 7 }} />
              <div>
                <p style={{ fontSize: '0.875rem', fontWeight: 600, color: '#293B34' }}>{g.title}</p>
                <p style={{ fontSize: '0.82rem', color: '#829088', marginTop: 2, lineHeight: 1.5 }}>{g.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </motion.div>

      <div className="alert alert-info">
        <Info size={15} />
        <span style={{ fontSize: '0.82rem' }}>{t.recDisclaimer}</span>
      </div>
    </div>
  )
}
