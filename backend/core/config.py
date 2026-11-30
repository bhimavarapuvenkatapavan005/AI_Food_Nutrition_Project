"""
Application configuration.
Values can be overridden via environment variables.
"""

import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent.parent

# Server
HOST = os.getenv("HOST", "0.0.0.0")
PORT = int(os.getenv("PORT", 8000))

# CORS
ALLOWED_ORIGINS = os.getenv(
    "ALLOWED_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000"
).split(",")

# File uploads
UPLOADS_DIR = BASE_DIR / "uploads"
MAX_UPLOAD_SIZE_MB = int(os.getenv("MAX_UPLOAD_SIZE_MB", 10))
ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".bmp"}

# Database
DB_PATH = BASE_DIR / "backend" / "food_nutrition.db"
DATABASE_URL = f"sqlite:///{DB_PATH}"

# AI Pipeline
MODELS_DIR = BASE_DIR / "models" / "weights"
