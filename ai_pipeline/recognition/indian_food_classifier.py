"""
Indian Food Classifier — CLIP Zero-Shot
========================================
Uses openai/clip-vit-base-patch32 for zero-shot food classification.
CLIP understands visual concepts from text descriptions, so it can
correctly identify Indian foods like idli, dosa, biryani without
any fine-tuning or labeled Indian food dataset.

Why CLIP works better than color heuristics:
  - Color heuristics: idli (white) ≈ curd (white) ≈ upma (off-white)
    → ambiguous, wrong predictions
  - CLIP: "a photo of idli, white steamed rice cakes" vs
    "a photo of curd, white yogurt in a bowl"
    → CLIP understands shape, texture, context — not just color

Model: openai/clip-vit-base-patch32
  - ~600 MB, downloaded once and cached
  - CPU inference: ~1-2 seconds per image
  - Zero-shot: no training required
"""

import torch
import numpy as np
from PIL import Image
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent.parent
WEIGHTS_DIR = BASE_DIR / "models" / "weights"

# All supported food classes with descriptive text prompts
# More descriptive = better CLIP accuracy
INDIAN_FOOD_PROMPTS = {
    "idli": [
        "a photo of idli, white steamed rice cakes on a plate",
        "idli south indian breakfast, round white steamed dumplings",
        "steamed idli rice cakes served with sambar and chutney",
    ],
    "dosa": [
        "a photo of dosa, thin crispy brown crepe on a plate",
        "plain dosa south indian breakfast, large thin golden brown pancake",
        "crispy dosa rolled or flat on a plate",
    ],
    "masala_dosa": [
        "a photo of masala dosa, crispy crepe filled with potato curry",
        "masala dosa south indian food with yellow potato filling inside",
    ],
    "vada": [
        "a photo of vada, deep fried lentil donut shaped fritter",
        "medu vada south indian snack, round fried donut with hole",
        "urad dal vada crispy fried ring shaped fritter",
    ],
    "upma": [
        "a photo of upma, semolina porridge with vegetables",
        "rava upma south indian breakfast, thick grainy porridge with mustard seeds",
    ],
    "pongal": [
        "a photo of pongal, creamy rice and lentil porridge with ghee",
        "ven pongal south indian breakfast, soft yellow rice dish with pepper",
    ],
    "poori": [
        "a photo of poori, deep fried puffed wheat bread",
        "puri fried bread south indian, round puffed golden brown bread",
    ],
    "chapati": [
        "a photo of chapati, thin flat wheat bread on a plate",
        "chapati roti indian flatbread, round thin unleavened bread",
    ],
    "paratha": [
        "a photo of paratha, layered fried flatbread",
        "aloo paratha stuffed indian flatbread, thick layered bread with filling",
    ],
    "poha": [
        "a photo of poha, flattened rice with turmeric and vegetables",
        "poha indian breakfast, yellow flattened rice with onions and mustard seeds",
    ],
    "biryani": [
        "a photo of biryani, spiced rice dish with meat and saffron",
        "chicken biryani indian rice dish, yellow orange spiced rice with chicken pieces",
        "biryani rice with whole spices, fried onions and herbs on top",
    ],
    "fried_rice": [
        "a photo of fried rice with vegetables and egg",
        "chinese fried rice in a bowl or plate",
    ],
    "dal": [
        "a photo of dal, yellow lentil soup in a bowl",
        "dal tadka indian lentil curry, yellow orange thick lentil soup",
        "toor dal moong dal indian food in a bowl",
    ],
    "sambar": [
        "a photo of sambar, south indian lentil vegetable stew",
        "sambar dark brown lentil soup with vegetables and tamarind",
    ],
    "rasam": [
        "a photo of rasam, thin spicy south indian tomato soup",
        "rasam thin watery red soup with pepper and tamarind",
    ],
    "chicken_curry": [
        "a photo of chicken curry, pieces of chicken in spiced orange gravy",
        "indian chicken curry with thick red orange sauce and chicken pieces",
    ],
    "egg_curry": [
        "a photo of egg curry, boiled eggs in spiced gravy",
        "indian egg curry with whole boiled eggs in orange red sauce",
    ],
    "paneer_curry": [
        "a photo of paneer curry, white cheese cubes in orange gravy",
        "paneer butter masala, white paneer cubes in creamy orange tomato sauce",
    ],
    "vegetable_curry": [
        "a photo of vegetable curry, mixed vegetables in spiced gravy",
        "indian sabzi mixed vegetable curry with thick sauce",
    ],
    "curd": [
        "a photo of curd, plain white yogurt in a bowl",
        "dahi plain yogurt in a small bowl, smooth white dairy",
    ],
    "roti": [
        "a photo of roti, thin round wheat flatbread",
        "phulka roti indian bread, thin round slightly charred flatbread",
    ],
    "thali": [
        "a photo of indian thali, multiple dishes on a large plate",
        "south indian thali with rice dal sambar rasam and sides",
        "north indian thali with roti dal sabzi and rice",
    ],
    "samosa": [
        "a photo of samosa, triangular fried pastry filled with potato",
        "aloo samosa crispy fried triangular snack",
    ],
    "pakora": [
        "a photo of pakora, deep fried vegetable fritters",
        "onion pakora bhajiya crispy fried snack",
    ],
    # Non-Indian foods CLIP also handles well
    "pizza": ["a photo of pizza with cheese and toppings"],
    "burger": ["a photo of hamburger or cheeseburger"],
    "french_fries": ["a photo of french fries, fried potato sticks"],
    "sandwich": ["a photo of sandwich with bread and filling"],
    "egg": ["a photo of boiled egg or fried egg or omelette"],
    "banana": ["a photo of banana, yellow fruit"],
    "apple": ["a photo of apple, red or green fruit"],
    "orange": ["a photo of orange, citrus fruit"],
    "grapes": ["a photo of grapes, small round fruits in a bunch"],
    "rice": ["a photo of cooked white rice in a bowl or plate"],
    "chicken": ["a photo of fried chicken or grilled chicken pieces"],
    "salad": ["a photo of green salad with vegetables"],
    "noodles": ["a photo of noodles or pasta dish"],
    "cake": ["a photo of cake or pastry dessert"],
    "soup": ["a photo of soup in a bowl"],
}

