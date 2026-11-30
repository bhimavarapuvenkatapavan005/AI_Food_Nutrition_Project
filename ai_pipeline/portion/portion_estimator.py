"""
Automatic Portion and Mass Estimation Module
============================================
This is the core research component of the project.

The system estimates food mass automatically using:
  Method A — Pixel-area ratio (food pixels / total image pixels)
  Method B — Plate-reference calibration (standard plate = 26 cm diameter)
  Method C — Food-specific geometric shape approximation
  Method D — Density-based mass calculation

Formula:
  Estimated mass (g) = Estimated volume (cm³) × Food density (g/cm³)

Why pixel area alone is not enough:
  A pixel has no physical size. 100 pixels of rice on a small plate
  represents less food than 100 pixels of rice on a large plate.
  We need a reference scale — we use the standard dinner plate (26 cm).

Plate-based calibration:
  Standard dinner plate diameter = 26 cm → radius = 13 cm
  If the plate occupies P pixels in the image, then:
    scale = 26 cm / sqrt(plate_pixel_area / π)  [cm per pixel]
  Food physical area = food_pixel_area × scale²  [cm²]

Geometric shape assumptions per food type:
  - Rice, dal, soup, upma, pongal → hemisphere (bowl shape)
  - Roti, dosa, pizza, bread → flat disc (thin cylinder)
  - Idli, vada, burger, cake → cylinder
  - Samosa, paratha, sandwich → rectangular block
  - Fruits, eggs → sphere
  - Noodles, pasta → irregular (use hemisphere)
  - Default → hemisphere
"""

import math
from pathlib import Path

# Food-specific density values (g/cm³)
# Source: USDA, NIN India, food science literature
FOOD_DENSITY = {
    "rice": 0.90,
    "roti": 0.60,
    "chapati": 0.60,
    "idli": 0.70,
    "dosa": 0.50,
    "biryani": 0.85,
    "dal": 0.95,
    "samosa": 0.55,
    "paratha": 0.65,
    "paneer": 1.05,
    "pizza": 0.60,
    "burger": 0.65,
    "french_fries": 0.50,
    "noodles": 0.85,
    "pasta": 0.85,
    "bread": 0.45,
    "egg": 1.03,
    "chicken": 1.05,
    "fish": 1.05,
    "shrimp": 1.05,
    "steak": 1.05,
    "sausage": 1.00,
    "soup": 1.00,
    "salad": 0.50,
    "tofu": 1.05,
    "cake": 0.55,
    "ice_cream": 0.55,
    "chocolate": 1.30,
    "corn": 0.70,
    "potato": 0.90,
    "broccoli": 0.50,
    "tomato": 0.95,
    "banana": 0.95,
    "apple": 0.85,
    "orange": 0.85,
    "upma": 0.75,
    "vada": 0.60,
    "pongal": 0.85,
    "chole": 0.95,
    "rajma": 0.95,
    "poori": 0.50,
    "sandwich": 0.55,
    "hot_dog": 1.00,
    "donut": 0.45,
    "carrot": 0.95,
    "default": 0.80,
}

# Food-specific geometric shape for volume estimation
# Shape determines how we calculate volume from area and height
FOOD_SHAPE = {
    "rice": "hemisphere",
    "dal": "hemisphere",
    "soup": "hemisphere",
    "upma": "hemisphere",
    "pongal": "hemisphere",
    "biryani": "hemisphere",
    "noodles": "hemisphere",
    "pasta": "hemisphere",
    "chole": "hemisphere",
    "rajma": "hemisphere",
    "roti": "flat_disc",
    "chapati": "flat_disc",
    "dosa": "flat_disc",
    "pizza": "flat_disc",
    "bread": "flat_disc",
    "poori": "flat_disc",
    "idli": "cylinder",
    "vada": "cylinder",
    "burger": "cylinder",
    "cake": "cylinder",
    "sandwich": "rectangular",
    "samosa": "rectangular",
    "paratha": "rectangular",
    "egg": "sphere",
    "apple": "sphere",
    "banana": "sphere",
    "orange": "sphere",
    "tomato": "sphere",
    "potato": "sphere",
    "default": "hemisphere",
}

