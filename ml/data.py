"""Synthetic dataset generator for the advanced marks model."""
import numpy as np

from ml.features import FEATURES, SLEEP_CAP, TRUE


def generate(n: int = 600, seed: int = 42):
    rng = np.random.default_rng(seed)
    raw = np.column_stack([
        rng.uniform(0, 12, n).round(1),    # study hours per day
        rng.uniform(40, 100, n).round(0),  # attendance %
        rng.uniform(4, 10, n).round(1),    # sleep hours
        rng.uniform(20, 95, n).round(0),   # previous marks
    ])
    X = raw.copy()
    X[:, 2] = np.minimum(X[:, 2], SLEEP_CAP)
    weights = np.array([TRUE[f] for f in FEATURES])
    y = TRUE["intercept"] + X @ weights + rng.normal(0, 3, n)
    return raw, X, np.clip(y, 0, 100).round(1)
