"""
Optional persistent Flask AI/ML microservice for low-latency OpenCV/YOLO + Scikit-learn inference.
Express backend automatically uses this service when running, or falls back to cli_predict.py.
"""

import os
from flask import Flask, jsonify, request

from detector import YOLOMaterialDetector
from pipeline import run_assessment
from price_predictor import RecoveryPricePredictor, train_and_save_model

app = Flask(__name__)
detector = YOLOMaterialDetector()
predictor = RecoveryPricePredictor()


@app.get("/health")
def health():
    return jsonify(
        {
            "status": "healthy",
            "engine_mode": detector.engine_mode,
            "model_r2": predictor.metrics.get("r2_score"),
        }
    )


@app.get("/metrics")
def metrics():
    return jsonify({"ok": True, "metrics": predictor.metrics, "engine_mode": detector.engine_mode})


@app.post("/retrain")
def retrain():
    global predictor
    new_metrics = train_and_save_model()
    predictor = RecoveryPricePredictor()
    return jsonify({"ok": True, "metrics": new_metrics})


@app.post("/assess")
def assess():
    data = request.get_json(force=True) or {}
    result = run_assessment(data, detector, predictor)
    return jsonify({"ok": True, **result})


@app.post("/assess_batch")
def assess_batch():
    items = request.get_json(force=True) or []
    results = [run_assessment(item, detector, predictor) for item in items]
    return jsonify({"ok": True, "results": results})


if __name__ == "__main__":
    port = int(os.environ.get("AI_SERVICE_PORT", 5001))
    app.run(host="127.0.0.1", port=port)