# Typical food height/thickness in cm (used when depth is unavailable)
FOOD_TYPICAL_HEIGHT_CM = {
    "rice": 3.0,
    "dal": 4.0,
    "soup": 5.0,
    "upma": 3.0,
    "pongal": 3.5,
    "biryani": 4.0,
    "noodles": 3.0,
    "pasta": 3.0,
    "chole": 4.0,
    "rajma": 4.0,
    "roti": 0.4,
    "chapati": 0.4,
    "dosa": 0.3,
    "pizza": 1.5,
    "bread": 2.5,
    "poori": 0.5,
    "idli": 3.0,
    "vada": 2.5,
    "burger": 8.0,
    "cake": 6.0,
    "sandwich": 5.0,
    "samosa": 5.0,
    "paratha": 0.8,
    "egg": 4.5,
    "apple": 7.0,
    "banana": 4.0,
    "orange": 7.0,
    "tomato": 5.0,
    "potato": 5.0,
    "french_fries": 1.0,
    "chicken": 3.0,
    "fish": 2.5,
    "steak": 2.5,
    "shrimp": 2.0,
    "sausage": 3.0,
    "salad": 4.0,
    "tofu": 3.0,
    "chocolate": 1.0,
    "ice_cream": 5.0,
    "corn": 5.0,
    "broccoli": 6.0,
    "carrot": 3.0,
    "default": 3.0,
}

# Standard plate diameter in cm (used as reference scale)
STANDARD_PLATE_DIAMETER_CM = 26.0
STANDARD_PLATE_RADIUS_CM = 13.0

# Typical portion sizes in grams (fallback when estimation fails)
TYPICAL_PORTION_GRAMS = {
    "rice": 150,
    "roti": 60,
    "idli": 120,
    "dosa": 100,
    "biryani": 200,
    "dal": 150,
    "samosa": 80,
    "paratha": 80,
    "paneer": 100,
    "pizza": 150,
    "burger": 180,
    "french_fries": 100,
    "noodles": 150,
    "bread": 60,
    "egg": 60,
    "chicken": 150,
    "fish": 150,
    "shrimp": 100,
    "steak": 200,
    "sausage": 80,
    "soup": 200,
    "salad": 100,
    "tofu": 100,
    "cake": 100,
    "ice_cream": 100,
    "chocolate": 40,
    "corn": 100,
    "potato": 150,
    "broccoli": 100,
    "tomato": 100,
    "banana": 120,
    "apple": 150,
    "orange": 130,
    "upma": 150,
    "vada": 80,
    "pongal": 150,
    "chole": 150,
    "rajma": 150,
    "poori": 50,
    "sandwich": 150,
    "default": 150,
}


def estimate_volume_hemisphere(radius_cm: float) -> float:
    """Volume of hemisphere = (2/3) × π × r³"""
    return (2.0 / 3.0) * math.pi * (radius_cm ** 3)


def estimate_volume_flat_disc(radius_cm: float, height_cm: float) -> float:
    """Volume of cylinder (flat disc) = π × r² × h"""
    return math.pi * (radius_cm ** 2) * height_cm


def estimate_volume_cylinder(radius_cm: float, height_cm: float) -> float:
    """Volume of cylinder = π × r² × h"""
    return math.pi * (radius_cm ** 2) * height_cm


def estimate_volume_sphere(radius_cm: float) -> float:
    """Volume of sphere = (4/3) × π × r³"""
    return (4.0 / 3.0) * math.pi * (radius_cm ** 3)


def estimate_volume_rectangular(width_cm: float, height_cm: float, depth_cm: float) -> float:
    """Volume of rectangular block = w × h × d"""
    return width_cm * height_cm * depth_cm


def get_food_density(food_name: str) -> float:
    name = food_name.lower().replace(" ", "_")
    return FOOD_DENSITY.get(name, FOOD_DENSITY["default"])


def get_food_shape(food_name: str) -> str:
    name = food_name.lower().replace(" ", "_")
    return FOOD_SHAPE.get(name, FOOD_SHAPE["default"])


def get_food_height(food_name: str) -> float:
    name = food_name.lower().replace(" ", "_")
    return FOOD_TYPICAL_HEIGHT_CM.get(name, FOOD_TYPICAL_HEIGHT_CM["default"])


def get_typical_portion(food_name: str) -> float:
    name = food_name.lower().replace(" ", "_")
    return TYPICAL_PORTION_GRAMS.get(name, TYPICAL_PORTION_GRAMS["default"])


