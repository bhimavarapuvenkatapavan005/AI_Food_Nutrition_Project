"""
Food Segmentation Module
Uses YOLOv8n-seg (nano segmentation) pretrained on COCO.
Generates pixel-level masks for each detected food region.
Also supports FoodSeg103 polygon annotations for training data.

Segmentation answers: WHICH PIXELS belong to each food?
This is critical for portion estimation — we need the food area in pixels.
"""

from pathlib import Path
import cv2
import numpy as np
from ultralytics import YOLO

BASE_DIR = Path(__file__).resolve().parent.parent.parent
WEIGHTS_DIR = BASE_DIR / "models" / "weights"

# Same food-only COCO class IDs as detector
FOOD_ONLY_COCO_IDS = {46, 47, 48, 49, 50, 51, 52, 53, 54, 55}

FOOD_COCO_CLASSES = {
    46: "banana", 47: "apple", 48: "sandwich", 49: "orange",
    50: "broccoli", 51: "carrot", 52: "hot_dog", 53: "pizza",
    54: "donut", 55: "cake",
}


class FoodSegmenter:
    """
    Segments food regions in an image.
    Returns binary masks, contours, and pixel areas for each food.
    The pixel area is used by the portion estimator.
    """

    def __init__(self):
        self.model = None
        self._load_model()

    def _load_model(self):
        weight_path = WEIGHTS_DIR / "yolov8n-seg.pt"
        if weight_path.exists():
            self.model = YOLO(str(weight_path))
        else:
            self.model = YOLO("yolov8n-seg.pt")
            import shutil
            downloaded = Path("yolov8n-seg.pt")
            if downloaded.exists():
                shutil.move(str(downloaded), str(weight_path))

    def segment(self, image_path: str, conf_threshold: float = 0.25):
        """
        Run segmentation on image.
        Returns list of segment dicts with mask, area, bbox, class.
        """
        results = self.model(image_path, conf=conf_threshold, verbose=False)
        result = results[0]

        img = cv2.imread(image_path)
        h, w = img.shape[:2]
        image_area_px = h * w

        segments = []

        if result.masks is None:
            return segments

        masks_data = result.masks.data.cpu().numpy()
        boxes = result.boxes

        for i, mask in enumerate(masks_data):
            cls_id = int(boxes.cls[i])
            if cls_id not in FOOD_ONLY_COCO_IDS:
                continue

            conf = float(boxes.conf[i])
            class_name = FOOD_COCO_CLASSES.get(cls_id, "food")

            # Resize mask to original image size
            mask_resized = cv2.resize(
                mask.astype(np.uint8),
                (w, h),
                interpolation=cv2.INTER_NEAREST
            )

            # Calculate pixel area of food region
            food_pixel_area = int(np.sum(mask_resized > 0))
            food_area_ratio = round(food_pixel_area / image_area_px, 4)

            # Get bounding box from mask
            contours, _ = cv2.findContours(
                mask_resized, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE
            )
            bbox = None
            if contours:
                x, y, bw, bh = cv2.boundingRect(contours[0])
                bbox = {"x": x, "y": y, "width": bw, "height": bh}

            segments.append({
                "class_name": class_name,
                "display_name": class_name.replace("_", " ").title(),
                "confidence": round(conf, 4),
                "mask": mask_resized,
                "food_pixel_area": food_pixel_area,
                "image_pixel_area": image_area_px,
                "food_area_ratio": food_area_ratio,
                "bbox": bbox,
                "image_width": w,
                "image_height": h,
            })

        return segments

    def segment_with_overlay(self, image_path: str, output_path: str = None):
        """
        Segment and draw colored overlays on image.
        Returns segments list and annotated image.
        """
        segments = self.segment(image_path)
        img = cv2.imread(image_path)
        overlay = img.copy()

        colors = [
            (0, 255, 0), (255, 0, 0), (0, 0, 255),
            (255, 255, 0), (0, 255, 255), (255, 0, 255)
        ]

        for i, seg in enumerate(segments):
            color = colors[i % len(colors)]
            mask = seg["mask"]
            overlay[mask > 0] = (
                overlay[mask > 0] * 0.5 + np.array(color) * 0.5
            ).astype(np.uint8)

            if seg["bbox"]:
                b = seg["bbox"]
                label = f"{seg['display_name']} {seg['confidence']:.2f}"
                cv2.rectangle(overlay, (b["x"], b["y"]),
                              (b["x"] + b["width"], b["y"] + b["height"]),
                              color, 2)
                cv2.putText(overlay, label, (b["x"], b["y"] - 8),
                            cv2.FONT_HERSHEY_SIMPLEX, 0.5, color, 2)

        if output_path:
            cv2.imwrite(output_path, overlay)

        return segments, overlay

    def create_combined_mask(self, image_path: str):
        """
        Create a single combined mask for all food regions.
        Used when treating the whole image as one food item.
        """
        segments = self.segment(image_path)
        img = cv2.imread(image_path)
        h, w = img.shape[:2]
        combined = np.zeros((h, w), dtype=np.uint8)

        for seg in segments:
            combined = np.maximum(combined, seg["mask"])

        total_food_pixels = int(np.sum(combined > 0))
        total_image_pixels = h * w

        return {
            "combined_mask": combined,
            "food_pixel_area": total_food_pixels,
            "image_pixel_area": total_image_pixels,
            "food_area_ratio": round(total_food_pixels / total_image_pixels, 4),
            "segments": segments,
        }


_segmenter_instance = None


def get_segmenter():
    global _segmenter_instance
    if _segmenter_instance is None:
        _segmenter_instance = FoodSegmenter()
    return _segmenter_instance