# Map class name → nutrition DB key
CLIP_TO_NUTRITION = {
    "idli": "idli", "dosa": "dosa", "masala_dosa": "dosa",
    "vada": "vada", "upma": "upma", "pongal": "pongal",
    "poori": "poori", "chapati": "roti", "paratha": "paratha",
    "poha": "poha", "biryani": "biryani", "fried_rice": "rice",
    "dal": "dal", "sambar": "dal", "rasam": "rasam",
    "chicken_curry": "chicken", "egg_curry": "egg",
    "paneer_curry": "paneer", "vegetable_curry": "dal",
    "curd": "curd", "roti": "roti", "thali": "thali",
    "samosa": "samosa", "pakora": "pakora",
    "pizza": "pizza", "burger": "burger", "french_fries": "french_fries",
    "sandwich": "sandwich", "egg": "egg", "banana": "banana",
    "apple": "apple", "orange": "orange", "grapes": "grapes",
    "rice": "rice", "chicken": "chicken", "salad": "salad",
    "noodles": "noodles", "cake": "cake", "soup": "soup",
}

DISPLAY_NAMES = {
    "idli": "Idli", "dosa": "Dosa", "masala_dosa": "Masala Dosa",
    "vada": "Vada", "upma": "Upma", "pongal": "Pongal",
    "poori": "Poori", "chapati": "Chapati", "paratha": "Paratha",
    "poha": "Poha", "biryani": "Biryani", "fried_rice": "Fried Rice",
    "dal": "Dal", "sambar": "Sambar", "rasam": "Rasam",
    "chicken_curry": "Chicken Curry", "egg_curry": "Egg Curry",
    "paneer_curry": "Paneer Curry", "vegetable_curry": "Vegetable Curry",
    "curd": "Curd / Yogurt", "roti": "Roti", "thali": "Indian Thali",
    "samosa": "Samosa", "pakora": "Pakora",
    "pizza": "Pizza", "burger": "Burger", "french_fries": "French Fries",
    "sandwich": "Sandwich", "egg": "Egg", "banana": "Banana",
    "apple": "Apple", "orange": "Orange", "grapes": "Grapes",
    "rice": "White Rice", "chicken": "Fried Chicken", "salad": "Salad",
    "noodles": "Noodles", "cake": "Cake", "soup": "Soup",
}

