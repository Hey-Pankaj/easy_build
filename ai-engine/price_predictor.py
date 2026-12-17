"""
Scikit-learn Recovery Value & Reusability Assessment Predictor.

Trains and persists a RandomForestRegressor pipeline on engineering-grounded
construction material recovery records, predicting recovery ratio, unit/total
market recovery value, confidence intervals, reusability score, and CO2 offset.
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any, Dict, List

import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

from detector import MATERIAL_SPECS

ARTIFACT_DIR = Path(__file__).parent / "model_artifacts"
MODEL_PATH = ARTIFACT_DIR / "recovery_price_model.joblib"
METRICS_PATH = ARTIFACT_DIR / "model_metrics.json"

CATEGORICAL_FEATURES = ["category", "exposure_level"]
NUMERIC_FEATURES = [
    "age_years",
    "surface_wear_pct",
    "rust_or_damage_pct",
    "structural_integrity_score",
    "regional_demand_index",
    "quantity_log",
]

EXPOSURE_PENALTY = {
    "indoor_covered": 0.0,
    "outdoor_tarped": 0.06,
    "outdoor_exposed": 0.14,
}

CATEGORY_RETENTION_BASE = {
    slug: spec.get("retention_base", 0.68) for slug, spec in MATERIAL_SPECS.items()
}


def generate_training_dataset(n_samples: int = 1800, seed: int = 42) -> pd.DataFrame:
    """Create a realistic engineering dataset modeling recovery value ratios."""
    rng = np.random.default_rng(seed)
    categories = list(MATERIAL_SPECS.keys())
    exposures = list(EXPOSURE_PENALTY.keys())

    rows: List[Dict[str, Any]] = []
    for _ in range(n_samples):
        cat = rng.choice(categories)
        exposure = rng.choice(exposures, p=[0.42, 0.36, 0.22])
        age_years = float(np.round(rng.uniform(0.1, 12.0), 2))
        wear = float(np.round(rng.uniform(2.0, 68.0), 1))
        rust = float(np.round(rng.uniform(1.0, 58.0), 1))
        integrity = float(
            np.clip(98.0 - wear * 0.43 - rust * 0.54 + rng.normal(0, 2.2), 20.0, 99.0)
        )
        demand = float(np.round(rng.uniform(0.75, 1.28), 2))
        quantity = float(np.round(rng.lognormal(mean=2.8, sigma=1.1), 1))
        quantity_log = float(np.log1p(quantity))

        # Ground-truth physical depreciation + demand + bulk discount curve
        base_ret = CATEGORY_RETENTION_BASE[cat]
        age_decay = np.exp(-0.048 * age_years)
        condition_factor = (integrity / 100.0) ** 1.15
        exposure_factor = 1.0 - EXPOSURE_PENALTY[exposure]
        demand_factor = 0.86 + (demand - 0.75) * 0.28
        bulk_bonus = 1.0 + min(0.05, quantity_log * 0.008)

        raw_ratio = (
            base_ret
            * age_decay
            * condition_factor
            * exposure_factor
            * demand_factor
            * bulk_bonus
            + rng.normal(0, 0.022)
        )
        recovery_ratio = float(np.clip(raw_ratio, 0.14, 0.88))

        rows.append(
            {
                "category": cat,
                "exposure_level": exposure,
                "age_years": age_years,
                "surface_wear_pct": wear,
                "rust_or_damage_pct": rust,
                "structural_integrity_score": round(integrity, 1),
                "regional_demand_index": demand,
                "quantity_log": round(quantity_log, 3),
                "recovery_ratio": round(recovery_ratio, 4),
            }
        )

    return pd.DataFrame(rows)


def train_and_save_model() -> Dict[str, Any]:
    """Train RandomForestRegressor pipeline, evaluate accuracy, and save artifacts."""
    ARTIFACT_DIR.mkdir(parents=True, exist_ok=True)
    df = generate_training_dataset()

    X = df[CATEGORICAL_FEATURES + NUMERIC_FEATURES]
    y = df["recovery_ratio"]

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42
    )

    preprocessor = ColumnTransformer(
        transformers=[
            ("cat", OneHotEncoder(handle_unknown="ignore"), CATEGORICAL_FEATURES),
            ("num", StandardScaler(), NUMERIC_FEATURES),
        ]
    )

    pipeline = Pipeline(
        steps=[
            ("preprocessor", preprocessor),
            (
                "regressor",
                RandomForestRegressor(
                    n_estimators=120,
                    max_depth=14,
                    min_samples_leaf=3,
                    random_state=42,
                    n_jobs=-1,
                ),
            ),
        ]
    )

    pipeline.fit(X_train, y_train)
    preds = pipeline.predict(X_test)

    r2 = float(r2_score(y_test, preds))
    mae = float(mean_absolute_error(y_test, preds))
    rmse = float(np.sqrt(mean_squared_error(y_test, preds)))

    # Extract readable feature importances
    ohe_names = list(
        pipeline.named_steps["preprocessor"]
        .named_transformers_["cat"]
        .get_feature_names_out(CATEGORICAL_FEATURES)
    )
    all_feature_names = ohe_names + NUMERIC_FEATURES
    importances = pipeline.named_steps["regressor"].feature_importances_

    grouped_importance: Dict[str, float] = {
        "Structural Integrity": 0.0,
        "Material Age": 0.0,
        "Surface Wear": 0.0,
        "Corrosion / Damage": 0.0,
        "Material Category": 0.0,
        "Storage Exposure": 0.0,
        "Regional Demand": 0.0,
        "Lot Volume": 0.0,
    }
    for name, imp in zip(all_feature_names, importances):
        if name.startswith("category_"):
            grouped_importance["Material Category"] += float(imp)
        elif name.startswith("exposure_level_"):
            grouped_importance["Storage Exposure"] += float(imp)
        elif name == "structural_integrity_score":
            grouped_importance["Structural Integrity"] += float(imp)
        elif name == "age_years":
            grouped_importance["Material Age"] += float(imp)
        elif name == "surface_wear_pct":
            grouped_importance["Surface Wear"] += float(imp)
        elif name == "rust_or_damage_pct":
            grouped_importance["Corrosion / Damage"] += float(imp)
        elif name == "regional_demand_index":
            grouped_importance["Regional Demand"] += float(imp)
        elif name == "quantity_log":
            grouped_importance["Lot Volume"] += float(imp)

    feature_importances = [
        {"feature": k, "importance": round(v * 100.0, 2)}
        for k, v in sorted(grouped_importance.items(), key=lambda x: x[1], reverse=True)
    ]

    metrics = {
        "model_type": "Scikit-learn RandomForestRegressor",
        "training_samples": int(len(X_train)),
        "validation_samples": int(len(X_test)),
        "r2_score": round(r2, 4),
        "mae_ratio": round(mae, 4),
        "rmse_ratio": round(rmse, 4),
        "feature_importances": feature_importances,
    }

    joblib.dump(pipeline, MODEL_PATH)
    METRICS_PATH.write_text(json.dumps(metrics, indent=2), encoding="utf-8")
    return metrics


class RecoveryPricePredictor:
    """Loads cached Scikit-learn model (training on demand if absent) and predicts recovery valuation."""

    def __init__(self) -> None:
        if not MODEL_PATH.exists() or not METRICS_PATH.exists():
            train_and_save_model()
        self.pipeline: Pipeline = joblib.load(MODEL_PATH)
        self.metrics: Dict[str, Any] = json.loads(METRICS_PATH.read_text(encoding="utf-8"))

    def predict(
        self,
        category: str,
        quantity: float,
        virgin_unit_price: Optional[float],
        age_years: float,
        exposure_level: str,
        surface_metrics: Dict[str, float],
        regional_demand_index: float = 1.04,
    ) -> Dict[str, Any]:
        spec = MATERIAL_SPECS.get(category, MATERIAL_SPECS["structural_steel"])
        base_unit_price = (
            float(virgin_unit_price)
            if virgin_unit_price and virgin_unit_price > 0
            else spec["virgin_unit_price"]
        )
        exposure = exposure_level if exposure_level in EXPOSURE_PENALTY else "outdoor_tarped"
        qty = max(1.0, float(quantity))

        row = pd.DataFrame(
            [
                {
                    "category": category if category in MATERIAL_SPECS else "structural_steel",
                    "exposure_level": exposure,
                    "age_years": float(age_years),
                    "surface_wear_pct": float(surface_metrics["surface_wear_pct"]),
                    "rust_or_damage_pct": float(surface_metrics["rust_or_damage_pct"]),
                    "structural_integrity_score": float(surface_metrics["structural_integrity_score"]),
                    "regional_demand_index": float(regional_demand_index),
                    "quantity_log": float(np.log1p(qty)),
                }
            ]
        )

        # Ensemble predictions across all trees for confidence interval
        X_transformed = self.pipeline.named_steps["preprocessor"].transform(row)
        forest = self.pipeline.named_steps["regressor"]
        tree_preds = np.array([tree.predict(X_transformed)[0] for tree in forest.estimators_])

        mean_ratio = float(np.clip(np.mean(tree_preds), 0.14, 0.88))
        low_ratio = float(np.clip(np.percentile(tree_preds, 15), 0.12, mean_ratio))
        high_ratio = float(np.clip(np.percentile(tree_preds, 85), mean_ratio, 0.91))

        unit_recovery_price = round(base_unit_price * mean_ratio, 2)
        total_recovery_value = round(unit_recovery_price * qty, 2)
        virgin_total_value = round(base_unit_price * qty, 2)
        buyer_savings_pct = round((1.0 - mean_ratio) * 100.0, 1)

        # Composite Reusability Score (0-100)
        integrity = float(surface_metrics["structural_integrity_score"])
        age_penalty = min(20.0, float(age_years) * 1.45)
        exp_penalty = EXPOSURE_PENALTY[exposure] * 50.0
        reusability_score = round(
            float(np.clip(integrity * 0.78 + mean_ratio * 28.0 - age_penalty - exp_penalty, 18.0, 98.0)),
            1,
        )

        if reusability_score >= 78.0:
            grade = "Grade A"
            grade_label = "Direct Structural Reuse"
            recommendation = (
                "High structural integrity. Approved for direct load-bearing or primary reuse "
                "on active sites with minimal cleaning."
            )
            co2_multiplier = 0.92
        elif reusability_score >= 58.0:
            grade = "Grade B"
            grade_label = "Secondary & Renovation Reuse"
            recommendation = (
                "Moderate surface wear detected. Recommended for non-critical framing, "
                "formwork, partitions, or secondary site works after surface prep."
            )
            co2_multiplier = 0.78
        elif reusability_score >= 38.0:
            grade = "Grade C"
            grade_label = "Material Recycling & Downcycling"
            recommendation = (
                "Significant degradation/wear. Route to certified metal smelting, crushed "
                "aggregate production, or industrial material reprocessing."
            )
            co2_multiplier = 0.52
        else:
            grade = "Recycle Only"
            grade_label = "Salvage / Controlled Disposal"
            recommendation = (
                "Not suitable for structural reuse. Recover scrap value only or route through "
                "regulated construction waste disposal."
            )
            co2_multiplier = 0.25

        co2_saved_kg = round(qty * spec["co2_kg_per_unit"] * co2_multiplier, 1)

        return {
            "reusability_score": reusability_score,
            "grade": grade,
            "grade_label": grade_label,
            "recommendation": recommendation,
            "predicted_recovery_ratio": round(mean_ratio, 3),
            "predicted_unit_price": unit_recovery_price,
            "predicted_total_value": total_recovery_value,
            "virgin_unit_price": round(base_unit_price, 2),
            "virgin_total_value": virgin_total_value,
            "buyer_savings_pct": buyer_savings_pct,
            "confidence_range_total": {
                "low": round(base_unit_price * low_ratio * qty, 2),
                "high": round(base_unit_price * high_ratio * qty, 2),
            },
            "co2_saved_kg": co2_saved_kg,
            "model_metadata": {
                "model_type": self.metrics["model_type"],
                "r2_score": self.metrics["r2_score"],
                "mae_ratio": self.metrics["mae_ratio"],
            },
        }
