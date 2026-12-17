"""Train and persist the Scikit-learn construction material recovery model."""

import json
from price_predictor import train_and_save_model

if __name__ == "__main__":
    metrics = train_and_save_model()
    print(json.dumps({"status": "trained", "metrics": metrics}, indent=2))
