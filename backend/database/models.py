"""
Database Models
===============
SQLite database using SQLAlchemy ORM.

Tables:
  users           — user accounts
  profiles        — physical profile (height, weight, age, gender, activity)
  meals           — each food analysis session (image OR manual OR voice)
  food_items      — individual food items within a meal
  recommendations — generated recommendations per meal
  manual_logs     — manual food log entries (no image required)
  chat_history    — AI chatbot conversation history
"""

from datetime import datetime
from sqlalchemy import (
    Column, Integer, Float, String, Text, DateTime,
    ForeignKey, Boolean, create_engine, Date
)
from sqlalchemy.orm import declarative_base, relationship, sessionmaker
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent.parent
DB_PATH = BASE_DIR / "backend" / "food_nutrition.db"

DATABASE_URL = f"sqlite:///{DB_PATH}"

engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), unique=True, nullable=False, index=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    profile = relationship("Profile", back_populates="user", uselist=False)
    meals = relationship("Meal", back_populates="user")
    manual_logs = relationship("ManualLog", back_populates="user")
    chat_history = relationship("ChatHistory", back_populates="user")


class Profile(Base):
    __tablename__ = "profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False)
    age = Column(Integer, nullable=False)
    gender = Column(String(10), nullable=False)
    height_cm = Column(Float, nullable=False)
    weight_kg = Column(Float, nullable=False)
    activity_level = Column(String(30), nullable=False)
    bmi = Column(Float)
    bmi_category = Column(String(30))
    bmr_kcal = Column(Float)
    tdee_kcal = Column(Float)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user = relationship("User", back_populates="profile")


class Meal(Base):
    __tablename__ = "meals"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    image_filename = Column(String(255))
    analyzed_at = Column(DateTime, default=datetime.utcnow)
    total_calories_kcal = Column(Float)
    total_protein_g = Column(Float)
    total_carbs_g = Column(Float)
    total_fat_g = Column(Float)
    total_fiber_g = Column(Float)
    total_mass_g = Column(Float)
    processing_time_seconds = Column(Float)
    notes = Column(Text)

    user = relationship("User", back_populates="meals")
    food_items = relationship("FoodItem", back_populates="meal", cascade="all, delete-orphan")
    recommendations = relationship("Recommendation", back_populates="meal", cascade="all, delete-orphan")


class FoodItem(Base):
    __tablename__ = "food_items"

    id = Column(Integer, primary_key=True, index=True)
    meal_id = Column(Integer, ForeignKey("meals.id"), nullable=False)
    food_name = Column(String(100), nullable=False)
    display_name = Column(String(100))
    detection_confidence = Column(Float)
    estimated_mass_g = Column(Float)
    volume_cm3 = Column(Float)
    estimation_method = Column(String(50))
    estimation_confidence = Column(Float)
    calories_kcal = Column(Float)
    protein_g = Column(Float)
    carbs_g = Column(Float)
    fat_g = Column(Float)
    fiber_g = Column(Float)
    source = Column(String(50))

    meal = relationship("Meal", back_populates="food_items")


class Recommendation(Base):
    __tablename__ = "recommendations"

    id = Column(Integer, primary_key=True, index=True)
    meal_id = Column(Integer, ForeignKey("meals.id"), nullable=False)
    rec_type = Column(String(30))
    priority = Column(String(10))
    message = Column(Text)

    meal = relationship("Meal", back_populates="recommendations")


class ManualLog(Base):
    """
    Manual food log entry — no image required.
    User enters food name + quantity (e.g. "3 idlis", "1 bowl rice").
    """
    __tablename__ = "manual_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    logged_at = Column(DateTime, default=datetime.utcnow)
    log_date = Column(Date, default=datetime.utcnow().date)
    meal_type = Column(String(20), default="other")  # breakfast/lunch/snack/dinner/other
    food_name = Column(String(100), nullable=False)
    display_name = Column(String(100))
    quantity_description = Column(String(100))  # "3 pieces", "1 bowl", "200g"
    estimated_mass_g = Column(Float)
    calories_kcal = Column(Float)
    protein_g = Column(Float)
    carbs_g = Column(Float)
    fat_g = Column(Float)
    fiber_g = Column(Float)
    entry_method = Column(String(20), default="manual")  # manual / voice
    notes = Column(Text)

    user = relationship("User", back_populates="manual_logs")


class ChatHistory(Base):
    """AI chatbot conversation history per user."""
    __tablename__ = "chat_history"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    role = Column(String(10), nullable=False)  # "user" or "assistant"
    message = Column(Text, nullable=False)
    context_type = Column(String(30))  # "nutrition_query", "meal_history", "bmi", etc.

    user = relationship("User", back_populates="chat_history")


def create_tables():
    Base.metadata.create_all(bind=engine)


def get_db():
    """FastAPI dependency — yields a database session."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
