"""Pydantic v2 schemas for strict validation of all 22 health survey indicators."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class SurveySubmitRequest(BaseModel):
    """Strict input validation for the 22 NovaGen clinical, lifestyle, and demographic indicators."""

    # Physiological & Vitals
    Age: float = Field(..., ge=0, le=120, description="Age in completed years")
    BMI: float = Field(..., ge=10, le=70, description="Body mass index (kg/m^2)")
    Blood_Pressure: float = Field(..., ge=20, le=260, description="Systolic blood pressure (mmHg)")
    Cholesterol: float = Field(..., ge=80, le=400, description="Total cholesterol (mg/dL)")
    Glucose_Level: float = Field(..., ge=40, le=400, description="Blood glucose level (mg/dL)")
    Heart_Rate: float = Field(..., ge=30, le=220, description="Resting heart rate (bpm)")

    # Lifestyle & Wellness
    Sleep_Hours: float = Field(..., ge=0, le=24, description="Average sleep hours per night")
    Exercise_Hours: float = Field(..., ge=0, le=40, description="Exercise hours per week")
    Water_Intake: float = Field(..., ge=0, le=20, description="Daily water intake (liters)")
    Stress_Level: float = Field(..., ge=0, le=12, description="Stress level score (0-12)")
    Smoking: int = Field(..., ge=0, le=2, description="Smoking status (0=Never, 1=Former/Prefer not to say, 2=Current)")
    Alcohol: int = Field(..., ge=0, le=2, description="Alcohol consumption (0=None, 1=Occasional/Prefer not to say, 2=Regular)")
    Diet: int = Field(..., ge=0, le=2, description="General diet quality (0=Poor, 1=Moderate, 2=Balanced)")
    MentalHealth: int = Field(..., ge=0, le=2, description="Mental well-being indicator (0=Good, 1=Neutral/Prefer not to say, 2=Needs support)")
    PhysicalActivity: int = Field(..., ge=0, le=2, description="Physical activity level (0=Low, 1=Moderate, 2=High)")

    # Medical History & One-Hot Flags
    MedicalHistory: int = Field(..., ge=0, le=2, description="Previous medical history (0=None, 1=Prefer not to say, 2=Prior condition)")
    Allergies: int = Field(..., ge=0, le=2, description="Known allergies (0=None, 1=Mild, 2=Severe/Multiple)")
    Diet_Type__Vegan: bool = Field(False, description="Vegan dietary preference")
    Diet_Type__Vegetarian: bool = Field(False, description="Vegetarian dietary preference")
    Blood_Group_AB: bool = Field(False, description="Blood group AB")
    Blood_Group_B: bool = Field(False, description="Blood group B")
    Blood_Group_O: bool = Field(False, description="Blood group O")


class SurveySubmitResponse(BaseModel):
    """Response returned after ML inference and NeonDB persistence."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: datetime
    prediction: int
    prediction_label: str
    risk_probability: float
    risk_percentage: float
    risk_tier: str
    clinical_eligibility: str


class SurveyRecordOut(BaseModel):
    """Serialized survey submission record for the research dashboard."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: datetime
    Age: float
    BMI: float
    Blood_Pressure: float
    Cholesterol: float
    Glucose_Level: float
    Heart_Rate: float
    Sleep_Hours: float
    Exercise_Hours: float
    Water_Intake: float
    Stress_Level: float
    Smoking: int
    Alcohol: int
    Diet: int
    MentalHealth: int
    PhysicalActivity: int
    MedicalHistory: int
    Allergies: int
    Diet_Type__Vegan: bool
    Diet_Type__Vegetarian: bool
    Blood_Group_AB: bool
    Blood_Group_B: bool
    Blood_Group_O: bool
    prediction: int
    prediction_label: str
    risk_probability: float
    risk_tier: str


class SurveyStatsSummary(BaseModel):
    """Aggregate population health statistics from NeonDB."""

    total_submissions: int
    healthy_count: int
    unhealthy_count: int
    healthy_rate: float
    avg_risk_probability: float
    tier_breakdown: dict[str, int]


class SurveyRecordsResponse(BaseModel):
    """Combined records list and summary statistics for GET /api/survey/records."""

    stats: SurveyStatsSummary
    records: list[SurveyRecordOut]
