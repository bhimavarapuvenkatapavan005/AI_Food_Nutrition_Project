"""
AI Pipeline Orchestrator
=========================
Connects all AI modules into one unified food analysis pipeline.

Complete workflow:
  1. Validate image
  2. Run food recognition (classification)
  3. Run food detection (bounding boxes)
  4. Run food segmentation (pixel masks)
  5. Estimate portion and mass from masks
  6. Calculate nutrition from mass
  7. Return complete analysis result

This is the single entry point called by the FastAPI backend.
"""

import os
import time
import traceback
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent

import sys
sys.path.insert(0, str(BASE_DIR))

from ai_pipeline.recognition.food_recognizer import get_recognizer, FOOD101_TO_NUTRITION, CLASS_TO_NUTRITION_MAP
from ai_pipeline.recognition.unified_recognizer import predict_food, get_nutrition_key
from ai_pipeline.detection.food_detector import get_detector
from ai_pipeline.segmentation.food_segmenter import get_segmenter
from ai_pipeline.portion.portion_estimator import (
    estimate_mass_from_pixel_area,
    estimate_mass_fallback,
)
from ai_pipeline.nutrition.nutrition_engine import calculate_meal_nutrition
from ai_pipeline.nutrition.bmi_energy import get_energy_profile
from ai_pipeline.nutrition.recommendation_engine import generate_recommendations

SUPPORTED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".bmp"}
MAX_IMAGE_SIZE_MB = 10


def validate_image(image_path: str) -> tuple:
    """
    Validate image file before processing.
    Returns (is_valid: bool, error_message: str)
    """
    path = Path(image_path)
    if not path.exists():
        return False, f"Image file not found: {image_path}"
    if path.suffix.lower() not in SUPPORTED_EXTENSIONS:
        return False, f"Unsupported format '{path.suffix}'. Supported: {SUPPORTED_EXTENSIONS}"
    size_mb = path.stat().st_size / (1024 * 1024)
    if size_mb > MAX_IMAGE_SIZE_MB:
        return False, f"Image too large ({size_mb:.1f} MB). Maximum allowed: {MAX_IMAGE_SIZE_MB} MB"
    return True, None


