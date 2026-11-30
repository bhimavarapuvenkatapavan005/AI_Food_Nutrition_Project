"""
End-to-end pipeline test using a real food image.
Downloads a pizza image from a public URL and runs full analysis.
"""

import sys
sys.path.insert(0, 'D:/23481A0527/AI_Food_Nutrition_Project')

import urllib.request
from pathlib import Path

TEST_IMG_PATH = Path('D:/23481A0527/AI_Food_Nutrition_Project/uploads/test_pizza.jpg')
TEST_IMG_PATH.parent.mkdir(parents=True, exist_ok=True)

# Download a public domain pizza image
IMAGE_URL = "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a3/Eq_it-na_pizza-margherita_sep2005_sml.jpg/320px-Eq_it-na_pizza-margherita_sep2005_sml.jpg"

print("=" * 55)
print("END-TO-END PIPELINE TEST")
print("=" * 55)

if not TEST_IMG_PATH.exists():
    print(f"\nDownloading test image...")
    try:
        req = urllib.request.Request(IMAGE_URL, headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(req, timeout=15) as response:
            with open(str(TEST_IMG_PATH), 'wb') as f:
                f.write(response.read())
        print(f"Saved to: {TEST_IMG_PATH}")
    except Exception as e:
        print(f"Download failed: {e}")
        print("Creating realistic food image instead...")
        from PIL import Image, ImageDraw
        img = Image.new('RGB', (640, 480), color=(240, 220, 180))
        draw = ImageDraw.Draw(img)
        # Draw a pizza-like circle
        draw.ellipse([120, 60, 520, 420], fill=(210, 140, 60), outline=(180, 100, 40), width=8)
        draw.ellipse([160, 100, 480, 380], fill=(220, 80, 60))
        for pos in [(200,150),(300,130),(380,200),(250,280),(350,300),(180,260)]:
            draw.ellipse([pos[0]-15, pos[1]-15, pos[0]+15, pos[1]+15], fill=(180,60,40))
        img.save(str(TEST_IMG_PATH))
        print("Synthetic pizza image created.")
else:
    print(f"\nTest image already exists: {TEST_IMG_PATH}")

print("\n--- Running analyze_food_image ---")
from ai_pipeline.pipeline import analyze_food_image, analyze_with_profile

result = analyze_food_image(str(TEST_IMG_PATH))

if result['success']:
    print(f"\nProcessing time : {result['processing_time_seconds']}s")

    rec = result['recognition']['top_prediction']
    if rec:
        print(f"\nRecognition     : {rec['display_name']} ({rec['confidence']*100:.1f}% confidence)")

    det = result['detection']
    print(f"Detections      : {det['count']} food item(s)")
    for d in det['items']:
        print(f"  - {d['display_name']} ({d['confidence']*100:.1f}%)")

    seg = result['segmentation']
    print(f"Segments        : {seg['count']} food region(s)")
    print(f"Food area ratio : {seg['food_area_ratio']}")

    print(f"\nPortion estimates:")
    for p in result['portion_estimation']:
        print(f"  {p['display_name']}: {p['estimated_mass_g']}g "
              f"(method={p['estimation_method']}, confidence={p['confidence']})")

    totals = result['nutrition']['totals']
    print(f"\nNutrition totals:")
    print(f"  Calories : {totals['total_calories_kcal']} kcal")
    print(f"  Protein  : {totals['total_protein_g']} g")
    print(f"  Carbs    : {totals['total_carbs_g']} g")
    print(f"  Fat      : {totals['total_fat_g']} g")
    print(f"  Mass     : {totals['total_mass_g']} g")

    print("\n--- Running analyze_with_profile (full pipeline) ---")
    full = analyze_with_profile(
        image_path=str(TEST_IMG_PATH),
        weight_kg=65, height_cm=165, age=22,
        gender='female', activity_level='lightly_active',
    )
    ep = full['energy_profile']
    print(f"\nBMI             : {ep['bmi']} ({ep['bmi_category']})")
    print(f"BMR             : {ep['bmr_kcal']} kcal")
    print(f"TDEE            : {ep['tdee_kcal']} kcal")

    recs = full['recommendations']['recommendations']
    print(f"\nRecommendations : {len(recs)} generated")
    for r in recs[:3]:
        print(f"  [{r['priority'].upper()}] {r['message'][:80]}...")

    print("\n" + "=" * 55)
    print("FULL PIPELINE TEST PASSED")
    print("=" * 55)
else:
    print(f"\nPipeline ERROR: {result['error']}")
    if 'traceback' in result:
        print(result['traceback'])
