"""
Dietary Recommendation Engine
==============================
Generates transparent, rule-based dietary recommendations.

Inputs:
  - BMI and category
  - TDEE (daily energy requirement)
  - Meal nutrition (calories, protein, carbs, fat, fiber)
  - Meal history (optional)

Rules are based on general nutrition guidelines from:
  - WHO dietary guidelines
  - ICMR-NIN Dietary Guidelines for Indians (2024)
  - General wellness principles

IMPORTANT DISCLAIMER:
  These are general wellness suggestions only.
  They are NOT medical advice, diagnosis, or treatment.
  Always consult a qualified healthcare professional or
  registered dietitian for personalised dietary guidance.
"""

from typing import Optional


DISCLAIMER = (
    "These suggestions are for general wellness awareness only and do not "
    "constitute medical advice, diagnosis, or treatment. Please consult a "
    "qualified healthcare professional or registered dietitian for personalised guidance."
)

# Recommended daily intake reference ranges (general adult)
# Source: ICMR-NIN 2024, WHO
DAILY_REFERENCE = {
    "protein_g_per_kg": 0.8,       # minimum g protein per kg body weight
    "fiber_g_min": 25,              # minimum daily fiber in grams
    "fat_max_pct_calories": 35,     # fat should not exceed 35% of calories
    "carbs_min_pct_calories": 45,   # carbs should be at least 45% of calories
    "carbs_max_pct_calories": 65,
}


