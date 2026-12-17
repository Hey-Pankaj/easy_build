"""
CLI interface for the ReclaimBuild Python AI/ML engine.
Allows Node.js Express backend to invoke OpenCV/YOLO inspection & Scikit-learn
valuation directly without requiring a separately launched daemon.
"""

import argparse
import json
import sys

from detector import YOLOMaterialDetector
from pipeline import run_assessment
from price_predictor import RecoveryPricePredictor, train_and_save_model


def main() -> int:
    parser = argparse.ArgumentParser(description="ReclaimBuild AI Inference CLI")
    parser.add_argument(
        "--action",
        choices=["assess", "assess_batch", "metrics", "retrain"],
        required=True,
    )
    parser.add_argument("--payload", type=str, default="{}")
    args = parser.parse_args()

    if args.action == "retrain":
        print(json.dumps({"ok": True, "metrics": train_and_save_model()}))
        return 0

    predictor = RecoveryPricePredictor()
    if args.action == "metrics":
        print(json.dumps({"ok": True, "metrics": predictor.metrics}))
        return 0

    detector = YOLOMaterialDetector()
    parsed = json.loads(args.payload)

    if args.action == "assess_batch":
        results = [run_assessment(item, detector, predictor) for item in parsed]
        print(json.dumps({"ok": True, "results": results}))
        return 0

    result = run_assessment(parsed, detector, predictor)
    print(json.dumps({"ok": True, **result}))
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as exc:
        print(json.dumps({"ok": False, "error": str(exc)}), file=sys.stderr)
        sys.exit(1)
