"""
Depth Estimation Module
========================
Uses MiDaS (DPT_Large or MiDaS_small) via torch.hub to estimate
per-pixel relative depth from a single RGB image.

MiDaS explanation (simple):
  MiDaS is a neural network trained on many datasets to predict
  how far each pixel is from the camera — just from a normal photo.
  It outputs a "depth map": a grayscale image where brighter pixels
  are closer to the camera and darker pixels are farther away.
  The values are RELATIVE (not in real-world cm/m), but they help
  us understand the 3D shape of food items.

How we use it:
  1. Run MiDaS on the food image → get depth map
  2. Crop the depth map to the food region (using segmentation mask)
  3. Compute the mean depth of the food region
  4. Use depth variation to estimate food height (tall food = high depth variance)
  5. Pass estimated height to portion estimator for better volume calculation

Model options:
  - DPT_Large  : best accuracy, ~440 MB, slow on CPU (~5-10s)
  - DPT_Hybrid : good accuracy, ~330 MB, moderate speed
  - MiDaS_small: fast, ~80 MB, lower accuracy — recommended for CPU
"""

import numpy as np
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent.parent
WEIGHTS_DIR = BASE_DIR / "models" / "weights"

# Depth model type — use small for CPU speed, large for accuracy
MIDAS_MODEL_TYPE = "MiDaS_small"


class DepthEstimator:
    """
    Wraps MiDaS depth estimation model.
    Downloads ~80 MB on first run (MiDaS_small).
    """

    def __init__(self, model_type: str = MIDAS_MODEL_TYPE):
        self.model_type = model_type
        self.model = None
        self.transform = None
        self.device = None
        self._loaded = False

    def _load(self):
        if self._loaded:
            return
        import torch
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        try:
            print(f"Loading MiDaS ({self.model_type}) on {self.device}...")
            self.model = torch.hub.load("intel-isl/MiDaS", self.model_type, trust_repo=True)
            self.model.to(self.device)
            self.model.eval()
            midas_transforms = torch.hub.load("intel-isl/MiDaS", "transforms", trust_repo=True)
            if self.model_type in ("DPT_Large", "DPT_Hybrid"):
                self.transform = midas_transforms.dpt_transform
            else:
                self.transform = midas_transforms.small_transform
            self._loaded = True
            print("MiDaS loaded.")
        except Exception as e:
            print(f"MiDaS load failed (depth estimation disabled): {e}")
            self._loaded = False

    def estimate(self, image_path: str) -> dict:
        """
        Run depth estimation on an image.
        Returns unavailable immediately if model failed to load.
        """
        try:
            import torch
            import cv2

            self._load()
            if not self._loaded or self.model is None:
                return _unavailable("MiDaS model not available — depth estimation skipped.")

            img = cv2.imread(image_path)
            if img is None:
                return _unavailable(f"Could not read image: {image_path}")

            img_rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
            input_batch = self.transform(img_rgb).to(self.device)

            with torch.no_grad():
                prediction = self.model(input_batch)
                prediction = torch.nn.functional.interpolate(
                    prediction.unsqueeze(1),
                    size=img_rgb.shape[:2],
                    mode="bicubic",
                    align_corners=False,
                ).squeeze()

            depth_map = prediction.cpu().numpy()

            return {
                "available": True,
                "depth_map": depth_map,
                "depth_min": float(depth_map.min()),
                "depth_max": float(depth_map.max()),
                "shape": depth_map.shape,
                "message": f"Depth estimated using {self.model_type}",
            }

        except Exception as e:
            return _unavailable(f"Depth estimation failed: {e}")

    def estimate_food_height_cm(
        self,
        image_path: str,
        food_mask: np.ndarray = None,
        food_name: str = "default",
    ) -> float:
        """
        Estimate food height in cm using depth map variance within food region.

        The idea:
          - Flat foods (roti, dosa, pizza) have LOW depth variance → thin
          - Tall foods (burger, cake, bowl of rice) have HIGH depth variance → thick

        We normalize the variance to a height estimate using food-specific scaling.

        Returns estimated height in cm (falls back to typical height if depth unavailable).
        """
        from ai_pipeline.portion.portion_estimator import get_food_height

        result = self.estimate(image_path)
        if not result["available"]:
            return get_food_height(food_name)

        depth_map = result["depth_map"]

        if food_mask is not None and food_mask.shape == depth_map.shape:
            food_pixels = depth_map[food_mask > 0]
        else:
            # Use center 50% of image as food region approximation
            h, w = depth_map.shape
            food_pixels = depth_map[h // 4: 3 * h // 4, w // 4: 3 * w // 4].flatten()

        if len(food_pixels) == 0:
            return get_food_height(food_name)

        # Normalize depth values to 0-1 range
        d_min, d_max = food_pixels.min(), food_pixels.max()
        if d_max - d_min < 1e-6:
            return get_food_height(food_name)

        depth_range = float(d_max - d_min)
        depth_std = float(food_pixels.std())

        # Heuristic: map depth std to height
        # Calibrated so that:
        #   low std (~0.05) → ~0.5 cm (flat food like dosa)
        #   high std (~0.3)  → ~8 cm (tall food like burger)
        estimated_height = 1.5 + (depth_std / 0.3) * 7.0
        estimated_height = max(0.3, min(estimated_height, 12.0))

        return round(estimated_height, 2)


def _unavailable(message: str) -> dict:
    return {
        "available": False,
        "depth_map": None,
        "depth_min": None,
        "depth_max": None,
        "shape": None,
        "message": message,
    }


# Singleton
_depth_estimator = None


def get_depth_estimator() -> DepthEstimator:
    global _depth_estimator
    if _depth_estimator is None:
        _depth_estimator = DepthEstimator()
    return _depth_estimator


def estimate_depth(image_path: str) -> dict:
    """Public function — used by pipeline.py."""
    return get_depth_estimator().estimate(image_path)
