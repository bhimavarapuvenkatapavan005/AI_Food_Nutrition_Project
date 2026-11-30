"""
Nutrition Engine
================
Calculates nutritional values from estimated food mass.

Formula:
  nutrient_amount = (estimated_mass_g / 100) × nutrient_per_100g

Example:
  Food: Rice, estimated mass = 150g
  Calories per 100g = 130 kcal
  Calories = (150 / 100) × 130 = 195 kcal
"""

import json
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent.parent
NUTRITION_DB_PATH = BASE_DIR / "datasets" / "nutrition_db" / "nutrition_data.json"


def load_nutrition_db() -> dict:
    with open(NUTRITION_DB_PATH, "r", encoding="utf-8") as f:
        data = json.load(f)
    db = {}
    for item in data["foods"]:
        db[item["name"].lower()] = item
        for alias in item.get("aliases", []):
            db[alias.lower()] = item
    return db


_nutrition_db = None


def get_nutrition_db() -> dict:
    global _nutrition_db
    if _nutrition_db is None:
        _nutrition_db = load_nutrition_db()
    return _nutrition_db


def calculate_nutrition(food_name: str, mass_g: float) -> dict:
    """
    Calculate nutrition for a single food item given its mass.
    Falls back to 'rice' (a neutral default) if food not found in DB.
    """
    db = get_nutrition_db()
    name_clean = food_name.lower().strip().replace("_", " ")
    name_underscore = food_name.lower().replace(" ", "_")

    record = db.get(name_clean) or db.get(name_underscore)

    # Fallback chain: try partial match, then use rice as neutral default
    if record is None:
        for key in db:
            if name_clean in key or key in name_clean:
                record = db[key]
                break
    if record is None:
        record = db.get("rice")  # safe neutral fallback

    if record is None:
        return {
            "food_name": food_name,
            "mass_g": round(mass_g, 1),
            "calories_kcal": 0,
            "protein_g": 0,
            "carbs_g": 0,
            "fat_g": 0,
            "fiber_g": 0,
            "nutrition_available": False,
            "error": f"No nutrition data found for '{food_name}'.",
        }

    factor = mass_g / 100.0

    return {
        "food_name": record["name"],
        "display_name": food_name.replace("_", " ").title(),
        "mass_g": round(mass_g, 1),
        "calories_kcal": round(record["calories_per_100g"] * factor, 1),
        "protein_g": round(record["protein_per_100g"] * factor, 1),
        "carbs_g": round(record["carbs_per_100g"] * factor, 1),
        "fat_g": round(record["fat_per_100g"] * factor, 1),
        "fiber_g": round(record.get("fiber_per_100g", 0) * factor, 1),
        "per_100g": {
            "calories": record["calories_per_100g"],
            "protein": record["protein_per_100g"],
            "carbs": record["carbs_per_100g"],
            "fat": record["fat_per_100g"],
            "fiber": record.get("fiber_per_100g", 0),
        },
        "source": record.get("source", "Unknown"),
        "nutrition_available": True,
        "error": None,
    }


def calculate_meal_nutrition(food_items: list) -> dict:
    """
    Calculate total nutrition for a meal with multiple food items.

    Args:
        food_items: list of dicts, each with 'food_name' and 'mass_g'

    Returns:
        dict with per-item nutrition and meal totals
    """
    items_nutrition = []
    total_calories = 0.0
    total_protein = 0.0
    total_carbs = 0.0
    total_fat = 0.0
    total_fiber = 0.0
    total_mass = 0.0

    for item in food_items:
        nutrition = calculate_nutrition(item["food_name"], item["mass_g"])
        items_nutrition.append(nutrition)

        if nutrition["nutrition_available"]:
            total_calories += nutrition["calories_kcal"] or 0
            total_protein += nutrition["protein_g"] or 0
            total_carbs += nutrition["carbs_g"] or 0
            total_fat += nutrition["fat_g"] or 0
            total_fiber += nutrition["fiber_g"] or 0
        total_mass += item["mass_g"]

    return {
        "items": items_nutrition,
        "totals": {
            "total_mass_g": round(total_mass, 1),
            "total_calories_kcal": round(total_calories, 1),
            "total_protein_g": round(total_protein, 1),
            "total_carbs_g": round(total_carbs, 1),
            "total_fat_g": round(total_fat, 1),
            "total_fiber_g": round(total_fiber, 1),
        },
        "macros_percent": _calculate_macro_percent(total_calories, total_protein, total_carbs, total_fat),
    }


def _calculate_macro_percent(calories, protein_g, carbs_g, fat_g) -> dict:
    """Calculate what percentage of calories come from each macronutrient."""
    if calories <= 0:
        return {"protein_pct": 0, "carbs_pct": 0, "fat_pct": 0}
    protein_cal = protein_g * 4
    carbs_cal = carbs_g * 4
    fat_cal = fat_g * 9
    return {
        "protein_pct": round(protein_cal / calories * 100, 1),
        "carbs_pct": round(carbs_cal / calories * 100, 1),
        "fat_pct": round(fat_cal / calories * 100, 1),
    }