def estimate_mass_from_pixel_area(
    food_name: str,
    food_pixel_area: int,
    image_pixel_area: int,
    plate_pixel_area: int = None,
    depth_height_cm: float = None,
) -> dict:
    """
    Main portion estimation function.

    Steps:
    1. Determine physical scale using plate reference or image assumption
    2. Calculate physical food area in cm²
    3. Estimate food radius from area
    4. Estimate food volume using shape-specific formula
    5. Estimate mass = volume × density

    Args:
        food_name: detected food class name
        food_pixel_area: number of pixels occupied by food
        image_pixel_area: total image pixels (width × height)
        plate_pixel_area: pixels occupied by plate (optional, improves accuracy)

    Returns:
        dict with estimated_mass_g, volume_cm3, method, confidence
    """
    food_name_clean = food_name.lower().replace(" ", "_")
    density = get_food_density(food_name_clean)
    shape = get_food_shape(food_name_clean)
    typical_height = get_food_height(food_name_clean)

    # --- Step 1: Determine scale (cm per pixel) ---
    if plate_pixel_area and plate_pixel_area > 0:
        # Method B: Plate-based calibration
        # Plate pixel radius = sqrt(plate_pixel_area / π)
        plate_pixel_radius = math.sqrt(plate_pixel_area / math.pi)
        scale_cm_per_px = STANDARD_PLATE_RADIUS_CM / plate_pixel_radius
        method = "plate_calibration"
        scale_confidence = 0.75
    else:
        # Method A: Assume image represents a ~30×30 cm area (typical overhead food photo)
        # This is an approximation — accuracy depends on camera distance
        assumed_image_width_cm = 30.0
        image_width_px = math.sqrt(image_pixel_area)
        scale_cm_per_px = assumed_image_width_cm / image_width_px
        method = "image_area_assumption"
        scale_confidence = 0.50

    # --- Step 2: Physical food area ---
    food_physical_area_cm2 = food_pixel_area * (scale_cm_per_px ** 2)

    # --- Step 3: Equivalent radius ---
    # Treat food footprint as a circle: area = π × r²
    if food_physical_area_cm2 > 0:
        food_radius_cm = math.sqrt(food_physical_area_cm2 / math.pi)
    else:
        food_radius_cm = 5.0  # fallback

    # Clamp to reasonable range
    food_radius_cm = max(1.0, min(food_radius_cm, 15.0))

    # --- Step 4: Volume estimation ---
    # Use depth-estimated height if available, else use food-specific typical height
    effective_height = depth_height_cm if depth_height_cm is not None else typical_height

    if shape == "hemisphere":
        volume_cm3 = estimate_volume_hemisphere(food_radius_cm)
    elif shape == "flat_disc":
        volume_cm3 = estimate_volume_flat_disc(food_radius_cm, effective_height)
    elif shape == "cylinder":
        volume_cm3 = estimate_volume_cylinder(food_radius_cm, effective_height)
    elif shape == "sphere":
        volume_cm3 = estimate_volume_sphere(food_radius_cm)
    elif shape == "rectangular":
        side_cm = food_radius_cm * math.sqrt(math.pi)
        volume_cm3 = estimate_volume_rectangular(side_cm, effective_height, side_cm * 0.6)
    else:
        volume_cm3 = estimate_volume_hemisphere(food_radius_cm)

    # --- Step 5: Mass estimation ---
    estimated_mass_g = volume_cm3 * density

    # Clamp to reasonable food portion range (10g to 800g)
    estimated_mass_g = max(10.0, min(estimated_mass_g, 800.0))

    # --- Confidence score ---
    # Based on: scale method, food area ratio, shape assumption reliability
    food_area_ratio = food_pixel_area / image_pixel_area
    area_confidence = min(food_area_ratio * 3, 1.0)  # higher ratio = more confident
    overall_confidence = round((scale_confidence + area_confidence) / 2, 2)

    return {
        "estimated_mass_g": round(estimated_mass_g, 1),
        "volume_cm3": round(volume_cm3, 2),
        "food_radius_cm": round(food_radius_cm, 2),
        "food_physical_area_cm2": round(food_physical_area_cm2, 2),
        "scale_cm_per_px": round(scale_cm_per_px, 6),
        "density_g_per_cm3": density,
        "shape_model": shape,
        "estimation_method": method,
        "confidence": overall_confidence,
        "food_area_ratio": round(food_area_ratio, 4),
    }


def estimate_mass_fallback(food_name: str) -> dict:
    """
    Fallback when segmentation is unavailable.
    Returns typical portion size with low confidence.
    """
    typical = get_typical_portion(food_name)
    return {
        "estimated_mass_g": float(typical),
        "volume_cm3": None,
        "food_radius_cm": None,
        "food_physical_area_cm2": None,
        "scale_cm_per_px": None,
        "density_g_per_cm3": get_food_density(food_name),
        "shape_model": "typical_portion_fallback",
        "estimation_method": "typical_portion_fallback",
        "confidence": 0.30,
        "food_area_ratio": None,
    }