def analyze_food_image(image_path: str) -> dict:
    """
    Full AI pipeline analysis of a food image.

    Args:
        image_path: absolute path to the uploaded image

    Returns:
        Complete analysis dict with recognition, detection,
        segmentation, portion, and nutrition results.
    """
    start_time = time.time()

    # --- Validate ---
    is_valid, error = validate_image(image_path)
    if not is_valid:
        return {"success": False, "error": error}

    try:
        # --- Step 1: Food Recognition (Unified: ViT + Indian classifier) ---
        unified = predict_food(image_path, top_k=5)
        recognition_results = unified["all_predictions"]
        top_prediction = unified["top_prediction"]
        model_used = unified["model_used"]

        # --- Step 2: Food Detection ---
        detector = get_detector()
        detections = detector.detect(image_path)

        # --- Step 3: Food Segmentation ---
        segmenter = get_segmenter()
        segmentation_result = segmenter.create_combined_mask(image_path)
        segments = segmentation_result.get("segments", [])

        # --- Step 3b: Depth Estimation (improves height estimate for portion) ---
        # Only run depth if GPU is available — too slow on CPU
        import torch
        depth_result = {"available": False}
        if torch.cuda.is_available():
            from ai_pipeline.depth.depth_estimator import get_depth_estimator as _get_depth
            _depth_est = _get_depth()
            depth_result = _depth_est.estimate(image_path)

        # --- Step 4: Determine food items to analyze ---
        # Priority: use detections if available, else use top recognition result
        food_items_to_analyze = []

        if segments:
            # Use segmented items — most accurate for portion estimation
            for seg in segments:
                food_items_to_analyze.append({
                    "food_name": seg["class_name"],
                    "display_name": seg["display_name"],
                    "confidence": seg["confidence"],
                    "food_pixel_area": seg["food_pixel_area"],
                    "image_pixel_area": seg["image_pixel_area"],
                    "source": "segmentation",
                    "mask": seg.get("mask"),
                })
        elif detections:
            # Use detections without masks
            for det in detections:
                food_items_to_analyze.append({
                    "food_name": det["class_name"],
                    "display_name": det["display_name"],
                    "confidence": det["confidence"],
                    "food_pixel_area": det["bbox_area_px"],
                    "image_pixel_area": _get_image_area(image_path),
                    "source": "detection",
                })
        elif top_prediction:
            # Fall back to classification only
            img_area = _get_image_area(image_path)
            food_items_to_analyze.append({
                "food_name": top_prediction["class_name"],
                "display_name": top_prediction["display_name"],
                "confidence": top_prediction["confidence"],
                "food_pixel_area": int(img_area * 0.6),  # assume 60% of image is food
                "image_pixel_area": img_area,
                "source": "classification",
            })

        # --- Step 5: Portion and Mass Estimation ---
        portion_results = []
        meal_food_items = []

        for item in food_items_to_analyze:
            raw_name = item["food_name"]
            nutrition_name = get_nutrition_key(raw_name, model_used)

            # Build a human-readable display name:
            # Show the original recognised food name (e.g. "Fried Rice") AND
            # the nutrition DB name it maps to (e.g. "Rice") so the user
            # understands what nutrition data is being used.
            original_display = item["display_name"]  # e.g. "Fried Rice"
            nutrition_display = nutrition_name.replace("_", " ").title()  # e.g. "Rice"
            if original_display.lower() != nutrition_display.lower():
                combined_display = f"{original_display} (as {nutrition_display})"
            else:
                combined_display = original_display

            food_mask = item.get("mask") if item.get("source") == "segmentation" else None
            depth_height = None
            if depth_result.get("available"):
                from ai_pipeline.depth.depth_estimator import get_depth_estimator as _get_depth
                depth_height = _get_depth().estimate_food_height_cm(
                    image_path=image_path,
                    food_mask=food_mask,
                    food_name=nutrition_name,
                )

            if item["food_pixel_area"] and item["image_pixel_area"]:
                portion = estimate_mass_from_pixel_area(
                    food_name=nutrition_name,
                    food_pixel_area=item["food_pixel_area"],
                    image_pixel_area=item["image_pixel_area"],
                    depth_height_cm=depth_height,
                )
            else:
                portion = estimate_mass_fallback(nutrition_name)

            portion_results.append({
                "food_name": nutrition_name,
                "display_name": combined_display,
                "original_class": raw_name,
                "detection_confidence": item["confidence"],
                "source": item["source"],
                **portion,
            })
            meal_food_items.append({
                "food_name": nutrition_name,
                "mass_g": portion["estimated_mass_g"],
            })

        # If no food detected at all, use top recognition with fallback
        if not meal_food_items and top_prediction:
            raw_name = top_prediction["class_name"]
            nutrition_name = get_nutrition_key(raw_name, model_used)
            original_display = top_prediction["display_name"]
            nutrition_display = nutrition_name.replace("_", " ").title()
            if original_display.lower() != nutrition_display.lower():
                combined_display = f"{original_display} (as {nutrition_display})"
            else:
                combined_display = original_display
            portion = estimate_mass_fallback(nutrition_name)
            portion_results.append({
                "food_name": nutrition_name,
                "display_name": combined_display,
                "original_class": raw_name,
                "detection_confidence": top_prediction["confidence"],
                "source": "classification_fallback",
                **portion,
            })
            meal_food_items.append({
                "food_name": nutrition_name,
                "mass_g": portion["estimated_mass_g"],
            })

        # --- Step 6: Nutrition Calculation ---
        meal_nutrition = calculate_meal_nutrition(meal_food_items)

        elapsed = round(time.time() - start_time, 2)

        return {
            "success": True,
            "processing_time_seconds": elapsed,
            "recognition": {
                "top_prediction": top_prediction,
                "all_predictions": recognition_results,
                "model_used": model_used,
                "indian_detected": unified.get("indian_detected", False),
            },
            "detection": {
                "count": len(detections),
                "items": detections,
            },
            "segmentation": {
                "count": len(segments),
                "food_area_ratio": segmentation_result.get("food_area_ratio"),
                "items": [
                    {k: v for k, v in s.items() if k != "mask"}
                    for s in segments
                ],
            },
            "portion_estimation": portion_results,
            "nutrition": meal_nutrition,
            "image_path": str(image_path),
        }

    except Exception as e:
        return {
            "success": False,
            "error": str(e),
            "traceback": traceback.format_exc(),
        }


def _get_image_area(image_path: str) -> int:
    """Get total pixel area of image."""
    try:
        import cv2
        img = cv2.imread(image_path)
        if img is not None:
            h, w = img.shape[:2]
            return h * w
    except Exception:
        pass
    return 640 * 480  # fallback


def analyze_with_profile(
    image_path: str,
    weight_kg: float,
    height_cm: float,
    age: int,
    gender: str,
    activity_level: str,
    daily_calories_so_far: float = 0.0,
    daily_protein_so_far: float = 0.0,
    daily_fiber_so_far: float = 0.0,
) -> dict:
    """
    Full analysis including BMI, energy profile, and recommendations.
    This is the complete end-to-end pipeline called from the API.
    """
    # Food analysis
    food_result = analyze_food_image(image_path)
    if not food_result["success"]:
        return food_result

    # Energy profile
    energy_profile = get_energy_profile(weight_kg, height_cm, age, gender, activity_level)

    # Recommendations
    recommendations = generate_recommendations(
        bmi=energy_profile["bmi"],
        bmi_category=energy_profile["bmi_category"],
        tdee_kcal=energy_profile["tdee_kcal"],
        meal_nutrition=food_result["nutrition"],
        weight_kg=weight_kg,
        daily_calories_so_far=daily_calories_so_far,
        daily_protein_so_far=daily_protein_so_far,
        daily_fiber_so_far=daily_fiber_so_far,
    )

    return {
        **food_result,
        "energy_profile": energy_profile,
        "recommendations": recommendations,
    }
