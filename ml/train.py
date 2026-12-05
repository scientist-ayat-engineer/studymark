"""Train the advanced model: hours, attendance, sleep, previous marks -> marks."""
import csv
import json
from pathlib import Path

import joblib
import numpy as np
from sklearn.ensemble import RandomForestRegressor
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error, r2_score
from sklearn.model_selection import train_test_split

from ml.data import generate
from ml.features import FEATURES

ROOT = Path(__file__).resolve().parent.parent
MODEL_DIR = ROOT / "models"


def evaluate(model, X, y):
    pred = model.predict(X)
    return {
        "r2": round(float(r2_score(y, pred)), 4),
        "mae": round(float(mean_absolute_error(y, pred)), 3),
        "rmse": round(float(np.sqrt(np.mean((y - pred) ** 2))), 3),
    }


def train():
    raw, X, y = generate()
    X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, random_state=42)

    linear = LinearRegression().fit(X_tr, y_tr)
    forest = RandomForestRegressor(n_estimators=200, random_state=42).fit(X_tr, y_tr)

    MODEL_DIR.mkdir(exist_ok=True)
    joblib.dump(linear, MODEL_DIR / "model.pkl")

    meta = {
        "model": "LinearRegression",
        "features": list(FEATURES),
        "intercept": float(linear.intercept_),
        "coefficients": {f: float(c) for f, c in zip(FEATURES, linear.coef_)},
        "metrics": evaluate(linear, X_te, y_te),
        "comparison": {"linear_regression": evaluate(linear, X_te, y_te),
                       "random_forest": evaluate(forest, X_te, y_te)},
        "n_samples": int(len(y)), "n_train": int(len(y_tr)), "n_test": int(len(y_te)),
        "data_source": "synthetic (see ml/data.py)",
    }
    (MODEL_DIR / "metrics.json").write_text(json.dumps(meta, indent=2))

    with open(ROOT / "ml" / "dataset.csv", "w", newline="") as f:
        w = csv.writer(f)
        w.writerow([*FEATURES, "marks"])
        w.writerows([[*r, m] for r, m in zip(raw.tolist(), y.tolist())])

    print("Model trained and saved.", meta["metrics"])
    return meta


if __name__ == "__main__":
    train()
