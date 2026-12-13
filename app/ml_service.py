"""ML inference service wrapping the tuned NovaGen XGBClassifier model."""

from pathlib import Path
from typing import Any

import joblib
import pandas as pd

from app.schemas import SurveySubmitRequest

FEATURE_ORDER: list[str] = [
    "Age",
    "BMI",
    "Blood_Pressure",
    "Cholesterol",
    "Glucose_Level",
    "Heart_Rate",
    "Sleep_Hours",
    "Exercise_Hours",
    "Water_Intake",
    "Stress_Level",
    "Smoking",
    "Alcohol",
    "Diet",
    "MentalHealth",
    "PhysicalActivity",
    "MedicalHistory",
    "Allergies",
    "Diet_Type__Vegan",
    "Diet_Type__Vegetarian",
    "Blood_Group_AB",
    "Blood_Group_B",
    "Blood_Group_O",
]

DEFAULT_MODEL_PATH = Path(__file__).resolve().parent.parent / "model" / "novagen_xgb_model.pkl"


def classify_risk_tier(probability: float) -> str:
    """Map unhealthy probability [0, 1] into clinical risk stratification tiers."""
    if probability < 0.35:
        return "Low Risk"
    if probability < 0.70:
        return "Moderate Risk"
    return "High Risk"


def clinical_eligibility_status(prediction: int, risk_tier: str) -> str:
    """Determine clinical trial eligibility screening guidance."""
    if prediction == 0 and risk_tier == "Low Risk":
        return "Eligible — Baseline Healthy Cohort"
    if prediction == 0:
        return "Eligible — Monitor Preventive Indicators"
    return "Flagged — Clinical Follow-up Recommended"


class NovaGenMLService:
    """Loads the exported XGBClassifier .pkl and runs deterministic 22-feature inference."""

    def __init__(self, model_path: Path = DEFAULT_MODEL_PATH) -> None:
        self.model_path = model_path
        self._model: Any = None

    def load(self) -> None:
        if not self.model_path.exists():
            raise FileNotFoundError(f"Model artifact not found at {self.model_path}")
        self._model = joblib.load(self.model_path)

    @property
    def is_loaded(self) -> bool:
        return self._model is not None

    def predict(self, payload: SurveySubmitRequest) -> dict[str, Any]:
        if self._model is None:
            self.load()

        data = payload.model_dump()
        row = {col: data[col] for col in FEATURE_ORDER}
        df = pd.DataFrame([row], columns=FEATURE_ORDER)

        pred = int(self._model.predict(df)[0])
        proba = float(self._model.predict_proba(df)[0][1])
        label = "Healthy" if pred == 0 else "Unhealthy"
        tier = classify_risk_tier(proba)
        eligibility = clinical_eligibility_status(pred, tier)

        return {
            "prediction": pred,
            "prediction_label": label,
            "risk_probability": round(proba, 4),
            "risk_percentage": round(proba * 100, 1),
            "risk_tier": tier,
            "clinical_eligibility": eligibility,
        }


ml_service = NovaGenMLService()
