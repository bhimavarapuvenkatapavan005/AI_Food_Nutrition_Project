"""
Startup verification script.
Run this before starting the server to check everything is in place.

Usage:
    python scripts/check_setup.py
"""

import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
WEIGHTS_DIR = BASE_DIR / "models" / "weights"

print("=" * 55)
print("AI FOOD NUTRITION - SETUP CHECK")
print("=" * 55)

errors = []
warnings = []

# 1. Python packages
print("\n[1] Checking Python packages...")
packages = {
    "fastapi": "fastapi",
    "uvicorn": "uvicorn",
    "sqlalchemy": "sqlalchemy",
    "PIL": "Pillow",
    "cv2": "opencv-python",
    "torch": "torch",
    "transformers": "transformers",
    "ultralytics": "ultralytics",
}
for module, pkg in packages.items():
    try:
        __import__(module)
        print(f"    OK {pkg}")
    except ImportError:
        print(f"    MISSING: {pkg}")
        errors.append(f"pip install {pkg}")

# 2. Model weights
print("\n[2] Checking model weights...")
models = ["yolov8n.pt", "yolov8n-seg.pt"]
for m in models:
    p = WEIGHTS_DIR / m
    if p.exists():
        size_mb = p.stat().st_size / (1024 * 1024)
        print(f"    OK {m} ({size_mb:.1f} MB)")
    else:
        print(f"    WARN {m} — not found (will auto-download on first run)")
        warnings.append(m)

vit_cache = WEIGHTS_DIR / "vit_food101"
if vit_cache.exists() and (vit_cache / "config.json").exists():
    print(f"    OK vit_food101 (ViT model cached)")
else:
    print(f"    WARN vit_food101 — not cached (will download ~330 MB on first run)")
    warnings.append("vit_food101")

# 3. Nutrition database
print("\n[3] Checking nutrition database...")
db_path = BASE_DIR / "datasets" / "nutrition_db" / "nutrition_data.json"
if db_path.exists():
    import json
    with open(db_path) as f:
        data = json.load(f)
    print(f"    OK nutrition_data.json ({len(data['foods'])} foods)")
else:
    print(f"    MISSING nutrition_data.json")
    errors.append("nutrition_data.json not found")

# 4. Directories
print("\n[4] Checking directories...")
dirs = ["uploads", "logs", "models/weights"]
for d in dirs:
    p = BASE_DIR / d
    p.mkdir(parents=True, exist_ok=True)
    print(f"    OK {d}/")

# 5. AI pipeline imports
print("\n[5] Checking AI pipeline imports...")
try:
    from ai_pipeline.nutrition.bmi_energy import get_energy_profile
    from ai_pipeline.nutrition.nutrition_engine import calculate_nutrition
    from ai_pipeline.portion.portion_estimator import estimate_mass_fallback
    print("    OK nutrition modules")
    print("    OK portion estimator")
except Exception as e:
    print(f"    ERROR: {e}")
    errors.append(str(e))

try:
    from backend.database.models import create_tables
    create_tables()
    print("    OK database models")
except Exception as e:
    print(f"    ERROR: {e}")
    errors.append(str(e))

# Summary
print("\n" + "=" * 55)
if errors:
    print(f"ERRORS ({len(errors)}) — fix before starting:")
    for e in errors:
        print(f"  - {e}")
elif warnings:
    print(f"READY (with {len(warnings)} warning(s) — models will download on first use)")
else:
    print("ALL CHECKS PASSED — ready to start!")
print("=" * 55)

print("\nTo start:")
print("  Backend : uvicorn backend.main:app --reload --port 8000")
print("  Frontend: cd frontend && npm run dev")
