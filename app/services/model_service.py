"""Inference from the trained linear model's coefficients (no scikit-learn needed at runtime)."""
import json
from functools import lru_cache
from pathlib import Path

from ml.features import FEATURES, SLEEP_CAP

META_PATH = Path(__file__).resolve().parent.parent.parent / "models" / "metrics.json"

GRADES = [(80, "A", "Excellent"), (70, "B", "Good"), (60, "C", "Fair"), (50, "D", "Needs work"), (0, "F", "At risk")]


def grade_for(marks: float):
    return next((g, v) for t, g, v in GRADES if marks >= t)


class ModelService:
    def __init__(self, path: Path = META_PATH) -> None:
        if not path.exists():
            raise RuntimeError("models/metrics.json not found. Run: python -m ml.train")
        self.meta = json.loads(path.read_text())
        self.intercept = self.meta["intercept"]
        self.coef = self.meta["coefficients"]

    def predict(self, hours: float, attendance: float, sleep: float, previous: float) -> dict:
        values = {"hours": hours, "attendance": attendance, "sleep": min(sleep, SLEEP_CAP), "previous": previous}
        parts = [(name, self.coef[name] * values[name]) for name in FEATURES]
        marks = round(min(max(self.intercept + sum(v for _, v in parts), 0), 100), 1)
        grade, verdict = grade_for(marks)
        return {"marks": marks, "grade": grade, "verdict": verdict,
                "contributions": [{"name": n, "value": round(v, 2)} for n, v in parts]}


@lru_cache(maxsize=1)
def get_service() -> ModelService:
    return ModelService()
