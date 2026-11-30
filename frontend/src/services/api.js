import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  timeout: 180000,
})

// ── Profile ──────────────────────────────────────────────
export const createProfile = (data) => api.post('/profile', data).then(r => r.data)
export const saveProfile   = (data) => api.post('/profile', data).then(r => r.data)
export const getProfile    = (username) =>
  api.get(`/profile/${username}`).then(r => r.data).catch(err => {
    if (err.response?.status === 404) return null
    throw err
  })

// ── Analysis ─────────────────────────────────────────────
export const analyzeWithProfile = (file, username) => {
  const fd = new FormData()
  fd.append('file', file)
  fd.append('username', username)
  return api.post('/analyze', fd, { headers: { 'Content-Type': 'multipart/form-data' } }).then(r => r.data)
}

export const analyzeQuick = (file) => {
  const fd = new FormData()
  fd.append('file', file)
  return api.post('/analyze/quick', fd, { headers: { 'Content-Type': 'multipart/form-data' } }).then(r => r.data)
}

export const analyzeFood      = analyzeWithProfile
export const analyzeFoodQuick = analyzeQuick

// ── History ───────────────────────────────────────────────
export const getHistory    = (username, limit = 20) =>
  api.get(`/history/${username}`, { params: { limit } }).then(r => r.data)
export const getMealDetail = (mealId) => api.get(`/history/meal/${mealId}`).then(r => r.data)
export const deleteMeal    = (mealId) => api.delete(`/history/meal/${mealId}`).then(r => r.data)

// ── Dashboard ─────────────────────────────────────────────
export const getDashboard = (username) => api.get(`/dashboard/${username}`).then(r => r.data)

// ── Food Search ───────────────────────────────────────────
export const searchFoods     = (q, limit = 10) => api.get('/food/search', { params: { q, limit } }).then(r => r.data)
export const getServingOptions = (foodName) => api.get(`/food/servings/${foodName}`).then(r => r.data)

// ── Manual Log ────────────────────────────────────────────
export const createManualLog = (data) => api.post('/manual/log', data).then(r => r.data)
export const getManualLogs   = (username, logDate) =>
  api.get(`/manual/logs/${username}`, { params: logDate ? { log_date: logDate } : {} }).then(r => r.data)
export const deleteManualLog = (logId) => api.delete(`/manual/log/${logId}`).then(r => r.data)

// ── Analytics ─────────────────────────────────────────────
export const getDailyAnalytics   = (username, targetDate) =>
  api.get(`/analytics/${username}/daily`, { params: targetDate ? { target_date: targetDate } : {} }).then(r => r.data)
export const getWeeklyAnalytics  = (username, weekStart) =>
  api.get(`/analytics/${username}/weekly`, { params: weekStart ? { week_start: weekStart } : {} }).then(r => r.data)
export const getMonthlyAnalytics = (username, year, month) =>
  api.get(`/analytics/${username}/monthly`, { params: { year, month } }).then(r => r.data)

// ── Food Correction ──────────────────────────────────────
export const correctFoodPrediction = (data) => api.post('/correct', data).then(r => r.data)

// ── Chatbot ───────────────────────────────────────────────
export const sendChatMessage = (username, message) =>
  api.post('/chat', { username, message }).then(r => r.data)
export const getChatHistory  = (username, limit = 20) =>
  api.get(`/chat/history/${username}`, { params: { limit } }).then(r => r.data)

export default api
