"""Automated verification tests for NovaGen Survey Hub API, schema, DB, and ML model."""

import os

import pytest
from fastapi.testclient import TestClient

os.environ.setdefault("DATABASE_URL", "sqlite:///./test_novagen.db")

from app.database import Base, engine  # noqa: E402
from app.main import app  # noqa: E402
from app.ml_service import FEATURE_ORDER, ml_service  # noqa: E402
from app.models import SurveySubmission  # noqa: E402

SAMPLE_PAYLOAD = {
    "Age": 34,
    "BMI": 24.5,
    "Blood_Pressure": 118,
    "Cholesterol": 195,
    "Glucose_Level": 98,
    "Heart_Rate": 70,
    "Sleep_Hours": 7.5,
    "Exercise_Hours": 3.0,
    "Water_Intake": 3.5,
    "Stress_Level": 3,
    "Smoking": 0,
    "Alcohol": 0,
    "Diet": 2,
    "MentalHealth": 0,
    "PhysicalActivity": 2,
    "MedicalHistory": 0,
    "Allergies": 0,
    "Diet_Type__Vegan": False,
    "Diet_Type__Vegetarian": True,
    "Blood_Group_AB": False,
    "Blood_Group_B": False,
    "Blood_Group_O": True,
}


@pytest.fixture(autouse=True)
def setup_test_db():
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)


def test_model_loads_and_has_22_features():
    ml_service.load()
    assert ml_service.is_loaded
    assert len(FEATURE_ORDER) == 22


def test_health_endpoint():
    with TestClient(app) as client:
        res = client.get("/health")
        assert res.status_code == 200
        body = res.json()
        assert body["status"] == "ok"
        assert body["model_loaded"] is True


def test_survey_submit_and_records_flow():
    with TestClient(app) as client:
        submit_res = client.post("/api/survey/submit", json=SAMPLE_PAYLOAD)
        assert submit_res.status_code == 201
        data = submit_res.json()
        assert data["prediction"] in (0, 1)
        assert data["prediction_label"] in ("Healthy", "Unhealthy")
        assert 0.0 <= data["risk_probability"] <= 1.0
        assert data["risk_tier"] in ("Low Risk", "Moderate Risk", "High Risk")

        records_res = client.get("/api/survey/records")
        assert records_res.status_code == 200
        records_body = records_res.json()
        assert records_body["stats"]["total_submissions"] >= 1
        assert len(records_body["records"]) >= 1
        assert records_body["records"][0]["Age"] == 34


def test_schema_validation_rejects_out_of_range():
    bad_payload = {**SAMPLE_PAYLOAD, "Age": 250}
    with TestClient(app) as client:
        res = client.post("/api/survey/submit", json=bad_payload)
        assert res.status_code == 422


def test_sqlalchemy_model_columns():
    cols = set(SurveySubmission.__table__.columns.keys())
    for feature in FEATURE_ORDER:
        assert feature in cols
    assert {"prediction", "prediction_label", "risk_probability", "risk_tier"}.issubset(cols)
