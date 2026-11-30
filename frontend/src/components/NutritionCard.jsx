export default function NutritionCard({ nutrition, portionData }) {
  if (!nutrition) return null

  const totals = nutrition.totals || {}
  const macros = nutrition.macros_percent || {}
  const items = nutrition.items || []

  const macroColors = {
    carbs: '#3b82f6',
    protein: '#10b981',
    fat: '#f59e0b',
  }

  return (
    <div className="card">
      <h3 className="card-title">🍽️ Nutrition Analysis</h3>

      {/* Portion info */}
      {portionData && portionData.length > 0 && (
        <div style={{ marginBottom: 16 }}>
          {portionData.map((p, i) => (
            <div key={i} style={{
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: 8,
              padding: '10px 14px',
              marginBottom: 8,
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 600 }}>{p.display_name}</span>
                <span className={`badge ${p.confidence >= 0.6 ? 'badge-green' : p.confidence >= 0.4 ? 'badge-yellow' : 'badge-gray'}`}>
                  {Math.round(p.confidence * 100)}% confidence
                </span>
              </div>
              <div style={{ fontSize: '0.85rem', color: '#64748b', marginTop: 4 }}>
                Estimated weight: <strong>{p.estimated_mass_g}g</strong>
                {' · '}Method: {p.estimation_method?.replace(/_/g, ' ')}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Calorie highlight */}
      <div style={{
        background: 'linear-gradient(135deg, #2563eb, #1d4ed8)',
        borderRadius: 10,
        padding: '16px 20px',
        color: 'white',
        marginBottom: 16,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}>
        <div>
          <div style={{ fontSize: '0.85rem', opacity: 0.85 }}>Total Calories</div>
          <div style={{ fontSize: '2.2rem', fontWeight: 700, lineHeight: 1 }}>
            {totals.total_calories_kcal ?? '—'}
          </div>
          <div style={{ fontSize: '0.8rem', opacity: 0.75 }}>kcal</div>
        </div>
        <div style={{ fontSize: '0.85rem', opacity: 0.85, textAlign: 'right' }}>
          <div>Total mass</div>
          <div style={{ fontSize: '1.3rem', fontWeight: 600 }}>{totals.total_mass_g}g</div>
        </div>
      </div>

      {/* Macros */}
      <div className="grid-3" style={{ marginBottom: 16 }}>
        {[
          { label: 'Protein', value: totals.total_protein_g, unit: 'g', color: '#10b981' },
          { label: 'Carbs', value: totals.total_carbs_g, unit: 'g', color: '#3b82f6' },
          { label: 'Fat', value: totals.total_fat_g, unit: 'g', color: '#f59e0b' },
        ].map((m) => (
          <div key={m.label} style={{
            background: '#f8fafc',
            borderRadius: 8,
            padding: '12px',
            textAlign: 'center',
            border: `2px solid ${m.color}22`,
          }}>
            <div style={{ fontSize: '1.4rem', fontWeight: 700, color: m.color }}>
              {m.value ?? '—'}{m.unit}
            </div>
            <div style={{ fontSize: '0.8rem', color: '#64748b' }}>{m.label}</div>
          </div>
        ))}
      </div>

      {/* Macro % bar */}
      {macros.carbs_pct > 0 && (
        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: '0.8rem', color: '#64748b', marginBottom: 6 }}>
            Macronutrient distribution
          </div>
          <div style={{ display: 'flex', height: 12, borderRadius: 999, overflow: 'hidden' }}>
            <div style={{ width: `${macros.carbs_pct}%`, background: macroColors.carbs }} title={`Carbs ${macros.carbs_pct}%`} />
            <div style={{ width: `${macros.protein_pct}%`, background: macroColors.protein }} title={`Protein ${macros.protein_pct}%`} />
            <div style={{ width: `${macros.fat_pct}%`, background: macroColors.fat }} title={`Fat ${macros.fat_pct}%`} />
          </div>
          <div style={{ display: 'flex', gap: 12, marginTop: 6, fontSize: '0.78rem', color: '#64748b' }}>
            <span style={{ color: macroColors.carbs }}>■ Carbs {macros.carbs_pct}%</span>
            <span style={{ color: macroColors.protein }}>■ Protein {macros.protein_pct}%</span>
            <span style={{ color: macroColors.fat }}>■ Fat {macros.fat_pct}%</span>
          </div>
        </div>
      )}

      {/* Fiber */}
      {totals.total_fiber_g > 0 && (
        <div className="macro-row">
          <span className="macro-name">Fiber</span>
          <span className="macro-value">{totals.total_fiber_g}g</span>
        </div>
      )}

      {/* Per-item breakdown */}
      {items.length > 1 && (
        <>
          <hr className="divider" />
          <div style={{ fontSize: '0.85rem', fontWeight: 600, marginBottom: 8 }}>Per item breakdown</div>
          {items.map((item, i) => (
            item.nutrition_available && (
              <div key={i} style={{ fontSize: '0.85rem', padding: '6px 0', borderBottom: '1px solid #f1f5f9' }}>
                <div style={{ fontWeight: 500 }}>{item.display_name} ({item.mass_g}g)</div>
                <div style={{ color: '#64748b' }}>
                  {item.calories_kcal} kcal · P:{item.protein_g}g · C:{item.carbs_g}g · F:{item.fat_g}g
                </div>
              </div>
            )
          ))}
        </>
      )}
    </div>
  )
}
