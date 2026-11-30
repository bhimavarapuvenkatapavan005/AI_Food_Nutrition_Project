import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, Plus, Trash2, CheckCircle, AlertCircle, Mic, MicOff } from 'lucide-react'
import { searchFoods, getServingOptions, createManualLog } from '../../services/api'

const MEAL_TYPES = [
  { value: 'breakfast', label: '🌅 Breakfast' },
  { value: 'lunch',     label: '☀️ Lunch' },
  { value: 'snack',     label: '🍎 Snack' },
  { value: 'dinner',    label: '🌙 Dinner' },
  { value: 'other',     label: '🍽️ Other' },
]

export default function ManualEntryPage({ username }) {
  const [query, setQuery]           = useState('')
  const [suggestions, setSuggestions] = useState([])
  const [selectedFood, setSelectedFood] = useState(null)
  const [servings, setServings]     = useState([])
  const [selectedServing, setSelectedServing] = useState(null)
  const [customGrams, setCustomGrams] = useState('')
  const [mealType, setMealType]     = useState('other')
  const [logDate, setLogDate]       = useState(new Date().toISOString().split('T')[0])
  const [loading, setLoading]       = useState(false)
  const [success, setSuccess]       = useState(null)
  const [error, setError]           = useState('')
  const [listening, setListening]   = useState(false)
  const [recentLogs, setRecentLogs] = useState([])
  const searchRef = useRef()
  const recognitionRef = useRef(null)

  // Debounced food search
  useEffect(() => {
    if (!query.trim()) { setSuggestions([]); return }
    const t = setTimeout(async () => {
      try {
        const res = await searchFoods(query, 8)
        setSuggestions(res.results || [])
      } catch { setSuggestions([]) }
    }, 300)
    return () => clearTimeout(t)
  }, [query])

  const selectFood = async (food) => {
    setSelectedFood(food)
    setQuery(food.display_name || food.name)
    setSuggestions([])
    setSelectedServing(null)
    setCustomGrams('')
    try {
      const res = await getServingOptions(food.name)
      setServings(res.servings || [])
    } catch {
      setServings([{ label: 'Standard serving (~150g)', mass_g: 150 }])
    }
  }

  const getMassG = () => {
    if (selectedServing?.mass_g) return selectedServing.mass_g
    const g = parseFloat(customGrams)
    return isNaN(g) ? null : g
  }

  const getCaloriePreview = () => {
    const mass = getMassG()
    if (!mass || !selectedFood) return null
    return Math.round((selectedFood.calories_per_100g * mass) / 100)
  }

  const handleLog = async () => {
    if (!selectedFood) return setError('Please select a food item.')
    const mass = getMassG()
    if (!mass || mass <= 0) return setError('Please select a serving size or enter grams.')
    setError(''); setLoading(true)
    try {
      const res = await createManualLog({
        username,
        food_name: selectedFood.name,
        display_name: selectedFood.display_name || selectedFood.name,
        quantity_description: selectedServing?.label || `${mass}g`,
        mass_g: mass,
        meal_type: mealType,
        log_date: logDate,
        entry_method: 'manual',
      })
      setSuccess(res)
      setRecentLogs(prev => [res.log, ...prev.slice(0, 9)])
      setSelectedFood(null); setQuery(''); setServings([])
      setSelectedServing(null); setCustomGrams('')
      setTimeout(() => setSuccess(null), 4000)
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to log food. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  // Voice input
  const startVoice = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SR) return setError('Voice input is not supported in this browser. Please use Chrome.')
    const rec = new SR()
    rec.lang = 'en-IN'
    rec.interimResults = false
    rec.onresult = (e) => {
      const text = e.results[0][0].transcript
      setQuery(text)
      setListening(false)
    }
    rec.onerror = () => { setListening(false); setError('Voice recognition failed. Please try again.') }
    rec.onend = () => setListening(false)
    recognitionRef.current = rec
    rec.start()
    setListening(true)
  }

  const stopVoice = () => {
    recognitionRef.current?.stop()
    setListening(false)
  }

  const calPreview = getCaloriePreview()

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Manual Food Entry</h1>
        <p className="page-sub">Log food without uploading a photo. Search by name and select a serving size.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 20, alignItems: 'start' }}>
        {/* Main form */}
        <motion.div className="card" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          {/* Meal type */}
          <div style={{ marginBottom: 20 }}>
            <label className="form-label">Meal Type</label>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 6 }}>
              {MEAL_TYPES.map(mt => (
                <button key={mt.value}
                  className={`btn btn-sm ${mealType === mt.value ? 'btn-primary' : 'btn-ghost'}`}
                  onClick={() => setMealType(mt.value)}
                  style={{ fontSize: '0.85rem' }}>
                  {mt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Date */}
          <div style={{ marginBottom: 20 }}>
            <label className="form-label">Date</label>
            <input type="date" className="form-input" value={logDate}
              onChange={e => setLogDate(e.target.value)}
              max={new Date().toISOString().split('T')[0]}
              style={{ maxWidth: 200, marginTop: 6 }} />
          </div>

          {/* Food search */}
          <div style={{ marginBottom: 16, position: 'relative' }}>
            <label className="form-label">Search Food</label>
            <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
              <div style={{ position: 'relative', flex: 1 }}>
                <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#829088' }} />
                <input
                  ref={searchRef}
                  className="form-input"
                  style={{ paddingLeft: 36 }}
                  placeholder="Type food name (e.g. idli, rice, banana)…"
                  value={query}
                  onChange={e => { setQuery(e.target.value); setSelectedFood(null) }}
                />
              </div>
              <button className={`btn ${listening ? 'btn-primary' : 'btn-ghost'}`}
                onClick={listening ? stopVoice : startVoice}
                title={listening ? 'Stop listening' : 'Voice input'}>
                {listening ? <MicOff size={16} /> : <Mic size={16} />}
              </button>
            </div>
            {listening && (
              <p style={{ fontSize: '0.8rem', color: '#153D35', marginTop: 4 }}>
                🎤 Listening… speak the food name
              </p>
            )}

            {/* Autocomplete dropdown */}
            <AnimatePresence>
              {suggestions.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                  style={{
                    position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 100,
                    background: '#fff', border: '1px solid #D4E4D4', borderRadius: 10,
                    boxShadow: '0 8px 24px rgba(0,0,0,0.12)', marginTop: 4, overflow: 'hidden',
                  }}>
                  {suggestions.map((food, i) => (
                    <div key={i}
                      onClick={() => selectFood(food)}
                      style={{
                        padding: '10px 14px', cursor: 'pointer', display: 'flex',
                        justifyContent: 'space-between', alignItems: 'center',
                        borderBottom: i < suggestions.length - 1 ? '1px solid #F0F4F0' : 'none',
                        transition: 'background 0.15s',
                      }}
                      onMouseEnter={e => e.currentTarget.style.background = '#F5FAF5'}
                      onMouseLeave={e => e.currentTarget.style.background = '#fff'}>
                      <div>
                        <span style={{ fontWeight: 600, fontSize: '0.9rem', color: '#293B34' }}>
                          {food.display_name || food.name}
                        </span>
                        <span style={{ fontSize: '0.75rem', color: '#829088', marginLeft: 8 }}>
                          {food.category}
                        </span>
                      </div>
                      <span style={{ fontSize: '0.8rem', color: '#153D35', fontWeight: 600 }}>
                        {food.calories_per_100g} kcal/100g
                      </span>
                    </div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Serving size */}
          {selectedFood && servings.length > 0 && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ marginBottom: 16 }}>
              <label className="form-label">Serving Size</label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 6 }}>
                {servings.map((s, i) => (
                  <label key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
                    <input type="radio" name="serving"
                      checked={selectedServing?.label === s.label}
                      onChange={() => { setSelectedServing(s); setCustomGrams('') }}
                    />
                    <span style={{ fontSize: '0.9rem', color: '#293B34' }}>{s.label}</span>
                    {s.mass_g && (
                      <span style={{ fontSize: '0.8rem', color: '#829088' }}>
                        ≈ {Math.round(selectedFood.calories_per_100g * s.mass_g / 100)} kcal
                      </span>
                    )}
                  </label>
                ))}
                <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
                  <input type="radio" name="serving"
                    checked={selectedServing === null && customGrams !== ''}
                    onChange={() => setSelectedServing(null)}
                  />
                  <span style={{ fontSize: '0.9rem', color: '#293B34' }}>Custom grams:</span>
                  <input type="number" className="form-input" placeholder="e.g. 200"
                    value={customGrams}
                    onChange={e => { setCustomGrams(e.target.value); setSelectedServing(null) }}
                    style={{ width: 100, padding: '4px 10px' }} min="1" max="2000" />
                  <span style={{ fontSize: '0.85rem', color: '#829088' }}>g</span>
                </label>
              </div>
            </motion.div>
          )}

          {/* Calorie preview */}
          {calPreview != null && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              style={{ background: '#F0FDF4', border: '1px solid #BBF7D0', borderRadius: 10, padding: '10px 16px', marginBottom: 16 }}>
              <span style={{ fontSize: '0.9rem', color: '#166534' }}>
                Estimated: <strong>{calPreview} kcal</strong>
                {selectedFood && (
                  <span style={{ marginLeft: 8, color: '#829088', fontSize: '0.8rem' }}>
                    · {Math.round(selectedFood.protein_per_100g * getMassG() / 100)}g protein
                    · {Math.round(selectedFood.carbs_per_100g * getMassG() / 100)}g carbs
                    · {Math.round(selectedFood.fat_per_100g * getMassG() / 100)}g fat
                  </span>
                )}
              </span>
            </motion.div>
          )}

          {error && (
            <div className="alert alert-error" style={{ marginBottom: 12 }}>
              <AlertCircle size={14} /> {error}
            </div>
          )}
          {success && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              className="alert" style={{ background: '#F0FDF4', border: '1px solid #BBF7D0', color: '#166534', marginBottom: 12 }}>
              <CheckCircle size={14} /> {success.log?.display_name || 'Food'} logged successfully!
            </motion.div>
          )}

          <button className="btn btn-primary" onClick={handleLog}
            disabled={loading || !selectedFood || !getMassG()}
            style={{ width: '100%' }}>
            <Plus size={16} /> {loading ? 'Logging…' : 'Log Food'}
          </button>
        </motion.div>

        {/* Recent logs sidebar */}
        <motion.div className="card" initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#293B34', marginBottom: 12 }}>
            Recently Logged
          </h3>
          {recentLogs.length === 0 ? (
            <p style={{ fontSize: '0.85rem', color: '#829088', textAlign: 'center', padding: '20px 0' }}>
              No entries yet. Log your first food above.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {recentLogs.map((log, i) => (
                <div key={i} style={{ padding: '8px 12px', background: '#F8FAF8', borderRadius: 8, fontSize: '0.85rem' }}>
                  <div style={{ fontWeight: 600, color: '#293B34' }}>{log.display_name || log.food_name}</div>
                  <div style={{ color: '#829088', marginTop: 2 }}>
                    {log.quantity_description} · {Math.round(log.calories_kcal || 0)} kcal
                  </div>
                </div>
              ))}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  )
}