INDIAN_CLASSES = {
    "idli", "dosa", "masala_dosa", "vada", "upma", "pongal",
    "poori", "chapati", "paratha", "poha", "biryani", "dal",
    "sambar", "rasam", "chicken_curry", "egg_curry", "paneer_curry",
    "vegetable_curry", "curd", "roti", "thali", "samosa", "pakora",
}


class IndianFoodClassifier:
    """
    CLIP-based zero-shot food classifier.
    Correctly identifies Indian foods without any training data.
    """

    def __init__(self):
        self.model = None
        self.processor = None
        self._text_features = {}
        self._load_model()

    def _load_model(self):
        try:
            from transformers import CLIPProcessor, CLIPModel
            cache_dir = WEIGHTS_DIR / "clip_food"
            if cache_dir.exists() and (cache_dir / "config.json").exists():
                print("Loading CLIP model from local cache...")
                self.model = CLIPModel.from_pretrained(str(cache_dir))
                self.processor = CLIPProcessor.from_pretrained(str(cache_dir))
            else:
                print("Downloading CLIP model (~600 MB, one-time)...")
                self.model = CLIPModel.from_pretrained("openai/clip-vit-base-patch32")
                self.processor = CLIPProcessor.from_pretrained("openai/clip-vit-base-patch32")
                cache_dir.mkdir(parents=True, exist_ok=True)
                self.model.save_pretrained(str(cache_dir))
                self.processor.save_pretrained(str(cache_dir))
                print(f"CLIP model saved to {cache_dir}")
            self.model.eval()
            self._precompute_text_features()
            print("IndianFoodClassifier: CLIP loaded successfully.")
        except Exception as e:
            print(f"IndianFoodClassifier: CLIP load failed ({e}). Falling back to heuristics.")
            self.model = None
            self.processor = None

    def _get_text_embeds(self, inputs):
        """Extract text embeddings compatible with transformers 4.x and 5.x."""
        out = self.model.get_text_features(**inputs)
        # transformers 4.x: returns a Tensor directly
        if isinstance(out, torch.Tensor):
            return out
        # transformers 5.x: returns BaseModelOutputWithPooling
        if hasattr(out, 'pooler_output') and out.pooler_output is not None:
            return out.pooler_output
        if hasattr(out, 'last_hidden_state'):
            return out.last_hidden_state[:, 0, :]  # CLS token
        # Fallback: use CLIP's text projection manually
        text_out = self.model.text_model(**inputs)
        hidden = text_out.pooler_output
        if hasattr(self.model, 'text_projection'):
            return self.model.text_projection(hidden)
        return hidden

    def _get_image_embeds(self, inputs):
        """Extract image embeddings compatible with transformers 4.x and 5.x."""
        out = self.model.get_image_features(**inputs)
        if isinstance(out, torch.Tensor):
            return out
        if hasattr(out, 'pooler_output') and out.pooler_output is not None:
            return out.pooler_output
        if hasattr(out, 'last_hidden_state'):
            return out.last_hidden_state[:, 0, :]
        vision_out = self.model.vision_model(**inputs)
        hidden = vision_out.pooler_output
        if hasattr(self.model, 'visual_projection'):
            return self.model.visual_projection(hidden)
        return hidden

    def _precompute_text_features(self):
        """Pre-compute text embeddings for all food prompts (done once at startup)."""
        if self.model is None:
            return
        self._text_features = {}
        all_classes = list(INDIAN_FOOD_PROMPTS.keys())
        for food_class in all_classes:
            prompts = INDIAN_FOOD_PROMPTS[food_class]
            inputs = self.processor(text=prompts, return_tensors="pt", padding=True)
            with torch.no_grad():
                feats = self._get_text_embeds(inputs)
                feats = feats / feats.norm(dim=-1, keepdim=True)
                # Average across prompts for this class
                self._text_features[food_class] = feats.mean(dim=0, keepdim=True)
                self._text_features[food_class] = (
                    self._text_features[food_class]
                    / self._text_features[food_class].norm(dim=-1, keepdim=True)
                )

    def predict(self, image_path: str, top_k: int = 5) -> list:
        """
        Classify food image using CLIP zero-shot matching.
        Returns list of {class_name, display_name, confidence, nutrition_key} dicts.
        """
        if self.model is None or not self._text_features:
            return self._heuristic_fallback(image_path, top_k)

        try:
            img = Image.open(image_path).convert("RGB")
            inputs = self.processor(images=img, return_tensors="pt")
            with torch.no_grad():
                img_feats = self._get_image_embeds(inputs)
                img_feats = img_feats / img_feats.norm(dim=-1, keepdim=True)

            # Compute cosine similarity with each food class
            scores = {}
            for food_class, text_feat in self._text_features.items():
                sim = (img_feats @ text_feat.T).item()
                scores[food_class] = sim

            # Convert similarities to probabilities via softmax
            score_vals = torch.tensor(list(scores.values()))
            # Scale by temperature (CLIP uses 100.0 logit scale)
            probs = torch.softmax(score_vals * 100.0, dim=0)

            sorted_items = sorted(
                zip(scores.keys(), probs.tolist()),
                key=lambda x: x[1], reverse=True
            )

            results = []
            for food_class, prob in sorted_items[:top_k]:
                results.append({
                    "class_name": food_class,
                    "display_name": DISPLAY_NAMES.get(food_class, food_class.replace("_", " ").title()),
                    "confidence": round(float(prob), 4),
                    "nutrition_key": CLIP_TO_NUTRITION.get(food_class, food_class),
                    "nutrition_available": True,
                    "source": "clip_classifier",
                    "is_indian": food_class in INDIAN_CLASSES,
                })
            return results

        except Exception as e:
            print(f"CLIP prediction error: {e}")
            return self._heuristic_fallback(image_path, top_k)

    def is_likely_indian_food(self, image_path: str) -> tuple:
        preds = self.predict(image_path, top_k=3)
        if not preds:
            return False, 0.0, None
        top = preds[0]
        is_indian = top.get("is_indian", False) and top["confidence"] > 0.05
        return is_indian, top["confidence"], top["class_name"]

    def _heuristic_fallback(self, image_path: str, top_k: int) -> list:
        """Minimal color-based fallback when CLIP is unavailable."""
        try:
            import cv2
            img = cv2.imread(image_path)
            if img is None:
                return []
            hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
            h, w = img.shape[:2]
            total = h * w
            white_ratio = float(np.sum((hsv[:,:,1] < 40) & (hsv[:,:,2] > 160))) / total
            brown_ratio = float(np.sum(
                (hsv[:,:,0] >= 10) & (hsv[:,:,0] <= 35) &
                (hsv[:,:,1] >= 60) & (hsv[:,:,2] >= 60)
            )) / total
            orange_ratio = float(np.sum(
                (hsv[:,:,0] <= 20) & (hsv[:,:,1] >= 100)
            )) / total
            yellow_ratio = float(np.sum(
                (hsv[:,:,0] >= 20) & (hsv[:,:,0] <= 35) &
                (hsv[:,:,1] >= 80) & (hsv[:,:,2] >= 100)
            )) / total

            if white_ratio > 0.4:
                top = "idli"
            elif brown_ratio > 0.35:
                top = "dosa"
            elif orange_ratio > 0.25:
                top = "chicken_curry"
            elif yellow_ratio > 0.2:
                top = "biryani"
            else:
                top = "rice"

            return [{
                "class_name": top,
                "display_name": DISPLAY_NAMES.get(top, top),
                "confidence": 0.30,
                "nutrition_key": CLIP_TO_NUTRITION.get(top, top),
                "nutrition_available": True,
                "source": "heuristic_fallback",
                "is_indian": top in INDIAN_CLASSES,
            }]
        except Exception:
            return []


# Expose INDIAN_TO_NUTRITION for backward compatibility with unified_recognizer
INDIAN_TO_NUTRITION = CLIP_TO_NUTRITION

_indian_classifier_instance = None


def get_indian_classifier():
    global _indian_classifier_instance
    if _indian_classifier_instance is None:
        _indian_classifier_instance = IndianFoodClassifier()
    return _indian_classifier_instance
