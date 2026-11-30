import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts'

const COLORS = ['#3b82f6', '#10b981', '#f59e0b']

export default function MacroChart({ protein, carbs, fat }) {
  const data = [
    { name: 'Carbs', value: Math.round(carbs * 4) },
    { name: 'Protein', value: Math.round(protein * 4) },
    { name: 'Fat', value: Math.round(fat * 9) },
  ].filter((d) => d.value > 0)

  if (data.length === 0) return null

  return (
    <div className="card">
      <h3 className="card-title">📈 Calorie Sources</h3>
      <ResponsiveContainer width="100%" height={220}>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={55}
            outerRadius={85}
            paddingAngle={3}
            dataKey="value"
          >
            {data.map((_, i) => (
              <Cell key={i} fill={COLORS[i % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip formatter={(v) => `${v} kcal`} />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
      <p style={{ fontSize: '0.78rem', color: '#94a3b8', textAlign: 'center', marginTop: 4 }}>
        1g protein = 4 kcal · 1g carbs = 4 kcal · 1g fat = 9 kcal
      </p>
    </div>
  )
}
