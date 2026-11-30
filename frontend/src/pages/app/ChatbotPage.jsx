import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Send, Mic, MicOff, Volume2, VolumeX, Bot, User, Loader, Trash2 } from 'lucide-react'
import { sendChatMessage, getChatHistory } from '../../services/api'
import { useLang } from '../../context/LanguageContext'

const VOICE_LANG_MAP = {
  en: 'en-IN', hi: 'hi-IN', ta: 'ta-IN',
  te: 'te-IN', bn: 'bn-IN', es: 'es-ES',
}

const SUGGESTIONS_BY_LANG = {
  en: [
    'How many calories did I eat today?',
    'What is my BMI?',
    'How many calories are in 3 idlis?',
    'What are healthy breakfast options?',
    'How much protein did I consume today?',
    'What is my daily calorie requirement?',
  ],
  hi: [
    'आज मैंने कितनी कैलोरी खाई?',
    'मेरा BMI क्या है?',
    '3 इडली में कितनी कैलोरी होती है?',
    'स्वस्थ नाश्ते के विकल्प क्या हैं?',
    'आज मैंने कितना प्रोटीन लिया?',
    'मेरी दैनिक कैलोरी आवश्यकता क्या है?',
  ],
  ta: [
    'இன்று நான் எத்தனை கலோரி சாப்பிட்டேன்?',
    'என் BMI என்ன?',
    '3 இட்லியில் எத்தனை கலோரி உள்ளது?',
    'ஆரோக்கியமான காலை உணவு என்ன?',
    'இன்று நான் எவ்வளவு புரதம் உட்கொண்டேன்?',
    'என் தினசரி கலோரி தேவை என்ன?',
  ],
  te: [
    'నేను ఈరోజు ఎన్ని కేలరీలు తిన్నాను?',
    'నా BMI ఏమిటి?',
    '3 ఇడ్లీలలో ఎన్ని కేలరీలు ఉన్నాయి?',
    'ఆరోగ్యకరమైన అల్పాహారం ఏమిటి?',
    'నేను ఈరోజు ఎంత ప్రోటీన్ తిన్నాను?',
    'నా రోజువారీ కేలరీ అవసరం ఏమిటి?',
  ],
  bn: [
    'আজ আমি কত ক্যালোরি খেয়েছি?',
    'আমার BMI কত?',
    '৩টি ইডলিতে কত ক্যালোরি আছে?',
    'স্বাস্থ্যকর সকালের নাস্তা কী?',
    'আজ আমি কতটুকু প্রোটিন খেয়েছি?',
    'আমার দৈনিক ক্যালোরির প্রয়োজন কত?',
  ],
  es: [
    '¿Cuántas calorías comí hoy?',
    '¿Cuál es mi IMC?',
    '¿Cuántas calorías tienen 3 idlis?',
    '¿Cuáles son opciones saludables para el desayuno?',
    '¿Cuánta proteína consumí hoy?',
    '¿Cuál es mi requerimiento calórico diario?',
  ],
}

