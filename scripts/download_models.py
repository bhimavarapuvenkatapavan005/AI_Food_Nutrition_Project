"""
Download and verify YOLO model weights.
Models downloaded:
  yolov8n-cls.pt  — classification (food recognition) ~5 MB
  yolov8n.pt      — detection (bounding boxes)        ~6 MB
  yolov8n-seg.pt  — segmentation (pixel masks)        ~7 MB

All nano (n) variants chosen for CPU performance.
"""

import sys
sys.path.insert(0, 'D:/23481A0527/AI_Food_Nutrition_Project')

from pathlib import Path
from ultralytics import YOLO

WEIGHTS_DIR = Path('D:/23481A0527/AI_Food_Nutrition_Project/models/weights')
WEIGHTS_DIR.mkdir(parents=True, exist_ok=True)

models_to_download = [
    ('yolov8n-cls.pt', 'Classification — food recognition'),
    ('yolov8n.pt',     'Detection — bounding boxes'),
    ('yolov8n-seg.pt', 'Segmentation — pixel masks'),
]

print("=" * 55)
print("DOWNLOADING YOLO MODEL WEIGHTS")
print("=" * 55)

for model_file, description in models_to_download:
    dest = WEIGHTS_DIR / model_file
    print(f"\n[{description}]")
    if dest.exists():
        size_mb = dest.stat().st_size / (1024 * 1024)
        print(f"  Already exists: {dest} ({size_mb:.1f} MB)")
    else:
        print(f"  Downloading {model_file} ...")
        model = YOLO(model_file)
        import shutil, os
        src = Path(model_file)
        if src.exists():
            shutil.move(str(src), str(dest))
            print(f"  Saved to: {dest}")
        else:
            # ultralytics may cache in home dir
            cache_path = Path.home() / '.cache' / 'ultralytics' / model_file
            if cache_path.exists():
                shutil.copy(str(cache_path), str(dest))
                print(f"  Copied from cache to: {dest}")
            else:
                print(f"  Model loaded (cached by ultralytics)")

print("\n" + "=" * 55)
print("VERIFYING MODELS WITH A TEST IMAGE")
print("=" * 55)

# Create a simple test image (solid color — just to verify model loads)
from PIL import Image
import numpy as np

test_img_path = WEIGHTS_DIR / 'test_image.jpg'
img_array = np.zeros((224, 224, 3), dtype=np.uint8)
img_array[50:150, 50:150] = [200, 150, 100]  # brown square (food-like color)
Image.fromarray(img_array).save(str(test_img_path))

# Test classification model
print("\n[1] Testing classification model (yolov8n-cls.pt)...")
try:
    cls_model = YOLO('yolov8n-cls.pt')
    results = cls_model(str(test_img_path), verbose=False)
    top_class = results[0].names[int(results[0].probs.top1)]
    print(f"    Top prediction: {top_class}")
    print("    PASS")
except Exception as e:
    print(f"    ERROR: {e}")

# Test detection model
print("\n[2] Testing detection model (yolov8n.pt)...")
try:
    det_model = YOLO('yolov8n.pt')
    results = det_model(str(test_img_path), verbose=False)
    print(f"    Detections: {len(results[0].boxes) if results[0].boxes else 0}")
    print("    PASS")
except Exception as e:
    print(f"    ERROR: {e}")

# Test segmentation model
print("\n[3] Testing segmentation model (yolov8n-seg.pt)...")
try:
    seg_model = YOLO('yolov8n-seg.pt')
    results = seg_model(str(test_img_path), verbose=False)
    print(f"    Segments: {len(results[0].masks.data) if results[0].masks else 0}")
    print("    PASS")
except Exception as e:
    print(f"    ERROR: {e}")

# Clean up test image
test_img_path.unlink(missing_ok=True)

print("\n" + "=" * 55)
print("MODEL VERIFICATION COMPLETE")
print("=" * 55)
