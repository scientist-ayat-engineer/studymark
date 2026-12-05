"""Original single-feature model (study hours -> marks), kept for reference."""
from pathlib import Path

import joblib
import numpy as np
from sklearn.linear_model import LinearRegression

MODEL_DIR = Path(__file__).resolve().parent.parent / "models"

X = np.array([[1], [2], [3], [4], [5], [6], [7], [8]])
Y = np.array([20, 30, 40, 50, 60, 70, 80, 90])

model = LinearRegression()
model.fit(X, Y)

MODEL_DIR.mkdir(exist_ok=True)
joblib.dump(model, MODEL_DIR / "model_simple.pkl")
print("Model trained and saved successfully.")
print("Prediction marks for 5 study hours:", model.predict([[5]])[0])