export default function ChatbotPage({ username }) {
  const { t, lang } = useLang()
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      message: `Hello${username ? `, ${username}` : ''}! I'm your AI nutrition assistant. Ask me about your meals, calories, BMI, or healthy food choices.`,
      created_at: new Date().toISOString(),
    }
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [listening, setListening] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const [ttsEnabled, setTtsEnabled] = useState(true)
  const [error, setError] = useState('')
  const bottomRef = useRef()
  const recognitionRef = useRef(null)

  const suggestions = SUGGESTIONS_BY_LANG[lang] || SUGGESTIONS_BY_LANG.en
  const voiceLang = VOICE_LANG_MAP[lang] || 'en-IN'

  // Load chat history on mount
  useEffect(() => {
    if (!username) return
    getChatHistory(username, 20)
      .then(d => {
        if (d.history?.length > 0) {
          setMessages([
            {
              role: 'assistant',
              message: `Welcome back, ${username}! I remember our previous conversations. How can I help you today?`,
              created_at: new Date().toISOString(),
            },
            ...d.history,
          ])
        }
      })
      .catch(() => {})
  }, [username])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const speak = (text) => {
    if (!ttsEnabled || !window.speechSynthesis) return
    window.speechSynthesis.cancel()
    const utt = new SpeechSynthesisUtterance(text)
    utt.lang = voiceLang
    utt.rate = 0.95
    utt.onstart = () => setSpeaking(true)
    utt.onend = () => setSpeaking(false)
    utt.onerror = () => setSpeaking(false)
    window.speechSynthesis.speak(utt)
  }

  const stopSpeaking = () => {
    window.speechSynthesis?.cancel()
    setSpeaking(false)
  }

  const sendMessage = async (text) => {
    const msg = (text || input).trim()
    if (!msg || loading) return
    setInput('')
    setError('')

    const userMsg = { role: 'user', message: msg, created_at: new Date().toISOString() }
    setMessages(prev => [...prev, userMsg])
    setLoading(true)

    try {
      const res = await sendChatMessage(username || 'guest', msg)
      const botMsg = { role: 'assistant', message: res.response, created_at: new Date().toISOString() }
      setMessages(prev => [...prev, botMsg])
      speak(res.response)
    } catch (err) {
      const errMsg = {
        role: 'assistant',
        message: 'Sorry, I could not process your request. Please check that the backend server is running on port 8000.',
        created_at: new Date().toISOString(),
      }
      setMessages(prev => [...prev, errMsg])
      setError(t.chatError)
    } finally {
      setLoading(false)
    }
  }

  const startVoice = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SR) return setError('Voice input is not supported in this browser. Please use Chrome.')
    stopSpeaking()
    const rec = new SR()
    rec.lang = voiceLang
    rec.interimResults = false
    rec.onresult = (e) => {
      const text = e.results[0][0].transcript
      setInput(text)
      setListening(false)
      sendMessage(text)
    }
    rec.onerror = () => { setListening(false); setError('Voice recognition failed.') }
    rec.onend = () => setListening(false)
    recognitionRef.current = rec
    rec.start()
    setListening(true)
  }

  const stopVoice = () => {
    recognitionRef.current?.stop()
    setListening(false)
  }

  const clearChat = () => {
    setMessages([{
      role: 'assistant',
      message: `Chat cleared. How can I help you, ${username || 'there'}?`,
      created_at: new Date().toISOString(),
    }])
    stopSpeaking()
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 120px)', gap: 0 }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div>
          <h1 className="page-title">{t.chatTitle}</h1>
          <p className="page-sub">{t.chatSub}</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            className={`btn btn-sm ${ttsEnabled ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => { setTtsEnabled(!ttsEnabled); if (speaking) stopSpeaking() }}
            title={ttsEnabled ? 'Disable voice responses' : 'Enable voice responses'}
          >
            {ttsEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
            {ttsEnabled ? t.chatVoiceOn : t.chatVoiceOff}
          </button>
          {speaking && (
            <button className="btn btn-sm btn-ghost" onClick={stopSpeaking}>
              <VolumeX size={16} /> {t.chatStop}
            </button>
          )}
          <button className="btn btn-sm btn-ghost" onClick={clearChat} title="Clear chat">
            <Trash2 size={16} />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="card" style={{ flex: 1, overflowY: 'auto', padding: '16px', display: 'flex', flexDirection: 'column', gap: 12, minHeight: 0 }}>
        <AnimatePresence initial={false}>
          {messages.map((msg, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              style={{
                display: 'flex', gap: 10,
                flexDirection: msg.role === 'user' ? 'row-reverse' : 'row',
                alignItems: 'flex-start',
              }}
            >
              <div style={{
                width: 32, height: 32, borderRadius: '50%', flexShrink: 0,
                background: msg.role === 'user' ? '#153D35' : '#F0FDF4',
                border: msg.role === 'assistant' ? '1px solid #BBF7D0' : 'none',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                {msg.role === 'user' ? <User size={16} color="white" /> : <Bot size={16} color="#153D35" />}
              </div>
              <div style={{
                maxWidth: '75%',
                background: msg.role === 'user' ? '#153D35' : '#F8FAF8',
                color: msg.role === 'user' ? 'white' : '#293B34',
                borderRadius: msg.role === 'user' ? '16px 4px 16px 16px' : '4px 16px 16px 16px',
                padding: '10px 14px', fontSize: '0.9rem', lineHeight: 1.5,
                border: msg.role === 'assistant' ? '1px solid #E4EAE4' : 'none',
                whiteSpace: 'pre-wrap',
              }}>
                {msg.message}
                <div style={{ fontSize: '0.7rem', opacity: 0.6, marginTop: 4, textAlign: msg.role === 'user' ? 'right' : 'left' }}>
                  {new Date(msg.created_at).toLocaleTimeString('en', { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {loading && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#F0FDF4', border: '1px solid #BBF7D0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Bot size={16} color="#153D35" />
            </div>
            <div style={{ background: '#F8FAF8', border: '1px solid #E4EAE4', borderRadius: '4px 16px 16px 16px', padding: '10px 16px' }}>
              <Loader size={16} className="spin" color="#153D35" />
            </div>
          </motion.div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Suggestions */}
      {messages.length <= 2 && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', padding: '12px 0 8px' }}>
          {suggestions.map((s, i) => (
            <button key={i} onClick={() => sendMessage(s)}
              style={{
                background: '#F0FDF4', border: '1px solid #BBF7D0', borderRadius: 20,
                padding: '6px 14px', fontSize: '0.8rem', color: '#153D35', cursor: 'pointer',
                transition: 'background 0.15s',
              }}
              onMouseEnter={e => e.currentTarget.style.background = '#DCFCE7'}
              onMouseLeave={e => e.currentTarget.style.background = '#F0FDF4'}
            >
              {s}
            </button>
          ))}
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="alert alert-error" style={{ margin: '4px 0' }}>
          {error}
        </div>
      )}

      {/* Input */}
      <div style={{ display: 'flex', gap: 8, paddingTop: 8 }}>
        <input
          className="form-input"
          style={{ flex: 1 }}
          placeholder={listening ? t.chatListening : t.chatPlaceholder}
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendMessage()}
          disabled={loading || listening}
        />
        <button
          className={`btn ${listening ? 'btn-primary' : 'btn-ghost'}`}
          onClick={listening ? stopVoice : startVoice}
          title={listening ? 'Stop listening' : 'Voice input'}
          disabled={loading}
        >
          {listening ? <MicOff size={18} /> : <Mic size={18} />}
        </button>
        <button
          className="btn btn-primary"
          onClick={() => sendMessage()}
          disabled={!input.trim() || loading}
        >
          <Send size={18} />
        </button>
      </div>
    </div>
  )
}