def generate_recommendations(
    bmi: float,
    bmi_category: str,
    tdee_kcal: float,
    meal_nutrition: dict,
    weight_kg: float,
    daily_calories_so_far: float = 0.0,
    daily_protein_so_far: float = 0.0,
    daily_fiber_so_far: float = 0.0,
) -> dict:
    """
    Generate dietary recommendations based on user profile and meal.

    Args:
        bmi: calculated BMI value
        bmi_category: Underweight / Normal weight / Overweight / Obese
        tdee_kcal: total daily energy expenditure
        meal_nutrition: dict from nutrition engine with totals
        weight_kg: user body weight
        daily_calories_so_far: calories consumed today before this meal
        daily_protein_so_far: protein consumed today before this meal
        daily_fiber_so_far: fiber consumed today before this meal

    Returns:
        dict with recommendations list and summary
    """
    recommendations = []
    meal_totals = meal_nutrition.get("totals", {})
    macros = meal_nutrition.get("macros_percent", {})

    meal_calories = meal_totals.get("total_calories_kcal", 0) or 0
    meal_protein = meal_totals.get("total_protein_g", 0) or 0
    meal_carbs = meal_totals.get("total_carbs_g", 0) or 0
    meal_fat = meal_totals.get("total_fat_g", 0) or 0
    meal_fiber = meal_totals.get("total_fiber_g", 0) or 0

    updated_daily_calories = daily_calories_so_far + meal_calories
    updated_daily_protein = daily_protein_so_far + meal_protein
    updated_daily_fiber = daily_fiber_so_far + meal_fiber

    recommended_protein_g = round(weight_kg * DAILY_REFERENCE["protein_g_per_kg"], 1)
    remaining_calories = max(0, tdee_kcal - updated_daily_calories)

    # --- BMI-based recommendations ---
    if bmi_category == "Underweight":
        recommendations.append({
            "type": "bmi",
            "priority": "high",
            "message": (
                f"Your BMI is {bmi}, which is below the healthy range. "
                "Consider including calorie-dense, nutritious foods such as nuts, "
                "legumes, dairy, and whole grains in your meals."
            ),
        })
    elif bmi_category == "Overweight":
        recommendations.append({
            "type": "bmi",
            "priority": "medium",
            "message": (
                f"Your BMI is {bmi}. Choosing high-fiber, lower-calorie foods "
                "such as vegetables, legumes, and whole grains can support a "
                "healthy weight over time."
            ),
        })
    elif bmi_category == "Obese":
        recommendations.append({
            "type": "bmi",
            "priority": "high",
            "message": (
                f"Your BMI is {bmi}. Please consider consulting a healthcare "
                "professional or registered dietitian for personalised guidance."
            ),
        })

    # --- Calorie awareness ---
    if meal_calories > 0:
        meal_pct_of_tdee = round(meal_calories / tdee_kcal * 100, 1)
        recommendations.append({
            "type": "calories",
            "priority": "info",
            "message": (
                f"This meal provides {meal_calories} kcal, which is "
                f"{meal_pct_of_tdee}% of your estimated daily requirement of "
                f"{tdee_kcal} kcal. "
                f"You have approximately {round(remaining_calories)} kcal remaining for today."
            ),
        })

    # --- Protein awareness ---
    if updated_daily_protein < recommended_protein_g * 0.5:
        recommendations.append({
            "type": "protein",
            "priority": "medium",
            "message": (
                f"Your protein intake today ({round(updated_daily_protein, 1)} g) "
                f"appears low. A general guideline suggests around {recommended_protein_g} g "
                "per day for your weight. Consider including protein-rich foods such as "
                "dal, eggs, paneer, chicken, fish, or legumes."
            ),
        })
    elif updated_daily_protein >= recommended_protein_g:
        recommendations.append({
            "type": "protein",
            "priority": "info",
            "message": (
                f"Your protein intake today ({round(updated_daily_protein, 1)} g) "
                "is meeting the general daily guideline. Well done."
            ),
        })

    # --- Fat awareness ---
    fat_pct = macros.get("fat_pct", 0)
    if fat_pct > DAILY_REFERENCE["fat_max_pct_calories"]:
        recommendations.append({
            "type": "fat",
            "priority": "medium",
            "message": (
                f"This meal has a high fat content ({fat_pct}% of meal calories from fat). "
                "Consider balancing with lower-fat options in your next meal."
            ),
        })

    # --- Fiber awareness ---
    if updated_daily_fiber < DAILY_REFERENCE["fiber_g_min"] * 0.4:
        recommendations.append({
            "type": "fiber",
            "priority": "medium",
            "message": (
                f"Your fiber intake today ({round(updated_daily_fiber, 1)} g) is low. "
                "Aim for at least 25 g of fiber daily. Include vegetables, fruits, "
                "whole grains, and legumes such as dal, rajma, or chole."
            ),
        })

    # --- Carbohydrate balance ---
    carbs_pct = macros.get("carbs_pct", 0)
    if carbs_pct > DAILY_REFERENCE["carbs_max_pct_calories"]:
        recommendations.append({
            "type": "carbohydrates",
            "priority": "low",
            "message": (
                f"This meal is high in carbohydrates ({carbs_pct}% of meal calories). "
                "Balancing with protein and vegetables can help maintain steady energy levels."
            ),
        })

    # --- General positive message ---
    if bmi_category == "Normal weight" and meal_calories <= tdee_kcal * 0.4:
        recommendations.append({
            "type": "general",
            "priority": "info",
            "message": (
                "Your BMI is in the healthy range and this meal fits well within "
                "your daily energy budget. Keep maintaining a balanced and varied diet."
            ),
        })

    # --- Hydration reminder ---
    recommendations.append({
        "type": "hydration",
        "priority": "info",
        "message": "Remember to drink adequate water throughout the day (approximately 2–3 litres for most adults).",
    })

    return {
        "recommendations": recommendations,
        "summary": {
            "meal_calories": meal_calories,
            "tdee_kcal": tdee_kcal,
            "remaining_calories_today": round(remaining_calories, 1),
            "daily_calories_so_far": round(updated_daily_calories, 1),
            "daily_protein_so_far": round(updated_daily_protein, 1),
            "recommended_daily_protein_g": recommended_protein_g,
        },
        "disclaimer": DISCLAIMER,
    }
