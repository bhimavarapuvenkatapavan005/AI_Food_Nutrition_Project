import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip, ResponsiveContainer, Legend
} from 'recharts'
import { Scan } from 'lucide-react'
import { getHistory } from '../../services/api'

const PERIODS = [7, 30, 90]
const MACRO_COLORS = ['#6C9CE8', '#79C79A', '#E8A08B']

export default function AnalyticsPage({ username }) {
  const [meals, setMeals] = useState([])
  const [period, setPeriod] = useState(7)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!username) return
    getHistory(username, 200)
      .then(d => setMeals(d.meals || []))
      .catch(() => setMeals([]))
      .finally(() => setLoading(false))
  }, [username])

  // Filter to period
  const cutoff = new Date(); cutoff.setDate(cutoff.getDate() - period)
  const filtered = meals.filter(m => new Date(m.analyzed_at) >= cutoff)

  // Build daily chart data
  const days = {}
  for (let i = period - 1; i >= 0; i--) {
    const dt = new Date(); dt.setDate(dt.getDate() - i)
    const key = dt.toISOString().slice(0, 10)
    days[key] = { date: dt.toLocaleDateString('en', { month: 'short', day: 'numeric' }), kcal: 0, protein: 0, carbs: 0, fat: 0 }
  }
  filtered.forEach(m => {
    const k = m.analyzed_at?.slice(0, 10)
    if (days[k]) {
      days[k].kcal    += m.total_calories_kcal || 0
      days[k].protein += m.total_protein_g || 0
      days[k].carbs   += m.total_carbs_g || 0
      days[k].fat     += m.total_fat_g || 0
    }
  })
  const chartData = Object.values(days).map(d => ({
    ...d, kcal: Math.round(d.kcal), protein: Math.round(d.protein),
    carbs: Math.round(d.carbs), fat: Math.round(d.fat)
  }))

  const avg = key => filtered.length
    ? Math.round(filtered.reduce((s, m) => s + (m[key] || 0), 0) / filtered.length)
    : 0

  const totalP = filtered.reduce((s, m) => s + (m.total_protein_g || 0), 0)
  const totalC = filtered.reduce((s, m) => s + (m.total_carbs_g || 0), 0)
  const totalF = filtered.reduce((s, m) => s + (m.total_fat_g || 0), 0)
  const macroDonut = [
    { name: 'Protein', value: Math.round(totalP) },
    { name: 'Carbs',   value: Math.round(totalC) },
    { name: 'Fat',     value: Math.round(totalF) },
  ].filter(d => d.value > 0)

  const hasData = filtered.length > 0

  if (loading) return <div className="loading-box"><div className="spinner" /></div>

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="page-title">Nutrition Analytics</h1>
          <p className="page-sub">Understand your eating patterns and nutrition trends.</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {PERIODS.map(p => (
            <button key={p} className={`btn btn-sm ${period === p ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setPeriod(p)}>{p} Days</button>
          ))}
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid-4">
        {[
          { label: 'Avg. Calories', val: `${avg('total_calories_kcal')} kcal`, color: '#F2B66D' },
          { label: 'Avg. Protein',  val: `${avg('total_protein_g')}g`,         color: '#6C9CE8' },
          { label: 'Avg. Carbs',    val: `${avg('total_carbs_g')}g`,           color: '#79C79A' },
          { label: 'Avg. Fat',      val: `${avg('total_fat_g')}g`,             color: '#E8A08B' },
        ].map((s, i) => (
          <motion.div key={s.label} className="stat-card"
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}>
            <div className="stat-value" style={{ color: s.color }}>{hasData ? s.val : '—'}</div>
            <div className="stat-label">{s.label} · {period}d</div>
          </motion.div>
        ))}
      </div>

      {!hasData ? (
        <div className="card empty-state">
          <div className="empty-icon">📊</div>
          <p className="empty-title">Not enough data for this period.</p>
          <p className="empty-desc">Analyze more meals to see nutrition trends over {period} days.</p>
          <Link to="/app/scan" className="btn btn-primary" style={{ marginTop: 8 }}>
            <Scan size={16} /> Analyze a Meal
          </Link>
        </div>
      ) : (
        <>
          {/* Calorie trend */}
          <motion.div className="card" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            <h2 style={{ fontSize: '0.9rem', fontWeight: 700, color: '#293B34', marginBottom: 16 }}>
              Daily Calorie Trend — Last {period} Days
            </h2>
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={chartData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="aGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#F2B66D" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#F2B66D" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#829088' }} axisLine={false} tickLine={false}
                  interval={Math.floor(period / 7)} />
                <YAxis tick={{ fontSize: 11, fill: '#829088' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 10, fontSize: 12 }} formatter={v => [`${v} kcal`, 'Calories']} />
                <Area type="monotone" dataKey="kcal" stroke="#F2B66D" strokeWidth={2.5} fill="url(#aGrad)" dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </motion.div>

          {/* Macro charts */}
          <div className="grid-2">
            <motion.div className="card" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
              <h2 style={{ fontSize: '0.9rem', fontWeight: 700, color: '#293B34', marginBottom: 16 }}>Macronutrient Distribution</h2>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={macroDonut} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3} dataKey="value">
                    {macroDonut.map((_, i) => <Cell key={i} fill={MACRO_COLORS[i]} />)}
                  </Pie>
                  <Tooltip formatter={(v, n) => [`${v}g`, n]} contentStyle={{ borderRadius: 10, fontSize: 12 }} />
                  <Legend iconType="circle" iconSize={9} formatter={v => <span style={{ fontSize: 12, color: '#293B34' }}>{v}</span>} />
                </PieChart>
              </ResponsiveContainer>
            </motion.div>

            <motion.div className="card" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
              <h2 style={{ fontSize: '0.9rem', fontWeight: 700, color: '#293B34', marginBottom: 16 }}>Daily Macros — Last {Math.min(period, 14)} Days</h2>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={chartData.slice(-14)} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                  <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#829088' }} axisLine={false} tickLine={false} interval={1} />
                  <YAxis tick={{ fontSize: 10, fill: '#829088' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: 10, fontSize: 12 }} />
                  <Bar dataKey="protein" stackId="a" fill="#6C9CE8" radius={[0,0,0,0]} />
                  <Bar dataKey="carbs"   stackId="a" fill="#79C79A" />
                  <Bar dataKey="fat"     stackId="a" fill="#E8A08B" radius={[4,4,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            </motion.div>
          </div>

          <div className="card" style={{ background: '#F0F7F2' }}>
            <p style={{ fontSize: '0.82rem', color: '#829088' }}>
              <strong style={{ color: '#293B34' }}>Period summary:</strong> {filtered.length} meals analyzed over {period} days.
              Average {avg('total_calories_kcal')} kcal/meal · {avg('total_protein_g')}g protein · {avg('total_carbs_g')}g carbs · {avg('total_fat_g')}g fat.
            </p>
          </div>
        </>
      )}
    </div>
  )
}
