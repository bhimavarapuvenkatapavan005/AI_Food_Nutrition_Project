"""
FastAPI Backend — AI Food Nutrition System
==========================================
Endpoints:
  POST /api/analyze              — analyze food image (with profile)
  POST /api/analyze/quick        — analyze food image (without profile)
  POST /api/profile              — create or update user profile
  GET  /api/profile/{username}   — get user profile
  GET  /api/history/{username}   — get meal history
  GET  /api/history/meal/{id}    — get single meal detail
  DELETE /api/history/meal/{id}  — delete a meal
  GET  /api/dashboard/{username} — get dashboard summary
  GET  /api/food/search          — search food database
  GET  /api/food/servings/{name} — get serving options for a food
  POST /api/manual/log           — log food manually (no image)
  GET  /api/manual/logs/{username} — get manual logs
  DELETE /api/manual/log/{id}    — delete a manual log
  GET  /api/analytics/{username}/daily   — daily nutrition summary
  GET  /api/analytics/{username}/weekly  — weekly nutrition summary
  GET  /api/analytics/{username}/monthly — monthly nutrition summary
  POST /api/chat                 — AI chatbot query
  GET  /api/health               — health check
"""

import os
import uuid
import shutil
from pathlib import Path
from datetime import datetime, date, timedelta
from typing import Optional
from collections import defaultdict

from fastapi import FastAPI, File, UploadFile, Form, Depends, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from sqlalchemy import func

import sys
BASE_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BASE_DIR))

from backend.utils.logger import get_logger
logger = get_logger("backend")

from backend.database.models import (
    create_tables, get_db, User, Profile, Meal, FoodItem,
    Recommendation, ManualLog, ChatHistory
)
from ai_pipeline.pipeline import analyze_food_image, analyze_with_profile

UPLOADS_DIR = BASE_DIR / "uploads"
UPLOADS_DIR.mkdir(exist_ok=True)

create_tables()

