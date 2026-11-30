import sys
sys.path.insert(0, 'D:/23481A0527/AI_Food_Nutrition_Project')

from ai_pipeline.nutrition.nutrition_engine import calculate_nutrition, calculate_meal_nutrition
from ai_pipeline.nutrition.bmi_energy import get_energy_profile
from ai_pipeline.nutrition.recommendation_engine import generate_recommendations
from ai_pipeline.portion.portion_estimator import estimate_mass_from_pixel_area, estimate_mass_fallback

print("=" * 50)
print("TESTING CORE MODULES")
print("=" * 50)

# Test 1: Nutrition engine
result = calculate_nutrition('rice', 150)
print("\n[1] Nutrition test - Rice 150g:")
print(f"    Calories : {result['calories_kcal']} kcal")
print(f"    Protein  : {result['protein_g']} g")
print(f"    Carbs    : {result['carbs_g']} g")
print(f"    Fat      : {result['fat_g']} g")
assert result['calories_kcal'] == 195.0, f"Expected 195.0, got {result['calories_kcal']}"
print("    PASS")

# Test 2: Indian food
result2 = calculate_nutrition('idli', 120)
print("\n[2] Nutrition test - Idli 120g:")
print(f"    Calories : {result2['calories_kcal']} kcal")
assert result2['nutrition_available'] == True
print("    PASS")

# Test 3: BMI calculation
profile = get_energy_profile(70, 170, 25, 'male', 'moderately_active')
print("\n[3] BMI/Energy test - 70kg, 170cm, 25yr, male, moderate:")
print(f"    BMI      : {profile['bmi']} - {profile['bmi_category']}")
print(f"    BMR      : {profile['bmr_kcal']} kcal")
print(f"    TDEE     : {profile['tdee_kcal']} kcal")
assert profile['bmi'] == 24.2, f"Expected 24.2, got {profile['bmi']}"
assert profile['bmi_category'] == 'Normal weight'
print("    PASS")

# Test 4: Portion estimator
portion = estimate_mass_from_pixel_area('rice', 50000, 307200)
print("\n[4] Portion estimation - rice, 50000px food / 307200px image:")
print(f"    Mass     : {portion['estimated_mass_g']} g")
print(f"    Method   : {portion['estimation_method']}")
print(f"    Confidence: {portion['confidence']}")
assert portion['estimated_mass_g'] > 0
print("    PASS")

# Test 5: Meal nutrition
meal = calculate_meal_nutrition([
    {'food_name': 'rice', 'mass_g': 150},
    {'food_name': 'dal', 'mass_g': 100},
])
print("\n[5] Meal nutrition - rice 150g + dal 100g:")
print(f"    Total calories: {meal['totals']['total_calories_kcal']} kcal")
print(f"    Total protein : {meal['totals']['total_protein_g']} g")
assert meal['totals']['total_calories_kcal'] > 0
print("    PASS")

# Test 6: Fallback portion
fallback = estimate_mass_fallback('biryani')
print("\n[6] Fallback portion - biryani:")
print(f"    Mass     : {fallback['estimated_mass_g']} g")
print(f"    Method   : {fallback['estimation_method']}")
print("    PASS")

print("\n" + "=" * 50)
print("ALL CORE MODULE TESTS PASSED")
print("=" * 50)
