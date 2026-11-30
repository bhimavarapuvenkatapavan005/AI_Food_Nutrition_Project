# AI Food Nutrition System

AI-powered food detection, calorie estimation, and BMI-based dietary recommendations.

## Setup

### Backend
```bash
pip install -r requirements.txt
uvicorn backend.main:app --reload --port 8000
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

Frontend runs at http://localhost:3000  
Backend API at http://localhost:8000  
API docs at http://localhost:8000/docs

## Usage

1. Go to **Profile** → enter your details (age, height, weight, activity level)
2. Go to **Analyze** → upload a food photo → get nutrition + recommendations
3. View **Dashboard** for today's calorie summary
4. View **History** for past meals

## Architecture

```
ai_pipeline/        ← AI modules (recognition, detection, segmentation, nutrition)
backend/            ← FastAPI REST API + SQLite database
frontend/src/
  pages/            ← Dashboard, Analyze, History, Profile
  components/       ← Navbar, NutritionCard, MacroChart
  services/api.js   ← Axios API client
  hooks/            ← useUsername (localStorage persistence)
```
