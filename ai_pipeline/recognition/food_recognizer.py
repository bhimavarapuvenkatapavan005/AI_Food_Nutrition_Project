"""
Food Recognition Module
========================
Uses ViTForImageClassification (Vision Transformer) from HuggingFace.
Model: nateraw/food — ViT-Base fine-tuned on Food-101
  - 101 food categories
  - ~83% top-1 accuracy on Food-101 test set
  - Model size: ~330 MB
  - CPU inference: ~2-4 seconds per image

Vision Transformer (ViT) explanation:
  Instead of using convolutions like older CNNs, ViT splits the image
  into 16x16 pixel patches and processes them like words in a sentence
  using the Transformer attention mechanism. This gives better accuracy
  on food images compared to older architectures.
"""

import json
from pathlib import Path
from PIL import Image
import torch

BASE_DIR = Path(__file__).resolve().parent.parent.parent
WEIGHTS_DIR = BASE_DIR / "models" / "weights"
NUTRITION_DB_PATH = BASE_DIR / "datasets" / "nutrition_db" / "nutrition_data.json"

# Food-101 class index order from nateraw/food config id2label
# Sorted by integer key 0..100
FOOD101_CLASSES = [
    "apple_pie", "baby_back_ribs", "baklava", "beef_carpaccio", "beef_tartare",
    "beet_salad", "beignets", "bibimbap", "bread_pudding", "breakfast_burrito",
    "bruschetta", "caesar_salad", "cannoli", "caprese_salad", "carrot_cake",
    "ceviche", "cheese_plate", "cheesecake", "chicken_curry", "chicken_quesadilla",
    "chicken_wings", "chocolate_cake", "chocolate_mousse", "churros", "clam_chowder",
    "club_sandwich", "crab_cakes", "creme_brulee", "croque_madame", "cup_cakes",
    "deviled_eggs", "donuts", "dumplings", "edamame", "eggs_benedict",
    "escargots", "falafel", "filet_mignon", "fish_and_chips", "foie_gras",
    "french_fries", "french_onion_soup", "french_toast", "fried_calamari",
    "fried_rice", "frozen_yogurt", "garlic_bread", "gnocchi", "greek_salad",
    "grilled_cheese_sandwich", "grilled_salmon", "guacamole", "gyoza",
    "hamburger", "hot_and_sour_soup", "hot_dog", "huevos_rancheros", "hummus",
    "ice_cream", "lasagna", "lobster_bisque", "lobster_roll_sandwich",
    "macaroni_and_cheese", "macarons", "miso_soup", "mussels", "nachos",
    "omelette", "onion_rings", "oysters", "pad_thai", "paella", "pancakes",
    "panna_cotta", "peking_duck", "pho", "pizza", "pork_chop", "poutine",
    "prime_rib", "pulled_pork_sandwich", "ramen", "ravioli", "red_velvet_cake",
    "risotto", "samosa", "sashimi", "scallops", "seaweed_salad",
    "shrimp_and_grits", "spaghetti_bolognese", "spaghetti_carbonara",
    "spring_rolls", "steak", "strawberry_shortcake", "sushi", "tacos",
    "takoyaki", "tiramisu", "tuna_tartare", "waffles",
]

# Map Food-101 class → our nutrition DB food name
FOOD101_TO_NUTRITION = {
    "apple_pie": "cake", "baby_back_ribs": "steak", "baklava": "cake",
    "beef_carpaccio": "steak", "beef_tartare": "steak", "beet_salad": "salad",
    "beignets": "cake", "bibimbap": "rice", "bread_pudding": "cake",
    "breakfast_burrito": "sandwich", "bruschetta": "bread",
    "caesar_salad": "salad", "cannoli": "cake", "caprese_salad": "salad",
    "carrot_cake": "cake", "ceviche": "fish", "cheese_plate": "paneer",
    "cheesecake": "cake", "chicken_curry": "chicken",
    "chicken_quesadilla": "chicken", "chicken_wings": "chicken",
    "chocolate_cake": "cake", "chocolate_mousse": "chocolate",
    "churros": "cake", "clam_chowder": "soup", "club_sandwich": "sandwich",
    "crab_cakes": "shrimp", "creme_brulee": "cake", "croque_madame": "sandwich",
    "cup_cakes": "cake", "deviled_eggs": "egg", "donuts": "cake",
    "dumplings": "noodles", "edamame": "salad", "eggs_benedict": "egg",
    "escargots": "shrimp", "falafel": "samosa", "filet_mignon": "steak",
    "fish_and_chips": "fish", "foie_gras": "chicken", "french_fries": "french_fries",
    "french_onion_soup": "soup", "french_toast": "bread",
    "fried_calamari": "shrimp", "fried_rice": "rice", "frozen_yogurt": "ice_cream",
    "garlic_bread": "bread", "gnocchi": "noodles", "greek_salad": "salad",
    "grilled_cheese_sandwich": "sandwich", "grilled_salmon": "fish",
    "guacamole": "salad", "gyoza": "noodles", "hamburger": "burger",
    "hot_and_sour_soup": "soup", "hot_dog": "sausage",
    "huevos_rancheros": "egg", "hummus": "dal", "ice_cream": "ice_cream",
    "lasagna": "noodles", "lobster_bisque": "soup",
    "lobster_roll_sandwich": "sandwich", "macaroni_and_cheese": "noodles",
    "macarons": "cake", "miso_soup": "soup", "mussels": "shrimp",
    "nachos": "french_fries", "omelette": "egg", "onion_rings": "french_fries",
    "oysters": "shrimp", "pad_thai": "noodles", "paella": "rice",
    "pancakes": "bread", "panna_cotta": "cake", "peking_duck": "chicken",
    "pho": "soup", "pizza": "pizza", "pork_chop": "steak", "poutine": "french_fries",
    "prime_rib": "steak", "pulled_pork_sandwich": "sandwich", "ramen": "noodles",
    "ravioli": "noodles", "red_velvet_cake": "cake", "risotto": "rice",
    "samosa": "samosa", "sashimi": "fish", "scallops": "shrimp",
    "seaweed_salad": "salad", "shrimp_and_grits": "shrimp",
    "spaghetti_bolognese": "noodles", "spaghetti_carbonara": "noodles",
    "spring_rolls": "samosa", "steak": "steak", "strawberry_shortcake": "cake",
    "sushi": "rice", "tacos": "sandwich", "takoyaki": "samosa",
    "tiramisu": "cake", "tuna_tartare": "fish", "waffles": "bread",
}


