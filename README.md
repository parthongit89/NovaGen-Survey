# NovaGen Survey Hub

Predictive population health survey platform for **NovaGen Research Labs**, classifying individuals as **Healthy (0)** or **Unhealthy (1)** from 22 clinical, lifestyle, and demographic indicators.

## Architecture
- **Frontend**: Plain HTML5, Tailwind CSS, Vanilla JavaScript (ES6+) — Landing page (`/`), Multi-step Health & Lifestyle Assessment with Real-Time Risk Score Result Card (`/survey`), and Research Dashboard (`/dashboard`).
- **Backend**: FastAPI + Pydantic v2 strict validation + SQLAlchemy + Uvicorn.
- **Database**: NeonDB Serverless PostgreSQL (`survey_submissions` table via `DATABASE_URL`).
- **ML Model**: Tuned `XGBClassifier` (`n_estimators=200`, `max_depth=7`, `learning_rate=0.1`, `subsample=0.8`) trained on 9,549 cleaned records (95% test accuracy on 1,910 test samples; 0.95 macro/weighted F1).

## API Endpoints
- `GET /health` — Service health & model readiness check.
- `POST /api/survey/submit` — Validates 22 survey fields, runs XGBoost inference (`predict` + `predict_proba`), saves inputs + prediction + risk tier into NeonDB, and returns the result JSON.
- `GET /api/survey/records` — Fetches stored survey submissions and summary statistics from NeonDB.

## Local Development
```bash
pip install -r requirements.txt
export DATABASE_URL="postgresql://user:password@host/neondb?sslmode=require"
uvicorn app.main:app --reload
```

## Render Deployment
- **Build Command**: `pip install -r requirements.txt`
- **Start Command**: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- **Environment Variable**: `DATABASE_URL` (NeonDB PostgreSQL connection string with `?sslmode=require`)
