"""
Unified Food Recognizer
========================
Combines CLIP zero-shot classifier (Indian + general foods) with
ViT-Food101 (101 Western food categories).

Routing logic:
  1. Run CLIP classifier — covers Indian foods + common foods
  2. Run ViT Food-101 — covers 101 Western food categories
  3. If CLIP top confidence > 0.08 (CLIP softmax probabilities are
     naturally low due to many classes) → use CLIP result
  4. If ViT top confidence > 0.40 AND food is in ViT strong classes
     AND CLIP confidence < 0.12 → use ViT result
  5. Otherwise → use CLIP (it has broader coverage)

Why CLIP takes priority:
  - CLIP correctly identifies idli, dosa, biryani etc.
  - ViT Food-101 has NO Indian foods in its training set
  - CLIP also handles common foods (pizza, burger, egg, banana)
  - ViT is only better for its specific 101 categories at high confidence
"""

from pathlib import Path
from .food_recognizer import get_recognizer as _get_vit, FOOD101_TO_NUTRITION
from .indian_food_classifier import (
    get_indian_classifier, CLIP_TO_NUTRITION, INDIAN_CLASSES
)

# ViT Food-101 classes where ViT is genuinely better than CLIP
# (these are well-represented in Food-101 training data)
VIT_STRONG_CLASSES = {
    "pizza", "hamburger", "hot_dog", "french_fries", "donuts",
    "waffles", "pancakes", "omelette", "sushi", "ramen",
    "pad_thai", "spring_rolls", "dumplings", "steak", "chicken_wings",
    "caesar_salad", "ice_cream", "cheesecake", "chocolate_cake",
    "apple_pie", "tiramisu", "grilled_salmon", "fish_and_chips",
    "bibimbap", "pho", "gyoza", "nachos", "tacos",
    "eggs_benedict", "french_toast", "bruschetta", "samosa",
}

# ViT classes that are commonly confused with Indian foods
# When ViT predicts these, always prefer CLIP
VIT_INDIAN_CONFUSION = {
    "waffles", "pancakes", "donuts", "bread_pudding", "risotto",
    "paella", "bibimbap", "hummus", "clam_chowder", "french_onion_soup",
    "pho", "gyoza", "spring_rolls", "falafel", "garlic_bread",
    "crepes", "miso_soup", "hot_and_sour_soup",
}


def predict_food(image_path: str, top_k: int = 5) -> dict:
    """
    Unified food prediction combining CLIP + ViT Food-101.

    Returns:
        {
            "top_prediction": {...},
            "all_predictions": [...],
            "model_used": "clip" | "vit" | "combined",
            "indian_detected": bool,
        }
    """
    # Run CLIP classifier (handles Indian + general foods)
    clip_clf = get_indian_classifier()
    clip_preds = clip_clf.predict(image_path, top_k=top_k)
    clip_top = clip_preds[0] if clip_preds else None
    clip_conf = clip_top["confidence"] if clip_top else 0.0
    clip_class = clip_top["class_name"] if clip_top else ""
    clip_is_indian = clip_top.get("is_indian", False) if clip_top else False

    # Run ViT Food-101
    vit = _get_vit()
    vit_preds = vit.predict(image_path, top_k=top_k)
    vit_top = vit_preds[0] if vit_preds else None
    vit_conf = vit_top["confidence"] if vit_top else 0.0
    vit_class = vit_top["class_name"] if vit_top else ""

    # --- Routing decision ---
    use_clip = True  # Default: trust CLIP

    # Only use ViT if:
    # 1. ViT is very confident (>50%) on a strong class
    # 2. AND ViT class is NOT in the Indian confusion list
    # 3. AND CLIP confidence is low (<12%)
    # 4. AND CLIP didn't detect an Indian food
    if (
        vit_conf > 0.50
        and vit_class in VIT_STRONG_CLASSES
        and vit_class not in VIT_INDIAN_CONFUSION
        and clip_conf < 0.12
        and not clip_is_indian
    ):
        use_clip = False

    # Always use CLIP if ViT predicted something in the confusion list
    if vit_class in VIT_INDIAN_CONFUSION:
        use_clip = True

    # Always use CLIP for Indian foods
    if clip_is_indian and clip_conf > 0.05:
        use_clip = True

    if use_clip and clip_preds:
        # Normalize CLIP predictions to standard format
        normalized = []
        for p in clip_preds:
            normalized.append({
                "class_name": p["class_name"],
                "display_name": p["display_name"],
                "confidence": p["confidence"],
                "nutrition_available": True,
                "nutrition": None,
                "source": "clip_classifier",
                "is_indian": p.get("is_indian", False),
            })
        return {
            "top_prediction": normalized[0],
            "all_predictions": normalized,
            "model_used": "clip",
            "indian_detected": clip_is_indian,
            "vit_prediction": vit_top,
        }
    else:
        return {
            "top_prediction": vit_top,
            "all_predictions": vit_preds,
            "model_used": "vit",
            "indian_detected": False,
            "clip_prediction": clip_top,
        }


def get_nutrition_key(class_name: str, model_used: str) -> str:
    """Get nutrition DB key for a predicted class."""
    if model_used == "clip":
        return CLIP_TO_NUTRITION.get(class_name, class_name)
    else:
        return FOOD101_TO_NUTRITION.get(class_name, class_name)
