"""
BMI and Daily Energy Requirement Module
========================================
BMI Formula (WHO standard):
  BMI = weight_kg / (height_m)²

BMI Categories (WHO):
  < 18.5  → Underweight
  18.5–24.9 → Normal weight
  25.0–29.9 → Overweight
  ≥ 30.0  → Obese

Daily Energy Requirement uses Mifflin-St Jeor formula (1990):
  Most accurate formula for general population per research.

  For males:
    BMR = (10 × weight_kg) + (6.25 × height_cm) - (5 × age) + 5

  For females:
    BMR = (10 × weight_kg) + (6.25 × height_cm) - (5 × age) - 161

  TDEE = BMR × Activity Factor

Activity Factors:
  Sedentary (desk job, no exercise): 1.2
  Lightly active (light exercise 1-3 days/week): 1.375
  Moderately active (moderate exercise 3-5 days/week): 1.55
  Very active (hard exercise 6-7 days/week): 1.725
  Extra active (very hard exercise, physical job): 1.9

IMPORTANT: BMI is a screening tool, not a medical diagnosis.
It does not account for muscle mass, bone density, age, or ethnicity.
Always consult a healthcare professional for medical advice.
"""


BMI_CATEGORIES = [
    (0, 18.5, "Underweight", "Your BMI suggests you may be underweight. Consider consulting a nutritionist."),
    (18.5, 25.0, "Normal weight", "Your BMI is in the healthy range."),
    (25.0, 30.0, "Overweight", "Your BMI suggests you may be overweight. A balanced diet and regular activity can help."),
    (30.0, float("inf"), "Obese", "Your BMI suggests obesity. Please consult a healthcare professional."),
]

ACTIVITY_FACTORS = {
    "sedentary": 1.2,
    "lightly_active": 1.375,
    "moderately_active": 1.55,
    "very_active": 1.725,
    "extra_active": 1.9,
}

ACTIVITY_DESCRIPTIONS = {
    "sedentary": "Little or no exercise, desk job",
    "lightly_active": "Light exercise 1-3 days per week",
    "moderately_active": "Moderate exercise 3-5 days per week",
    "very_active": "Hard exercise 6-7 days per week",
    "extra_active": "Very hard exercise or physical job",
}


def calculate_bmi(weight_kg: float, height_cm: float) -> dict:
    """
    Calculate BMI and return category with interpretation.

    Args:
        weight_kg: body weight in kilograms
        height_cm: height in centimetres

    Returns:
        dict with bmi value, category, interpretation
    """
    if weight_kg <= 0 or height_cm <= 0:
        raise ValueError("Weight and height must be positive values.")
    if weight_kg > 500:
        raise ValueError("Weight value seems unrealistic. Please check the input.")
    if height_cm < 50 or height_cm > 300:
        raise ValueError("Height value seems unrealistic. Please check the input.")

    height_m = height_cm / 100.0
    bmi = weight_kg / (height_m ** 2)
    bmi = round(bmi, 1)

    category = "Unknown"
    interpretation = ""
    for low, high, cat, interp in BMI_CATEGORIES:
        if low <= bmi < high:
            category = cat
            interpretation = interp
            break

    return {
        "bmi": bmi,
        "category": category,
        "interpretation": interpretation,
        "weight_kg": weight_kg,
        "height_cm": height_cm,
        "disclaimer": (
            "BMI is a general screening tool and does not constitute a medical diagnosis. "
            "It does not account for muscle mass, bone density, age, or ethnicity. "
            "Consult a qualified healthcare professional for personalised advice."
        ),
    }


def calculate_bmr(weight_kg: float, height_cm: float, age: int, gender: str) -> float:
    """
    Calculate Basal Metabolic Rate using Mifflin-St Jeor formula.
    BMR = calories your body needs at complete rest to maintain basic functions.

    Args:
        weight_kg: body weight in kg
        height_cm: height in cm
        age: age in years
        gender: 'male' or 'female'

    Returns:
        BMR in kcal/day
    """
    if gender.lower() == "male":
        bmr = (10 * weight_kg) + (6.25 * height_cm) - (5 * age) + 5
    elif gender.lower() == "female":
        bmr = (10 * weight_kg) + (6.25 * height_cm) - (5 * age) - 161
    else:
        raise ValueError("Gender must be 'male' or 'female'.")

    return round(bmr, 1)


def calculate_tdee(bmr: float, activity_level: str) -> float:
    """
    Calculate Total Daily Energy Expenditure.
    TDEE = BMR × Activity Factor

    Args:
        bmr: basal metabolic rate in kcal/day
        activity_level: one of sedentary, lightly_active, moderately_active,
                        very_active, extra_active

    Returns:
        TDEE in kcal/day
    """
    factor = ACTIVITY_FACTORS.get(activity_level.lower())
    if factor is None:
        raise ValueError(
            f"Invalid activity level '{activity_level}'. "
            f"Choose from: {list(ACTIVITY_FACTORS.keys())}"
        )
    return round(bmr * factor, 1)


def get_energy_profile(
    weight_kg: float,
    height_cm: float,
    age: int,
    gender: str,
    activity_level: str,
) -> dict:
    """
    Complete energy profile: BMI + BMR + TDEE.

    Returns full profile dict used by the recommendation engine.
    """
    bmi_result = calculate_bmi(weight_kg, height_cm)
    bmr = calculate_bmr(weight_kg, height_cm, age, gender)
    tdee = calculate_tdee(bmr, activity_level)

    return {
        "bmi": bmi_result["bmi"],
        "bmi_category": bmi_result["category"],
        "bmi_interpretation": bmi_result["interpretation"],
        "bmr_kcal": bmr,
        "tdee_kcal": tdee,
        "activity_level": activity_level,
        "activity_description": ACTIVITY_DESCRIPTIONS.get(activity_level, ""),
        "weight_kg": weight_kg,
        "height_cm": height_cm,
        "age": age,
        "gender": gender,
        "disclaimer": bmi_result["disclaimer"],
    }
