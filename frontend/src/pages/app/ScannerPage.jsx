import { useState, useRef, useCallback, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Upload, X, Scan, Loader, ImageIcon, CheckCircle, AlertCircle } from 'lucide-react'
import { analyzeWithProfile, analyzeQuick } from '../../services/api'
import './ScannerPage.css'

const STEPS = ['Validating image', 'Recognizing food', 'Segmenting regions', 'Estimating portions', 'Calculating nutrition']

export default function ScannerPage({ username }) {
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [dragging, setDragging] = useState(false)
  const [processing, setProcessing] = useState(false)
  const [step, setStep] = useState(0)
  const [error, setError] = useState('')
  const inputRef = useRef()
  const navigate = useNavigate()

  // Clear previous result every time scanner page is opened
  useEffect(() => {
    sessionStorage.removeItem('lastAnalysis')
  }, [])

  const loadFile = f => {
    if (!f) return
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/bmp']
    if (!allowed.includes(f.type)) return setError('Please upload a JPG, PNG, WEBP or BMP image.')
    if (f.size > 10 * 1024 * 1024) return setError('Image must be under 10 MB.')
    setError('')
    setFile(f)
    setPreview(URL.createObjectURL(f))
  }

  const onDrop = useCallback(e => {
    e.preventDefault(); setDragging(false)
    loadFile(e.dataTransfer.files[0])
  }, [])

  const onDragOver = e => { e.preventDefault(); setDragging(true) }
  const onDragLeave = () => setDragging(false)

  const removeFile = () => {
    setFile(null); setPreview(null); setError('')
    if (preview) URL.revokeObjectURL(preview)
  }

  // Reset everything when user wants a fresh scan
  const resetAll = () => {
    removeFile()
    setProcessing(false)
    setStep(0)
    sessionStorage.removeItem('lastAnalysis')
  }

  const analyze = async () => {
    if (!file) return
    setProcessing(true); setError(''); setStep(0)

    // Animate steps slowly — pipeline takes 15-40s on CPU
    const stepTimer = setInterval(() => setStep(s => Math.min(s + 1, STEPS.length - 1)), 6000)

    try {
      const result = username
        ? await analyzeWithProfile(file, username)
        : await analyzeQuick(file)
      clearInterval(stepTimer)
      setStep(STEPS.length - 1)
      // Small delay so user sees the last step complete
      await new Promise(r => setTimeout(r, 400))
      sessionStorage.setItem('lastAnalysis', JSON.stringify(result))
      navigate('/app/analysis')
    } catch (err) {
      clearInterval(stepTimer)
      const msg = err.response?.data?.detail
        || err.message
        || 'Analysis failed. Please try again.'
      setError(msg)
      setProcessing(false)
      setStep(0)
    }
  }

  return (
    <div className="scanner-page">
      <div className="page-header">
        <h1 className="page-title">AI Food Scanner</h1>
        <p className="page-sub">Upload a meal image to explore detected foods, estimated portions and nutrition.</p>
      </div>

      <div className="scanner-layout">
        {/* Upload area */}
        <motion.div className="card scanner-card" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
          {!preview ? (
            <div
              className={`upload-zone ${dragging ? 'upload-zone-drag' : ''}`}
              onDrop={onDrop} onDragOver={onDragOver} onDragLeave={onDragLeave}
              onClick={() => inputRef.current?.click()}
            >
              <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp,image/bmp"
                style={{ display: 'none' }} onChange={e => loadFile(e.target.files[0])} />
              <div className="upload-icon">
                <Upload size={28} />
              </div>
              <p className="upload-title">Drag & drop your food image here</p>
              <p className="upload-sub">or click to browse</p>
              <p className="upload-hint">JPG, PNG, WEBP, BMP · Max 10 MB</p>
            </div>
          ) : (
            <div className="preview-wrap">
              <img src={preview} alt="Food preview" className="preview-img" />
              <button className="preview-remove" onClick={removeFile} title="Remove image">
                <X size={16} />
              </button>
              <div className="preview-info">
                <ImageIcon size={14} />
                <span>{file.name}</span>
                <span className="preview-size">({(file.size / 1024).toFixed(0)} KB)</span>
              </div>
            </div>
          )}

          {error && (
            <motion.div className="alert alert-error" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <AlertCircle size={16} /> {error}
            </motion.div>
          )}

          <button
            className="btn btn-primary btn-lg scanner-btn"
            onClick={analyze}
            disabled={!file || processing}
          >
            {processing
              ? <><Loader size={18} className="spin" /> Analyzing…</>
              : <><Scan size={18} /> Analyze Food</>
            }
          </button>

          {!username && (
            <p className="scanner-hint">
              Analyzing without a profile. <a href="/app/bmi">Set up your profile</a> for personalized recommendations.
            </p>
          )}
        </motion.div>

        {/* Processing overlay */}
        <AnimatePresence>
          {processing && (
            <motion.div className="card processing-card"
              initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}>
              <h3 className="processing-title">AI Pipeline Running</h3>
              <div className="processing-img-wrap">
                {preview && <img src={preview} alt="Analyzing" className="processing-img" />}
                <div className="processing-scan-line" />
              </div>
              <div className="processing-steps">
                {STEPS.map((s, i) => (
                  <div key={s} className={`processing-step ${i < step ? 'step-done' : i === step ? 'step-active' : 'step-pending'}`}>
                    {i < step
                      ? <CheckCircle size={16} />
                      : i === step
                        ? <Loader size={16} className="spin" />
                        : <div className="step-dot" />
                    }
                    <span>{s}</span>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
