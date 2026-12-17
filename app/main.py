"""FastAPI application for NovaGen Survey Hub."""

from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import Depends, FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database import Base, engine, get_db
from app.ml_service import ml_service
from app.models import SurveySubmission
from app.schemas import (
    SurveyRecordOut,
    SurveyRecordsResponse,
    SurveyStatsSummary,
    SurveySubmitRequest,
    SurveySubmitResponse,
)

BASE_DIR = Path(__file__).resolve().parent.parent
STATIC_DIR = BASE_DIR / "static"


@asynccontextmanager
async def lifespan(_: FastAPI):
    """Initialize database tables and load the XGBoost model on startup."""
    Base.metadata.create_all(bind=engine)
    ml_service.load()
    yield


app = FastAPI(
    title="NovaGen Survey Hub API",
    description="Population health predictive survey platform powered by XGBoost and NeonDB.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

if STATIC_DIR.exists():
    app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")


@app.get("/health")
def health_check() -> dict[str, object]:
    """Service health endpoint for Render and CI verification."""
    return {
        "status": "ok",
        "model_loaded": ml_service.is_loaded,
        "database_dialect": engine.dialect.name,
    }


@app.post("/api/survey/submit", response_model=SurveySubmitResponse, status_code=201)
def submit_survey(
    payload: SurveySubmitRequest,
    db: Session = Depends(get_db),
) -> SurveySubmitResponse:
    """Validate 22 health indicators, run XGBoost inference, and store in NeonDB."""
    result = ml_service.predict(payload)

    record = SurveySubmission(
        **payload.model_dump(),
        prediction=result["prediction"],
        prediction_label=result["prediction_label"],
        risk_probability=result["risk_probability"],
        risk_tier=result["risk_tier"],
    )
    db.add(record)
    db.commit()
    db.refresh(record)

    return SurveySubmitResponse(
        id=record.id,
        created_at=record.created_at,
        prediction=record.prediction,
        prediction_label=record.prediction_label,
        risk_probability=record.risk_probability,
        risk_percentage=result["risk_percentage"],
        risk_tier=record.risk_tier,
        clinical_eligibility=result["clinical_eligibility"],
    )


@app.get("/api/survey/records", response_model=SurveyRecordsResponse)
def get_survey_records(
    limit: int = Query(50, ge=1, le=500),
    offset: int = Query(0, ge=0),
    risk_tier: str | None = Query(None, description="Optional filter: Low Risk, Moderate Risk, High Risk"),
    db: Session = Depends(get_db),
) -> SurveyRecordsResponse:
    """Fetch stored survey submissions and aggregate population statistics."""
    total_submissions = db.query(func.count(SurveySubmission.id)).scalar() or 0
    healthy_count = (
        db.query(func.count(SurveySubmission.id))
        .filter(SurveySubmission.prediction == 0)
        .scalar()
        or 0
    )
    unhealthy_count = total_submissions - healthy_count
    avg_prob = db.query(func.avg(SurveySubmission.risk_probability)).scalar() or 0.0

    tier_rows = (
        db.query(SurveySubmission.risk_tier, func.count(SurveySubmission.id))
        .group_by(SurveySubmission.risk_tier)
        .all()
    )
    tier_breakdown = {"Low Risk": 0, "Moderate Risk": 0, "High Risk": 0}
    for tier_name, count in tier_rows:
        tier_breakdown[tier_name] = int(count)

    query = db.query(SurveySubmission)
    if risk_tier:
        query = query.filter(SurveySubmission.risk_tier == risk_tier)

    records = (
        query.order_by(SurveySubmission.created_at.desc(), SurveySubmission.id.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )

    healthy_rate = round((healthy_count / total_submissions) * 100, 1) if total_submissions else 0.0

    return SurveyRecordsResponse(
        stats=SurveyStatsSummary(
            total_submissions=int(total_submissions),
            healthy_count=int(healthy_count),
            unhealthy_count=int(unhealthy_count),
            healthy_rate=healthy_rate,
            avg_risk_probability=round(float(avg_prob), 4),
            tier_breakdown=tier_breakdown,
        ),
        records=[SurveyRecordOut.model_validate(r) for r in records],
    )


@app.get("/")
def serve_home() -> FileResponse:
    return FileResponse(STATIC_DIR / "index.html")


@app.get("/survey")
def serve_survey() -> FileResponse:
    return FileResponse(STATIC_DIR / "survey.html")


@app.get("/model-insights")
def serve_model_insights() -> FileResponse:
    return FileResponse(STATIC_DIR / "model-insights.html")


@app.get("/dashboard")
def serve_dashboard() -> FileResponse:
    return FileResponse(STATIC_DIR / "model-insights.html")