# Exported alias used by pipeline.py
CLASS_TO_NUTRITION_MAP = FOOD101_TO_NUTRITION


def load_nutrition_db() -> dict:
    with open(NUTRITION_DB_PATH, "r", encoding="utf-8") as f:
        data = json.load(f)
    db = {}
    for item in data["foods"]:
        db[item["name"].lower()] = item
        for alias in item.get("aliases", []):
            db[alias.lower()] = item
    return db


class FoodRecognizer:
    """
    ViT-Base fine-tuned on Food-101 (nateraw/food).
    Downloads ~330 MB on first run, cached locally after that.
    Knows 101 real food categories with ~83% top-1 accuracy.
    """

    def __init__(self):
        self.model = None
        self.processor = None
        self.nutrition_db = load_nutrition_db()
        self._load_model()

    def _load_model(self):
        from transformers import ViTForImageClassification, ViTImageProcessor
        model_cache = WEIGHTS_DIR / "vit_food101"

        if model_cache.exists() and (model_cache / "config.json").exists():
            print("Loading Food-101 ViT from local cache...")
            self.model = ViTForImageClassification.from_pretrained(str(model_cache))
            self.processor = ViTImageProcessor.from_pretrained(str(model_cache))
        else:
            print("Downloading Food-101 ViT model (~330 MB, one-time download)...")
            self.model = ViTForImageClassification.from_pretrained("nateraw/food")
            self.processor = ViTImageProcessor.from_pretrained("nateraw/food")
            model_cache.mkdir(parents=True, exist_ok=True)
            self.model.save_pretrained(str(model_cache))
            self.processor.save_pretrained(str(model_cache))
            print(f"Model saved to {model_cache}")

        self.model.eval()

    def predict(self, image_path: str, top_k: int = 5) -> list:
        """
        Classify food image using ViT.
        Returns list of {class_name, display_name, confidence, nutrition} dicts.
        """
        img = Image.open(image_path).convert("RGB")
        inputs = self.processor(images=img, return_tensors="pt")

        with torch.no_grad():
            outputs = self.model(**inputs)
            logits = outputs.logits
            probs = torch.softmax(logits, dim=1)[0]

        top_probs, top_indices = torch.topk(probs, min(top_k, 101))

        predictions = []
        for prob, idx in zip(top_probs.tolist(), top_indices.tolist()):
            # Use model's own id2label mapping
            class_name = self.model.config.id2label.get(idx, FOOD101_CLASSES[idx] if idx < len(FOOD101_CLASSES) else "unknown")
            display_name = class_name.replace("_", " ").title()
            nutrition_key = FOOD101_TO_NUTRITION.get(class_name)
            nutrition = self.nutrition_db.get(nutrition_key) if nutrition_key else None

            predictions.append({
                "class_name": class_name,
                "display_name": display_name,
                "confidence": round(float(prob), 4),
                "nutrition_available": nutrition is not None,
                "nutrition": nutrition,
            })

        return predictions

    def predict_top1(self, image_path: str) -> dict:
        preds = self.predict(image_path, top_k=5)
        return preds[0] if preds else None


_recognizer_instance = None


def get_recognizer():
    global _recognizer_instance
    if _recognizer_instance is None:
        _recognizer_instance = FoodRecognizer()
    return _recognizer_instance
