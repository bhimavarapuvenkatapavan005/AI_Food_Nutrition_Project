"""
Food Search Utility
===================
Provides searchable food database for manual entry autocomplete.
"""

import json
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent.parent
NUTRITION_DB_PATH = BASE_DIR / "datasets" / "nutrition_db" / "nutrition_data.json"

_db_cache = None


def _load_db():
    global _db_cache
    if _db_cache is None:
        with open(NUTRITION_DB_PATH, "r", encoding="utf-8") as f:
            data = json.load(f)
        _db_cache = data["foods"]
    return _db_cache


def search_foods(query: str, limit: int = 10) -> list:
    """Search food database by name or alias. Returns list of matching food entries."""
    foods = _load_db()
    q = query.lower().strip()
    if not q:
        return foods[:limit]

    results = []
    # Exact name match first
    for food in foods:
        if food["name"].lower() == q:
            results.append(food)

    # Starts-with match
    for food in foods:
        if food not in results and food["name"].lower().startswith(q):
            results.append(food)

    # Contains match in name
    for food in foods:
        if food not in results and q in food["name"].lower():
            results.append(food)

    # Alias match
    for food in foods:
        if food not in results:
            for alias in food.get("aliases", []):
                if q in alias.lower():
                    results.append(food)
                    break

    return results[:limit]


def get_food_by_name(name: str) -> dict:
    """Get exact food entry by name or alias."""
    foods = _load_db()
    name_clean = name.lower().strip()
    for food in foods:
        if food["name"].lower() == name_clean:
            return food
        for alias in food.get("aliases", []):
            if alias.lower() == name_clean:
                return food
    # Partial match fallback
    for food in foods:
        if name_clean in food["name"].lower() or food["name"].lower() in name_clean:
            return food
    return None


# Standard serving sizes for manual entry
STANDARD_SERVINGS = {
    "idli": [
        {"label": "1 idli (~40g)", "mass_g": 40},
        {"label": "2 idlis (~80g)", "mass_g": 80},
        {"label": "3 idlis (~120g)", "mass_g": 120},
        {"label": "4 idlis (~160g)", "mass_g": 160},
    ],
    "dosa": [
        {"label": "1 plain dosa (~100g)", "mass_g": 100},
        {"label": "1 masala dosa (~150g)", "mass_g": 150},
    ],
    "roti": [
        {"label": "1 roti (~60g)", "mass_g": 60},
        {"label": "2 rotis (~120g)", "mass_g": 120},
        {"label": "3 rotis (~180g)", "mass_g": 180},
    ],
    "rice": [
        {"label": "Small bowl (~100g)", "mass_g": 100},
        {"label": "Standard bowl (~150g)", "mass_g": 150},
        {"label": "Large bowl (~250g)", "mass_g": 250},
    ],
    "biryani": [
        {"label": "Half plate (~150g)", "mass_g": 150},
        {"label": "1 plate (~250g)", "mass_g": 250},
        {"label": "Large plate (~350g)", "mass_g": 350},
    ],
    "dal": [
        {"label": "Small bowl (~100g)", "mass_g": 100},
        {"label": "Standard bowl (~150g)", "mass_g": 150},
        {"label": "Large bowl (~200g)", "mass_g": 200},
    ],
    "samosa": [
        {"label": "1 samosa (~80g)", "mass_g": 80},
        {"label": "2 samosas (~160g)", "mass_g": 160},
    ],
    "paratha": [
        {"label": "1 paratha (~80g)", "mass_g": 80},
        {"label": "2 parathas (~160g)", "mass_g": 160},
    ],
    "egg": [
        {"label": "1 egg (~60g)", "mass_g": 60},
        {"label": "2 eggs (~120g)", "mass_g": 120},
        {"label": "3 eggs (~180g)", "mass_g": 180},
    ],
    "banana": [
        {"label": "1 small banana (~90g)", "mass_g": 90},
        {"label": "1 medium banana (~120g)", "mass_g": 120},
        {"label": "1 large banana (~150g)", "mass_g": 150},
    ],
    "apple": [
        {"label": "1 small apple (~120g)", "mass_g": 120},
        {"label": "1 medium apple (~150g)", "mass_g": 150},
        {"label": "1 large apple (~200g)", "mass_g": 200},
    ],
    "default": [
        {"label": "Small serving (~80g)", "mass_g": 80},
        {"label": "Standard serving (~150g)", "mass_g": 150},
        {"label": "Large serving (~250g)", "mass_g": 250},
        {"label": "Custom (enter grams)", "mass_g": None},
    ],
}


def get_serving_options(food_name: str) -> list:
    """Get standard serving size options for a food."""
    name = food_name.lower().replace(" ", "_")
    return STANDARD_SERVINGS.get(name, STANDARD_SERVINGS.get(food_name.lower(), STANDARD_SERVINGS["default"]))
