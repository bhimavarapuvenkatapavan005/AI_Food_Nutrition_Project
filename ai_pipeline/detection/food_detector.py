"""
Food Detection Module
Uses YOLOv8n object detection pretrained on COCO.
Detects multiple food items in one image with bounding boxes.
Runs on CPU in ~0.5-2 seconds per image.

Detection answers: WHERE are the foods and WHAT are they?
Classification answers: WHAT is the single food in the image?
Segmentation answers: WHICH PIXELS belong to each food?
"""

from pathlib import Path
from ultralytics import YOLO
import cv2
import numpy as np

BASE_DIR = Path(__file__).resolve().parent.parent.parent
WEIGHTS_DIR = BASE_DIR / "models" / "weights"

# COCO classes that are food-related (indices in COCO 80-class list)
FOOD_COCO_CLASSES = {
    46: "banana", 47: "apple", 48: "sandwich", 49: "orange",
    50: "broccoli", 51: "carrot", 52: "hot_dog", 53: "pizza",
    54: "donut", 55: "cake", 56: "chair",  # chair excluded below
    60: "dining_table",
}

FOOD_ONLY_COCO_IDS = {46, 47, 48, 49, 50, 51, 52, 53, 54, 55}


class FoodDetector:
    """
    Detects food items in an image using YOLOv8n.
    Returns bounding boxes, class names, and confidence scores.
    For foods not in COCO, falls back to the recognizer result.
    """

    def __init__(self):
        self.model = None
        self._load_model()

    def _load_model(self):
        weight_path = WEIGHTS_DIR / "yolov8n.pt"
        if weight_path.exists():
            self.model = YOLO(str(weight_path))
        else:
            self.model = YOLO("yolov8n.pt")
            import shutil
            downloaded = Path("yolov8n.pt")
            if downloaded.exists():
                shutil.move(str(downloaded), str(weight_path))

    def detect(self, image_path: str, conf_threshold: float = 0.25):
        """
        Detect food items in image.
        Returns list of detection dicts with bbox, class, confidence.
        """
        results = self.model(image_path, conf=conf_threshold, verbose=False)
        result = results[0]

        detections = []
        if result.boxes is not None:
            for box in result.boxes:
                cls_id = int(box.cls[0])
                if cls_id not in FOOD_ONLY_COCO_IDS:
                    continue
                x1, y1, x2, y2 = box.xyxy[0].tolist()
                conf = float(box.conf[0])
                class_name = FOOD_COCO_CLASSES.get(cls_id, "food")
                detections.append({
                    "class_name": class_name,
                    "display_name": class_name.replace("_", " ").title(),
                    "confidence": round(conf, 4),
                    "bbox": {
                        "x1": round(x1), "y1": round(y1),
                        "x2": round(x2), "y2": round(y2),
                        "width": round(x2 - x1),
                        "height": round(y2 - y1),
                    },
                    "bbox_area_px": round((x2 - x1) * (y2 - y1)),
                })

        return detections

    def detect_with_visualization(self, image_path: str, output_path: str = None):
        """
        Detect and draw bounding boxes on image.
        Returns detections list and annotated image as numpy array.
        """
        detections = self.detect(image_path)
        img = cv2.imread(image_path)

        for det in detections:
            b = det["bbox"]
            label = f"{det['display_name']} {det['confidence']:.2f}"
            cv2.rectangle(img, (b["x1"], b["y1"]), (b["x2"], b["y2"]), (0, 255, 0), 2)
            cv2.putText(img, label, (b["x1"], b["y1"] - 8),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 255, 0), 2)

        if output_path:
            cv2.imwrite(output_path, img)

        return detections, img


_detector_instance = None


def get_detector():
    global _detector_instance
    if _detector_instance is None:
        _detector_instance = FoodDetector()
    return _detector_instance