app = FastAPI(
    title="AI Food Nutrition System",
    description="AI-based food detection, calorie estimation and BMI-based dietary recommendation",
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/uploads", StaticFiles(directory=str(UPLOADS_DIR)), name="uploads")


# ─── Pydantic Schemas ────────────────────────────────────────────────────────

class ProfileCreate(BaseModel):
    username: str = Field(..., min_length=2, max_length=50)
    age: int = Field(..., ge=5, le=120)
    gender: str = Field(..., pattern="^(male|female)$")
    height_cm: float = Field(..., ge=50, le=300)
    weight_kg: float = Field(..., ge=10, le=500)
    activity_level: str = Field(..., pattern="^(sedentary|lightly_active|moderately_active|very_active|extra_active)$")


class ManualLogCreate(BaseModel):
    username: str
    food_name: str
    display_name: Optional[str] = None
    quantity_description: Optional[str] = None
    mass_g: float = Field(..., gt=0, le=2000)
    meal_type: str = "other"
    log_date: Optional[str] = None
    entry_method: str = "manual"
    notes: Optional[str] = None


class ChatRequest(BaseModel):
    username: str
    message: str


class FoodCorrectionRequest(BaseModel):
    meal_id: int
    food_item_index: int = 0
    corrected_food_name: str
    corrected_mass_g: Optional[float] = None


# ─── Helpers ─────────────────────────────────────────────────────────────────

def save_upload(file: UploadFile) -> tuple:
    ext = Path(file.filename).suffix.lower()
    allowed = {".jpg", ".jpeg", ".png", ".webp", ".bmp"}
    if ext not in allowed:
        raise HTTPException(400, f"Unsupported file type '{ext}'.")
    unique_name = f"{uuid.uuid4().hex}{ext}"
    save_path = UPLOADS_DIR / unique_name
    with open(save_path, "wb") as f:
        shutil.copyfileobj(file.file, f)
    size_mb = save_path.stat().st_size / (1024 * 1024)
    if size_mb > 10:
        save_path.unlink()
        raise HTTPException(400, "Image too large. Maximum 10 MB.")
    return str(save_path), unique_name


def get_or_create_user(username: str, db: Session) -> User:
    user = db.query(User).filter(User.username == username).first()
    if not user:
        user = User(username=username)
        db.add(user)
        db.commit()
        db.refresh(user)
    return user


def save_meal_to_db(db, user_id, image_filename, analysis_result) -> Meal:
    nutrition = analysis_result.get("nutrition", {})
    totals = nutrition.get("totals", {})
    portion_items = analysis_result.get("portion_estimation", [])
    nutrition_items = nutrition.get("items", [])
    recs = analysis_result.get("recommendations", {}).get("recommendations", [])

    meal = Meal(
        user_id=user_id,
        image_filename=image_filename,
        total_calories_kcal=totals.get("total_calories_kcal"),
        total_protein_g=totals.get("total_protein_g"),
        total_carbs_g=totals.get("total_carbs_g"),
        total_fat_g=totals.get("total_fat_g"),
        total_fiber_g=totals.get("total_fiber_g"),
        total_mass_g=totals.get("total_mass_g"),
        processing_time_seconds=analysis_result.get("processing_time_seconds"),
    )
    db.add(meal)
    db.flush()

    for i, portion in enumerate(portion_items):
        nut = nutrition_items[i] if i < len(nutrition_items) else {}
        db.add(FoodItem(
            meal_id=meal.id,
            food_name=portion.get("food_name"),
            display_name=portion.get("display_name"),
            detection_confidence=portion.get("detection_confidence"),
            estimated_mass_g=portion.get("estimated_mass_g"),
            volume_cm3=portion.get("volume_cm3"),
            estimation_method=portion.get("estimation_method"),
            estimation_confidence=portion.get("confidence"),
            calories_kcal=nut.get("calories_kcal"),
            protein_g=nut.get("protein_g"),
            carbs_g=nut.get("carbs_g"),
            fat_g=nut.get("fat_g"),
            fiber_g=nut.get("fiber_g"),
            source=portion.get("source"),
        ))

    for rec in recs:
        db.add(Recommendation(
            meal_id=meal.id,
            rec_type=rec.get("type"),
            priority=rec.get("priority"),
            message=rec.get("message"),
        ))

    db.commit()
    db.refresh(meal)
    return meal


def _meal_to_dict(m: Meal) -> dict:
    return {
        "meal_id": m.id,
        "analyzed_at": m.analyzed_at.isoformat(),
        "image_url": f"/uploads/{m.image_filename}" if m.image_filename else None,
        "total_calories_kcal": m.total_calories_kcal,
        "total_protein_g": m.total_protein_g,
        "total_carbs_g": m.total_carbs_g,
        "total_fat_g": m.total_fat_g,
        "total_mass_g": m.total_mass_g,
        "food_count": len(m.food_items),
        "foods": [fi.display_name or fi.food_name for fi in m.food_items],
        "source": "image",
    }


def _log_to_dict(lg: ManualLog) -> dict:
    return {
        "log_id": lg.id,
        "logged_at": lg.logged_at.isoformat(),
        "log_date": lg.log_date.isoformat() if lg.log_date else None,
        "meal_type": lg.meal_type,
        "food_name": lg.food_name,
        "display_name": lg.display_name or lg.food_name,
        "quantity_description": lg.quantity_description,
        "estimated_mass_g": lg.estimated_mass_g,
        "calories_kcal": lg.calories_kcal,
        "protein_g": lg.protein_g,
        "carbs_g": lg.carbs_g,
        "fat_g": lg.fat_g,
        "fiber_g": lg.fiber_g,
        "entry_method": lg.entry_method,
        "source": "manual",
    }


# ─── Food Correction ─────────────────────────────────────────────────────────

@app.post("/api/correct")
def correct_food_prediction(data: FoodCorrectionRequest, db: Session = Depends(get_db)):
    """Allow user to correct an incorrect food prediction and recalculate nutrition."""
    from ai_pipeline.nutrition.nutrition_engine import calculate_nutrition
    from ai_pipeline.portion.portion_estimator import get_typical_portion

    meal = db.query(Meal).filter(Meal.id == data.meal_id).first()
    if not meal:
        raise HTTPException(404, f"Meal {data.meal_id} not found")

    food_items = meal.food_items
    if data.food_item_index >= len(food_items):
        raise HTTPException(400, "food_item_index out of range")

    item = food_items[data.food_item_index]
    mass_g = data.corrected_mass_g or item.estimated_mass_g or get_typical_portion(data.corrected_food_name)
    nut = calculate_nutrition(data.corrected_food_name, mass_g)

    item.food_name = data.corrected_food_name
    item.display_name = data.corrected_food_name.replace("_", " ").title()
    item.estimated_mass_g = mass_g
    item.calories_kcal = nut.get("calories_kcal", 0)
    item.protein_g = nut.get("protein_g", 0)
    item.carbs_g = nut.get("carbs_g", 0)
    item.fat_g = nut.get("fat_g", 0)
    item.fiber_g = nut.get("fiber_g", 0)

    # Recalculate meal totals
    meal.total_calories_kcal = sum(fi.calories_kcal or 0 for fi in food_items)
    meal.total_protein_g = sum(fi.protein_g or 0 for fi in food_items)
    meal.total_carbs_g = sum(fi.carbs_g or 0 for fi in food_items)
    meal.total_fat_g = sum(fi.fat_g or 0 for fi in food_items)
    meal.total_fiber_g = sum(fi.fiber_g or 0 for fi in food_items)

    db.commit()
    return {
        "message": "Food corrected and nutrition recalculated",
        "corrected_food": data.corrected_food_name,
        "nutrition": nut,
        "new_meal_totals": {
            "calories_kcal": meal.total_calories_kcal,
            "protein_g": meal.total_protein_g,
            "carbs_g": meal.total_carbs_g,
            "fat_g": meal.total_fat_g,
        }
    }


# ─── Core Endpoints ───────────────────────────────────────────────────────────

@app.get("/api/health")
def health_check():
    return {"status": "ok", "message": "AI Food Nutrition System v2 is running"}


@app.post("/api/profile")
def create_or_update_profile(data: ProfileCreate, db: Session = Depends(get_db)):
    from ai_pipeline.nutrition.bmi_energy import get_energy_profile
    user = get_or_create_user(data.username, db)
    energy = get_energy_profile(data.weight_kg, data.height_cm, data.age, data.gender, data.activity_level)
    profile = db.query(Profile).filter(Profile.user_id == user.id).first()
    if profile:
        profile.age = data.age
        profile.gender = data.gender
        profile.height_cm = data.height_cm
        profile.weight_kg = data.weight_kg
        profile.activity_level = data.activity_level
        profile.bmi = energy["bmi"]
        profile.bmi_category = energy["bmi_category"]
        profile.bmr_kcal = energy["bmr_kcal"]
        profile.tdee_kcal = energy["tdee_kcal"]
    else:
        profile = Profile(
            user_id=user.id, age=data.age, gender=data.gender,
            height_cm=data.height_cm, weight_kg=data.weight_kg,
            activity_level=data.activity_level, bmi=energy["bmi"],
            bmi_category=energy["bmi_category"], bmr_kcal=energy["bmr_kcal"],
            tdee_kcal=energy["tdee_kcal"],
        )
        db.add(profile)
    db.commit()
    return {"message": "Profile saved successfully", "username": data.username, "energy_profile": energy}


@app.get("/api/profile/{username}")
def get_profile(username: str, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == username).first()
    if not user or not user.profile:
        raise HTTPException(404, f"Profile not found for '{username}'")
    p = user.profile
    return {
        "username": username, "age": p.age, "gender": p.gender,
        "height_cm": p.height_cm, "weight_kg": p.weight_kg,
        "activity_level": p.activity_level, "bmi": p.bmi,
        "bmi_category": p.bmi_category, "bmr_kcal": p.bmr_kcal, "tdee_kcal": p.tdee_kcal,
    }


@app.post("/api/analyze")
async def analyze_with_user_profile(
    file: UploadFile = File(...),
    username: str = Form(...),
    db: Session = Depends(get_db),
):
    user = db.query(User).filter(User.username == username).first()
    if not user or not user.profile:
        raise HTTPException(404, f"Profile not found for '{username}'. Create a profile first.")

    image_path, image_filename = save_upload(file)
    p = user.profile
    today = date.today()
    today_meals = db.query(Meal).filter(
        Meal.user_id == user.id, func.date(Meal.analyzed_at) == today
    ).all()
    today_logs = db.query(ManualLog).filter(
        ManualLog.user_id == user.id, ManualLog.log_date == today
    ).all()
    daily_calories = sum(m.total_calories_kcal or 0 for m in today_meals) + sum(lg.calories_kcal or 0 for lg in today_logs)
    daily_protein = sum(m.total_protein_g or 0 for m in today_meals) + sum(lg.protein_g or 0 for lg in today_logs)
    daily_fiber = sum(m.total_fiber_g or 0 for m in today_meals) + sum(lg.fiber_g or 0 for lg in today_logs)

    result = analyze_with_profile(
        image_path=image_path, weight_kg=p.weight_kg, height_cm=p.height_cm,
        age=p.age, gender=p.gender, activity_level=p.activity_level,
        daily_calories_so_far=daily_calories, daily_protein_so_far=daily_protein,
        daily_fiber_so_far=daily_fiber,
    )
    if not result["success"]:
        raise HTTPException(500, result.get("error", "Analysis failed"))

    meal = save_meal_to_db(db, user.id, image_filename, result)
    result["meal_id"] = meal.id
    result["image_url"] = f"/uploads/{image_filename}"
    return result


@app.post("/api/analyze/quick")
async def analyze_quick(file: UploadFile = File(...)):
    image_path, image_filename = save_upload(file)
    result = analyze_food_image(image_path)
    if not result["success"]:
        raise HTTPException(500, result.get("error", "Analysis failed"))
    result["image_url"] = f"/uploads/{image_filename}"
    return result


# ─── History ──────────────────────────────────────────────────────────────────

@app.get("/api/history/{username}")
def get_history(username: str, limit: int = 20, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == username).first()
    if not user:
        return {"username": username, "total_meals": 0, "meals": []}
    meals = (
        db.query(Meal).filter(Meal.user_id == user.id)
        .order_by(Meal.analyzed_at.desc()).limit(limit).all()
    )
    return {"username": username, "total_meals": len(meals), "meals": [_meal_to_dict(m) for m in meals]}


@app.get("/api/history/meal/{meal_id}")
def get_meal_detail(meal_id: int, db: Session = Depends(get_db)):
    meal = db.query(Meal).filter(Meal.id == meal_id).first()
    if not meal:
        raise HTTPException(404, f"Meal {meal_id} not found")
    return {
        "meal_id": meal.id,
        "analyzed_at": meal.analyzed_at.isoformat(),
        "image_url": f"/uploads/{meal.image_filename}" if meal.image_filename else None,
        "totals": {
            "calories_kcal": meal.total_calories_kcal, "protein_g": meal.total_protein_g,
            "carbs_g": meal.total_carbs_g, "fat_g": meal.total_fat_g,
            "fiber_g": meal.total_fiber_g, "mass_g": meal.total_mass_g,
        },
        "food_items": [
            {
                "food_name": fi.food_name, "display_name": fi.display_name,
                "estimated_mass_g": fi.estimated_mass_g, "estimation_method": fi.estimation_method,
                "calories_kcal": fi.calories_kcal, "protein_g": fi.protein_g,
                "carbs_g": fi.carbs_g, "fat_g": fi.fat_g,
            }
            for fi in meal.food_items
        ],
        "recommendations": [
            {"type": r.rec_type, "priority": r.priority, "message": r.message}
            for r in meal.recommendations
        ],
    }


@app.delete("/api/history/meal/{meal_id}")
def delete_meal(meal_id: int, db: Session = Depends(get_db)):
    meal = db.query(Meal).filter(Meal.id == meal_id).first()
    if not meal:
        raise HTTPException(404, f"Meal {meal_id} not found")
    db.delete(meal)
    db.commit()
    return {"message": f"Meal {meal_id} deleted"}


# ─── Dashboard ────────────────────────────────────────────────────────────────

@app.get("/api/dashboard/{username}")
def get_dashboard(username: str, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == username).first()
    if not user:
        return {
            "username": username,
            "profile": {"bmi": None, "bmi_category": None, "tdee_kcal": None},
            "today": {"date": date.today().isoformat(), "meal_count": 0,
                      "calories_consumed": 0, "calories_remaining": None,
                      "protein_g": 0, "carbs_g": 0, "fat_g": 0},
            "recent_meals": [],
        }

    today = date.today()
    today_meals = db.query(Meal).filter(
        Meal.user_id == user.id, func.date(Meal.analyzed_at) == today
    ).all()
    today_logs = db.query(ManualLog).filter(
        ManualLog.user_id == user.id, ManualLog.log_date == today
    ).all()

    daily_calories = sum(m.total_calories_kcal or 0 for m in today_meals) + sum(lg.calories_kcal or 0 for lg in today_logs)
    daily_protein = sum(m.total_protein_g or 0 for m in today_meals) + sum(lg.protein_g or 0 for lg in today_logs)
    daily_carbs = sum(m.total_carbs_g or 0 for m in today_meals) + sum(lg.carbs_g or 0 for lg in today_logs)
    daily_fat = sum(m.total_fat_g or 0 for m in today_meals) + sum(lg.fat_g or 0 for lg in today_logs)

    recent_meals = (
        db.query(Meal).filter(Meal.user_id == user.id)
        .order_by(Meal.analyzed_at.desc()).limit(5).all()
    )
    recent_logs = (
        db.query(ManualLog).filter(ManualLog.user_id == user.id)
        .order_by(ManualLog.logged_at.desc()).limit(5).all()
    )

    profile = user.profile
    tdee = profile.tdee_kcal if profile else None
    calorie_remaining = round(tdee - daily_calories, 1) if tdee else None

    return {
        "username": username,
        "profile": {
            "bmi": profile.bmi if profile else None,
            "bmi_category": profile.bmi_category if profile else None,
            "tdee_kcal": profile.tdee_kcal if profile else None,
        },
        "today": {
            "date": today.isoformat(),
            "meal_count": len(today_meals) + len(today_logs),
            "calories_consumed": round(daily_calories, 1),
            "calories_remaining": calorie_remaining,
            "protein_g": round(daily_protein, 1),
            "carbs_g": round(daily_carbs, 1),
            "fat_g": round(daily_fat, 1),
        },
        "recent_meals": [
            {
                "meal_id": m.id, "analyzed_at": m.analyzed_at.isoformat(),
                "foods": [fi.display_name or fi.food_name for fi in m.food_items],
                "calories_kcal": m.total_calories_kcal,
                "image_url": f"/uploads/{m.image_filename}" if m.image_filename else None,
                "source": "image",
            }
            for m in recent_meals
        ] + [
            {
                "log_id": lg.id, "analyzed_at": lg.logged_at.isoformat(),
                "foods": [lg.display_name or lg.food_name],
                "calories_kcal": lg.calories_kcal,
                "image_url": None,
                "source": "manual",
            }
            for lg in recent_logs
        ],
    }


# ─── Food Search ──────────────────────────────────────────────────────────────

@app.get("/api/food/search")
def search_food(q: str = Query("", min_length=0), limit: int = 10):
    from ai_pipeline.nutrition.food_search import search_foods
    results = search_foods(q, limit)
    return {
        "query": q,
        "results": [
            {
                "name": f["name"],
                "display_name": f["name"].replace("_", " ").title(),
                "category": f.get("category", ""),
                "aliases": f.get("aliases", []),
                "calories_per_100g": f["calories_per_100g"],
                "protein_per_100g": f["protein_per_100g"],
                "carbs_per_100g": f["carbs_per_100g"],
                "fat_per_100g": f["fat_per_100g"],
            }
            for f in results
        ],
    }


@app.get("/api/food/servings/{food_name}")
def get_serving_options(food_name: str):
    from ai_pipeline.nutrition.food_search import get_serving_options
    return {"food_name": food_name, "servings": get_serving_options(food_name)}


# ─── Manual Log ───────────────────────────────────────────────────────────────

@app.post("/api/manual/log")
def create_manual_log(data: ManualLogCreate, db: Session = Depends(get_db)):
    from ai_pipeline.nutrition.nutrition_engine import calculate_nutrition
    user = get_or_create_user(data.username, db)

    nut = calculate_nutrition(data.food_name, data.mass_g)
    log_date = date.fromisoformat(data.log_date) if data.log_date else date.today()

    log = ManualLog(
        user_id=user.id,
        log_date=log_date,
        meal_type=data.meal_type,
        food_name=data.food_name,
        display_name=data.display_name or data.food_name.replace("_", " ").title(),
        quantity_description=data.quantity_description,
        estimated_mass_g=data.mass_g,
        calories_kcal=nut.get("calories_kcal", 0),
        protein_g=nut.get("protein_g", 0),
        carbs_g=nut.get("carbs_g", 0),
        fat_g=nut.get("fat_g", 0),
        fiber_g=nut.get("fiber_g", 0),
        entry_method=data.entry_method,
        notes=data.notes,
    )
    db.add(log)
    db.commit()
    db.refresh(log)
    return {
        "message": "Food logged successfully",
        "log": _log_to_dict(log),
        "nutrition": nut,
    }


@app.get("/api/manual/logs/{username}")
def get_manual_logs(username: str, log_date: Optional[str] = None, limit: int = 50, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == username).first()
    if not user:
        return {"username": username, "logs": []}
    q = db.query(ManualLog).filter(ManualLog.user_id == user.id)
    if log_date:
        try:
            d = date.fromisoformat(log_date)
            q = q.filter(ManualLog.log_date == d)
        except ValueError:
            pass
    logs = q.order_by(ManualLog.logged_at.desc()).limit(limit).all()
    return {"username": username, "logs": [_log_to_dict(lg) for lg in logs]}


@app.delete("/api/manual/log/{log_id}")
def delete_manual_log(log_id: int, db: Session = Depends(get_db)):
    log = db.query(ManualLog).filter(ManualLog.id == log_id).first()
    if not log:
        raise HTTPException(404, f"Log {log_id} not found")
    db.delete(log)
    db.commit()
    return {"message": f"Log {log_id} deleted"}


# ─── Analytics ────────────────────────────────────────────────────────────────

def _get_daily_totals(user_id: int, target_date: date, db: Session) -> dict:
    meals = db.query(Meal).filter(
        Meal.user_id == user_id, func.date(Meal.analyzed_at) == target_date
    ).all()
    logs = db.query(ManualLog).filter(
        ManualLog.user_id == user_id, ManualLog.log_date == target_date
    ).all()
    cal = sum(m.total_calories_kcal or 0 for m in meals) + sum(lg.calories_kcal or 0 for lg in logs)
    pro = sum(m.total_protein_g or 0 for m in meals) + sum(lg.protein_g or 0 for lg in logs)
    carb = sum(m.total_carbs_g or 0 for m in meals) + sum(lg.carbs_g or 0 for lg in logs)
    fat = sum(m.total_fat_g or 0 for m in meals) + sum(lg.fat_g or 0 for lg in logs)
    fib = sum(m.total_fiber_g or 0 for m in meals) + sum(lg.fiber_g or 0 for lg in logs)
    count = len(meals) + len(logs)
    return {
        "date": target_date.isoformat(),
        "calories": round(cal, 1), "protein": round(pro, 1),
        "carbs": round(carb, 1), "fat": round(fat, 1),
        "fiber": round(fib, 1), "meal_count": count,
        "has_data": count > 0,
    }


@app.get("/api/analytics/{username}/daily")
def get_daily_analytics(username: str, target_date: Optional[str] = None, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == username).first()
    if not user:
        raise HTTPException(404, "User not found")
    d = date.fromisoformat(target_date) if target_date else date.today()
    totals = _get_daily_totals(user.id, d, db)

    meals = db.query(Meal).filter(
        Meal.user_id == user.id, func.date(Meal.analyzed_at) == d
    ).all()
    logs = db.query(ManualLog).filter(
        ManualLog.user_id == user.id, ManualLog.log_date == d
    ).all()

    all_entries = [_meal_to_dict(m) for m in meals] + [_log_to_dict(lg) for lg in logs]
    all_entries.sort(key=lambda x: x.get("analyzed_at") or x.get("logged_at", ""), reverse=True)

    profile = user.profile
    return {
        "date": d.isoformat(),
        "totals": totals,
        "tdee_kcal": profile.tdee_kcal if profile else None,
        "entries": all_entries,
    }


@app.get("/api/analytics/{username}/weekly")
def get_weekly_analytics(username: str, week_start: Optional[str] = None, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == username).first()
    if not user:
        raise HTTPException(404, "User not found")

    if week_start:
        start = date.fromisoformat(week_start)
    else:
        today = date.today()
        start = today - timedelta(days=today.weekday())

    days = [start + timedelta(days=i) for i in range(7)]
    daily = [_get_daily_totals(user.id, d, db) for d in days]

    days_with_data = [d for d in daily if d["has_data"]]
    n = len(days_with_data) or 1

    profile = user.profile
    return {
        "week_start": start.isoformat(),
        "week_end": (start + timedelta(days=6)).isoformat(),
        "daily": daily,
        "totals": {
            "calories": round(sum(d["calories"] for d in daily), 1),
            "protein": round(sum(d["protein"] for d in daily), 1),
            "carbs": round(sum(d["carbs"] for d in daily), 1),
            "fat": round(sum(d["fat"] for d in daily), 1),
        },
        "averages": {
            "calories": round(sum(d["calories"] for d in days_with_data) / n, 1),
            "protein": round(sum(d["protein"] for d in days_with_data) / n, 1),
            "carbs": round(sum(d["carbs"] for d in days_with_data) / n, 1),
            "fat": round(sum(d["fat"] for d in days_with_data) / n, 1),
        },
        "days_with_data": len(days_with_data),
        "tdee_kcal": profile.tdee_kcal if profile else None,
    }


@app.get("/api/analytics/{username}/monthly")
def get_monthly_analytics(username: str, year: Optional[int] = None, month: Optional[int] = None, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == username).first()
    if not user:
        raise HTTPException(404, "User not found")

    today = date.today()
    y = year or today.year
    m = month or today.month

    import calendar
    _, days_in_month = calendar.monthrange(y, m)
    all_days = [date(y, m, d) for d in range(1, days_in_month + 1)]
    daily = [_get_daily_totals(user.id, d, db) for d in all_days]

    days_with_data = [d for d in daily if d["has_data"]]
    n = len(days_with_data) or 1

    cal_values = [d["calories"] for d in days_with_data]
    profile = user.profile

    return {
        "year": y, "month": m,
        "days_in_month": days_in_month,
        "daily": daily,
        "totals": {
            "calories": round(sum(d["calories"] for d in daily), 1),
            "protein": round(sum(d["protein"] for d in daily), 1),
            "carbs": round(sum(d["carbs"] for d in daily), 1),
            "fat": round(sum(d["fat"] for d in daily), 1),
        },
        "averages": {
            "calories": round(sum(cal_values) / n, 1),
            "protein": round(sum(d["protein"] for d in days_with_data) / n, 1),
            "carbs": round(sum(d["carbs"] for d in days_with_data) / n, 1),
            "fat": round(sum(d["fat"] for d in days_with_data) / n, 1),
        },
        "highest_day": max(daily, key=lambda d: d["calories"])["date"] if days_with_data else None,
        "lowest_day": min(days_with_data, key=lambda d: d["calories"])["date"] if days_with_data else None,
        "days_with_data": len(days_with_data),
        "tdee_kcal": profile.tdee_kcal if profile else None,
    }


# ─── Chatbot ──────────────────────────────────────────────────────────────────

@app.post("/api/chat")
def chat(req: ChatRequest, db: Session = Depends(get_db)):
    from ai_pipeline.nutrition.chatbot_engine import answer_nutrition_question

    user = db.query(User).filter(User.username == req.username).first()
    user_data = {}

    if user:
        today = date.today()
        today_meals = db.query(Meal).filter(
            Meal.user_id == user.id, func.date(Meal.analyzed_at) == today
        ).all()
        today_logs = db.query(ManualLog).filter(
            ManualLog.user_id == user.id, ManualLog.log_date == today
        ).all()

        user_data = {
            "username": req.username,
            "today_calories": sum(m.total_calories_kcal or 0 for m in today_meals) + sum(lg.calories_kcal or 0 for lg in today_logs),
            "today_protein": sum(m.total_protein_g or 0 for m in today_meals) + sum(lg.protein_g or 0 for lg in today_logs),
            "today_carbs": sum(m.total_carbs_g or 0 for m in today_meals) + sum(lg.carbs_g or 0 for lg in today_logs),
            "today_fat": sum(m.total_fat_g or 0 for m in today_meals) + sum(lg.fat_g or 0 for lg in today_logs),
            "meal_count": len(today_meals) + len(today_logs),
        }
        if user.profile:
            user_data["tdee"] = user.profile.tdee_kcal
            user_data["bmi"] = user.profile.bmi
            user_data["bmi_category"] = user.profile.bmi_category

        # Save chat history
        db.add(ChatHistory(user_id=user.id, role="user", message=req.message))

    response = answer_nutrition_question(req.message, user_data)

    if user:
        db.add(ChatHistory(user_id=user.id, role="assistant", message=response))
        db.commit()

    return {"response": response, "user_data_used": bool(user_data)}


@app.get("/api/chat/history/{username}")
def get_chat_history(username: str, limit: int = 20, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == username).first()
    if not user:
        return {"username": username, "history": []}
    history = (
        db.query(ChatHistory).filter(ChatHistory.user_id == user.id)
        .order_by(ChatHistory.created_at.desc()).limit(limit).all()
    )
    return {
        "username": username,
        "history": [
            {"role": h.role, "message": h.message, "created_at": h.created_at.isoformat()}
            for h in reversed(history)
        ],
    }
