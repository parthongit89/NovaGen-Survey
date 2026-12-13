"""SQLAlchemy ORM model for stored health survey submissions."""

from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, Float, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class SurveySubmission(Base):
    """Persists all 22 survey indicators, model prediction, and risk stratification."""

    __tablename__ = "survey_submissions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
        index=True,
    )

    # Physiological & Vitals (6)
    Age: Mapped[float] = mapped_column(Float, nullable=False)
    BMI: Mapped[float] = mapped_column(Float, nullable=False)
    Blood_Pressure: Mapped[float] = mapped_column(Float, nullable=False)
    Cholesterol: Mapped[float] = mapped_column(Float, nullable=False)
    Glucose_Level: Mapped[float] = mapped_column(Float, nullable=False)
    Heart_Rate: Mapped[float] = mapped_column(Float, nullable=False)

    # Lifestyle & Wellness (9)
    Sleep_Hours: Mapped[float] = mapped_column(Float, nullable=False)
    Exercise_Hours: Mapped[float] = mapped_column(Float, nullable=False)
    Water_Intake: Mapped[float] = mapped_column(Float, nullable=False)
    Stress_Level: Mapped[float] = mapped_column(Float, nullable=False)
    Smoking: Mapped[int] = mapped_column(Integer, nullable=False)
    Alcohol: Mapped[int] = mapped_column(Integer, nullable=False)
    Diet: Mapped[int] = mapped_column(Integer, nullable=False)
    MentalHealth: Mapped[int] = mapped_column(Integer, nullable=False)
    PhysicalActivity: Mapped[int] = mapped_column(Integer, nullable=False)

    # Medical History & One-Hot Flags (7)
    MedicalHistory: Mapped[int] = mapped_column(Integer, nullable=False)
    Allergies: Mapped[int] = mapped_column(Integer, nullable=False)
    Diet_Type__Vegan: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    Diet_Type__Vegetarian: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    Blood_Group_AB: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    Blood_Group_B: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    Blood_Group_O: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)

    # Model Inference Outputs
    prediction: Mapped[int] = mapped_column(Integer, nullable=False)
    prediction_label: Mapped[str] = mapped_column(String(32), nullable=False)
    risk_probability: Mapped[float] = mapped_column(Float, nullable=False)
    risk_tier: Mapped[str] = mapped_column(String(32), nullable=False)
