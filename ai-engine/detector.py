"""
Construction Material Detection & Visual Surface Inspection Engine.

Provides a modular YOLOMaterialDetector interface that uses `ultralytics.YOLO`
when trained weights are configured, and an OpenCV computer-vision analyzer
for bounding-box region extraction, rust/damage quantification, crack/edge
density measurement, and annotated inspection image generation.
"""

from __future__ import annotations

import os
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import cv2
import numpy as np

from pipeline import load_catalog

# Canonical construction material classes aligned with MongoDB categories & Scikit-learn model
MATERIAL_SPECS: Dict[str, Dict[str, Any]] = load_catalog()


class YOLOMaterialDetector:
    """
    Adapter for YOLO-based construction material detection combined with
    OpenCV visual surface degradation analysis.
    """

    def __init__(self, weights_path: Optional[str] = None) -> None:
        default_weights = Path(__file__).parent / "model_artifacts" / "yolov8_materials.pt"
        self.weights_path = Path(weights_path) if weights_path else default_weights
        self.yolo_model = None
        self.engine_mode = "opencv_roi_pipeline"

        if self.weights_path.exists():
            try:
                from ultralytics import YOLO  # type: ignore

                self.yolo_model = YOLO(str(self.weights_path))
                self.engine_mode = "ultralytics_yolo_v8"
            except Exception:
                self.yolo_model = None
                self.engine_mode = "opencv_roi_pipeline"

    def analyze_image(
        self,
        image_path: str,
        annotated_output_path: Optional[str] = None,
        material_hint: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Run detection + OpenCV surface inspection and save an annotated image."""
        img = cv2.imread(image_path)
        if img is None:
            raise ValueError(f"Unable to read image at {image_path}")

        height, width = img.shape[:2]
        max_dim = 960
        if max(height, width) > max_dim:
            scale = max_dim / max(height, width)
            img = cv2.resize(img, (int(width * scale), int(height * scale)))
            height, width = img.shape[:2]

        hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)

        # 1. Surface condition metrics using OpenCV
        surface_metrics = self._compute_surface_metrics(img, hsv, gray)

        # 2. Region / Material Detection (YOLO if weights present, else OpenCV contour & texture classifier)
        if self.yolo_model is not None:
            detections, inferred_class = self._detect_with_yolo(img, material_hint)
        else:
            detections, inferred_class = self._detect_with_opencv(
                img, hsv, gray, surface_metrics, material_hint
            )

        # 3. Draw annotated visual inspection overlay
        annotated = self._draw_annotations(img.copy(), detections, surface_metrics)
        if annotated_output_path:
            os.makedirs(os.path.dirname(annotated_output_path), exist_ok=True)
            cv2.imwrite(annotated_output_path, annotated)

        return {
            "engine_mode": self.engine_mode,
            "yolo_weights_configured": self.yolo_model is not None,
            "detected_category": inferred_class,
            "detected_label": MATERIAL_SPECS[inferred_class]["label"],
            "image_dimensions": {"width": int(width), "height": int(height)},
            "detections": detections,
            "surface_metrics": surface_metrics,
        }

    def _compute_surface_metrics(
        self, img: np.ndarray, hsv: np.ndarray, gray: np.ndarray
    ) -> Dict[str, float]:
        """Compute quantitative rust/wear, crack/edge density, and structural uniformity."""
        total_pixels = float(gray.shape[0] * gray.shape[1])

        # Edge & micro-crack density via Canny
        blurred = cv2.GaussianBlur(gray, (5, 5), 0)
        edges = cv2.Canny(blurred, 55, 150)
        edge_density = float(np.count_nonzero(edges)) / total_pixels

        # Surface roughness / texture variance via Laplacian
        laplacian_var = float(cv2.Laplacian(blurred, cv2.CV_64F).var())

        # Rust / oxidation / heavy stain mask in HSV (orange-brown low-value hues)
        h_chan, s_chan, v_chan = cv2.split(hsv)
        rust_mask = (
            ((h_chan >= 4) & (h_chan <= 22))
            & (s_chan >= 75)
            & (v_chan >= 35)
            & (v_chan <= 210)
        )
        rust_ratio = float(np.count_nonzero(rust_mask)) / total_pixels

        # Dark grime / moisture / char ratio
        dark_stain_mask = (v_chan < 48) & (s_chan < 90)
        stain_ratio = float(np.count_nonzero(dark_stain_mask)) / total_pixels

        # Color & brightness uniformity (lower std -> cleaner uniform surface)
        color_std = float(np.mean(np.std(img.astype(np.float32), axis=(0, 1))))

        # Normalize into intuitive 0-100 engineering metrics
        surface_wear_pct = round(
            min(82.0, max(3.5, (edge_density * 140.0) + (stain_ratio * 42.0) + (color_std * 0.14))),
            1,
        )
        rust_or_damage_pct = round(
            min(75.0, max(1.5, (rust_ratio * 92.0) + (stain_ratio * 35.0))),
            1,
        )
        sharpness_score = round(min(100.0, max(30.0, 55.0 + min(45.0, laplacian_var * 0.08))), 1)

        structural_integrity = round(
            max(
                24.0,
                min(98.5, 97.0 - (surface_wear_pct * 0.42) - (rust_or_damage_pct * 0.58)),
            ),
            1,
        )

        return {
            "surface_wear_pct": surface_wear_pct,
            "rust_or_damage_pct": rust_or_damage_pct,
            "edge_density_pct": round(edge_density * 100.0, 2),
            "structural_integrity_score": structural_integrity,
            "sharpness_score": sharpness_score,
            "color_uniformity_score": round(max(20.0, min(99.0, 105.0 - color_std * 0.85)), 1),
        }

    def _classify_visual_profile(
        self, hsv: np.ndarray, edge_density_pct: float
    ) -> Tuple[str, float]:
        """Classify dominant material signature using HSV hue/saturation distribution & edge structure."""
        mean_h = float(np.mean(hsv[:, :, 0]))
        mean_s = float(np.mean(hsv[:, :, 1]))
        mean_v = float(np.mean(hsv[:, :, 2]))

        # Terracotta / warm clay (bricks)
        if 3 <= mean_h <= 16 and mean_s >= 75 and mean_v >= 70:
            return "bricks_masonry", 0.86
        # Warm natural wood / golden brown (timber)
        if 14 < mean_h <= 28 and 45 <= mean_s <= 170 and mean_v >= 90:
            return "timber_formwork", 0.84
        # High-brightness cool reflection / cyan-blue glass
        if 85 <= mean_h <= 118 and mean_v >= 145 and mean_s <= 95:
            return "glass_facade", 0.81
        # Cylindrical/vivid PVC or copper piping tones
        if (95 <= mean_h <= 128 and mean_s >= 65) or (mean_h <= 12 and mean_s >= 110 and mean_v < 150):
            return "piping_mep", 0.80
        # Low-saturation metallic vs concrete distinction via edge density
        if mean_s < 48:
            if edge_density_pct >= 5.2:
                return "structural_steel", 0.85
            if mean_v >= 135:
                return "concrete_blocks", 0.83
            return "rebar", 0.79

        return "structural_steel", 0.76

    def _detect_with_yolo(
        self, img: np.ndarray, material_hint: Optional[str]
    ) -> Tuple[List[Dict[str, Any]], str]:
        """Execute ultralytics YOLO detection when weights are present."""
        results = self.yolo_model.predict(img, verbose=False)
        detections: List[Dict[str, Any]] = []
        primary_class = material_hint if material_hint in MATERIAL_SPECS else "structural_steel"

        for r in results:
            names = r.names
            for box in r.boxes:
                x1, y1, x2, y2 = [int(v) for v in box.xyxy[0].tolist()]
                conf = float(box.conf[0])
                raw_name = str(names[int(box.cls[0])]).lower()
                mapped = self._map_yolo_label(raw_name, material_hint)
                detections.append(
                    {
                        "class_id": mapped,
                        "label": MATERIAL_SPECS[mapped]["label"],
                        "confidence": round(conf, 3),
                        "bbox": [x1, y1, x2, y2],
                        "source": "yolov8",
                    }
                )
        if detections:
            detections.sort(key=lambda d: d["confidence"], reverse=True)
            primary_class = detections[0]["class_id"]

        return detections, primary_class

    def _map_yolo_label(self, raw_name: str, material_hint: Optional[str]) -> str:
        for cat, spec in MATERIAL_SPECS.items():
            if any(alias in raw_name for alias in spec["yolo_aliases"]):
                return cat
        return material_hint if material_hint in MATERIAL_SPECS else "structural_steel"

    def _detect_with_opencv(
        self,
        img: np.ndarray,
        hsv: np.ndarray,
        gray: np.ndarray,
        surface_metrics: Dict[str, float],
        material_hint: Optional[str],
    ) -> Tuple[List[Dict[str, Any]], str]:
        """Extract salient object regions via OpenCV contours and assign material confidence."""
        h, w = gray.shape
        visual_class, visual_conf = self._classify_visual_profile(
            hsv, surface_metrics["edge_density_pct"]
        )
        chosen_class = material_hint if material_hint in MATERIAL_SPECS else visual_class
        base_conf = visual_conf if chosen_class == visual_class else 0.89

        # Salient region segmentation via adaptive gradient + morphological closing
        blurred = cv2.GaussianBlur(gray, (7, 7), 0)
        grad_x = cv2.Sobel(blurred, cv2.CV_32F, 1, 0, ksize=3)
        grad_y = cv2.Sobel(blurred, cv2.CV_32F, 0, 1, ksize=3)
        magnitude = cv2.convertScaleAbs(cv2.magnitude(grad_x, grad_y))
        _, thresh = cv2.threshold(magnitude, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)

        kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (19, 19))
        closed = cv2.morphologyEx(thresh, cv2.MORPH_CLOSE, kernel)
        contours, _ = cv2.findContours(closed, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

        min_area = (h * w) * 0.035
        boxes: List[Tuple[int, int, int, int, float]] = []
        for cnt in contours:
            area = cv2.contourArea(cnt)
            if area < min_area:
                continue
            x, y, bw, bh = cv2.boundingRect(cnt)
            # Ignore degenerate borders spanning entire image frame
            if bw > w * 0.96 and bh > h * 0.96:
                continue
            conf = min(0.97, max(0.72, base_conf - 0.04 + min(0.08, (area / (h * w)) * 0.25)))
            boxes.append((x, y, x + bw, y + bh, round(conf, 3)))

        boxes.sort(key=lambda b: (b[2] - b[0]) * (b[3] - b[1]), reverse=True)
        boxes = boxes[:4]

        if not boxes:
            # Primary center-frame material region fallback
            pad_x, pad_y = int(w * 0.1), int(h * 0.12)
            boxes = [(pad_x, pad_y, w - pad_x, h - pad_y, round(base_conf, 3))]

        detections = [
            {
                "class_id": chosen_class,
                "label": MATERIAL_SPECS[chosen_class]["label"],
                "confidence": b[4],
                "bbox": [b[0], b[1], b[2], b[3]],
                "source": "opencv_roi_detector",
            }
            for b in boxes
        ]

        return detections, chosen_class

    def _draw_annotations(
        self,
        canvas: np.ndarray,
        detections: List[Dict[str, Any]],
        surface_metrics: Dict[str, float],
    ) -> np.ndarray:
        """Render clean engineering inspection bounding boxes and metrics overlay."""
        integrity = surface_metrics["structural_integrity_score"]
        # Green for high reusability, Orange for moderate/pending review, Red for low
        if integrity >= 75:
            box_color = (129, 185, 16)  # BGR for #10B981 Emerald
        elif integrity >= 52:
            box_color = (11, 158, 245)  # BGR for #F59E0B Amber/Orange
        else:
            box_color = (68, 68, 239)   # BGR for #EF4444 Red

        navy = (68, 39, 15)  # BGR for #0F2744 Deep Navy

        for idx, det in enumerate(detections):
            x1, y1, x2, y2 = det["bbox"]
            cv2.rectangle(canvas, (x1, y1), (x2, y2), box_color, 3)

            tag = f"{det['label']} ({int(det['confidence'] * 100)}%)"
            if idx == 0:
                tag = f"{tag} | Integrity {integrity:.0f}%"

            (tw, th), _ = cv2.getTextSize(tag, cv2.FONT_HERSHEY_SIMPLEX, 0.55, 2)
            label_y1 = max(0, y1 - th - 14)
            label_y2 = max(th + 14, y1)
            cv2.rectangle(canvas, (x1, label_y1), (min(canvas.shape[1], x1 + tw + 14), label_y2), navy, -1)
            cv2.putText(
                canvas,
                tag,
                (x1 + 7, label_y2 - 7),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.55,
                (255, 255, 255),
                2,
                cv2.LINE_AA,
            )

        # Bottom telemetry bar
        h, w = canvas.shape[:2]
        bar_h = 34
        overlay = canvas.copy()
        cv2.rectangle(overlay, (0, h - bar_h), (w, h), navy, -1)
        cv2.addWeighted(overlay, 0.85, canvas, 0.15, 0, canvas)
        footer = (
            f"ReclaimBuild CV | Wear: {surface_metrics['surface_wear_pct']}%  "
            f"Corrosion/Damage: {surface_metrics['rust_or_damage_pct']}%  "
            f"Edge Density: {surface_metrics['edge_density_pct']}%"
        )
        cv2.putText(
            canvas,
            footer,
            (12, h - 11),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.48,
            (240, 248, 255),
            1,
            cv2.LINE_AA,
        )
        return canvas
