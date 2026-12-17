"""Shared assessment pipeline and catalog loader for ReclaimBuild AI/ML."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any, Dict

CATALOG_PATH = Path(__file__).parent / "material_catalog.json"


def load_catalog() -> Dict[str, Dict[str, Any]]:
    """Load the canonical construction material specifications."""
    return json.loads(CATALOG_PATH.read_text(encoding="utf-8"))


def run_assessment(
    payload: Dict[str, Any],
    detector: Any,
    predictor: Any,
) -> Dict[str, Any]:
    """Run vision detection (or metadata fallback) plus Scikit-learn valuation."""
    image_path = payload.get("image_path")
    annotated_path = payload.get("annotated_path")
    material_hint = payload.get("category") or None

    raw_virgin_price = payload.get("virgin_unit_price")
    virgin_unit_price = (
        float(raw_virgin_price) if raw_virgin_price not in (None, "") else None
    )

    if image_path and Path(image_path).exists():
        vision_result = detector.analyze_image(
            image_path=image_path,
            annotated_output_path=annotated_path,
            material_hint=material_hint,
        )
    else:
        chosen_cat = material_hint or "structural_steel"
        vision_result = {
            "engine_mode": "metadata_fallback",
            "yolo_weights_configured": False,
            "detected_category": chosen_cat,
            "detected_label": chosen_cat.replace("_", " ").title(),
            "detections": [],
            "surface_metrics": {
                "surface_wear_pct": float(payload.get("surface_wear_pct", 14.0)),
                "rust_or_damage_pct": float(payload.get("rust_or_damage_pct", 8.0)),
                "edge_density_pct": 6.2,
                "structural_integrity_score": 84.5,
                "sharpness_score": 80.0,
                "color_uniformity_score": 82.0,
            },
        }

    valuation = predictor.predict(
        category=vision_result["detected_category"],
        quantity=float(payload.get("quantity", 10)),
        virgin_unit_price=virgin_unit_price,
        age_years=float(payload.get("age_years", 2.0)),
        exposure_level=payload.get("exposure_level", "outdoor_tarped"),
        surface_metrics=vision_result["surface_metrics"],
        regional_demand_index=float(payload.get("regional_demand_index", 1.04)),
    )

    return {"vision": vision_result, "valuation": valuation}
