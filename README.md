<div align="center">

# 📚 StudyMark

### Predict, plan and improve your marks, with a teacher dashboard for the whole class

![Python](https://img.shields.io/badge/Python-3.11-3776AB?style=for-the-badge&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![scikit-learn](https://img.shields.io/badge/scikit--learn-F7931E?style=for-the-badge&logo=scikitlearn&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-003B57?style=for-the-badge&logo=sqlite&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-000000?style=for-the-badge&logo=threedotjs&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)
![Groq](https://img.shields.io/badge/Groq-F55036?style=for-the-badge)

![CI](https://img.shields.io/badge/CI-GitHub_Actions-2088FF?style=flat-square&logo=githubactions&logoColor=white)
![Tests](https://img.shields.io/badge/tests-pytest-0A9EDC?style=flat-square&logo=pytest&logoColor=white)
![Model R²](https://img.shields.io/badge/model_R%C2%B2-0.96-brightgreen?style=flat-square)
![License](https://img.shields.io/badge/license-MIT-green?style=flat-square)
![PRs Welcome](https://img.shields.io/badge/PRs-welcome-ff69b4?style=flat-square)

**[🌐 Live demo](https://your-app.vercel.app)** · **[📖 API docs](https://your-app.vercel.app/api/docs)** · **[🏗️ Architecture](docs/ARCHITECTURE.md)**

</div>

---

## ✨ Features

| Area | What you get |
|------|--------------|
| 🎯 **Prediction** | Marks from study hours, attendance, sleep and previous marks, with each factor's contribution |
| 🧪 **What-if simulator** | Change a factor and see the effect on your marks instantly |
| 📊 **Dashboard** | Animated score ring, KPI cards, prediction history chart, factor breakdown, insights |
| 🗓️ **Study planner** | Goals tracker and weekly study-hours plan, saved to your account |
| 🧑‍🏫 **Teacher panel** | Class table with At risk / Watch / On track status and a marks distribution |
| 🤖 **Study coach** | Chat advice powered by Groq, with rule-based fallback when no key is set |
| 🔐 **Accounts** | Signup, login, student and teacher roles, signed expiring tokens |
| 🌍 **Experience** | Dark and light theme, English and Urdu (RTL), 3D hero, glass UI, PDF report and share card |

## 🏗️ Architecture

```mermaid
flowchart LR
    U[Browser] --> FE[Frontend public/]
    FE -->|JSON + Bearer token| API[FastAPI]
    API --> MS[Model service]
    API --> DB[(SQLite)]
    API -.optional.-> G[Groq LLM]
    T[ml/train.py] --> M[models/metrics.json] --> MS
```

More diagrams (sequence, data model, deployment) are in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## 🗂️ Project structure

```
studymark/
├── app/
│   ├── main.py              # FastAPI app, routers, static files
│   ├── config.py            # environment settings
│   ├── db.py                # SQLite data layer
│   ├── security.py          # password hashing, signed tokens
│   ├── deps.py              # auth dependencies (current user, teacher only)
│   ├── schemas.py           # Pydantic models and validation
│   ├── seed.py              # demo accounts and sample class
│   ├── routers/             # auth, predictions, planner, admin, coach
│   └── services/            # model_service.py, coach.py
├── ml/
│   ├── features.py          # shared feature definition
│   ├── data.py              # synthetic dataset generator
│   ├── train.py             # trains and compares models
│   ├── train_simple.py      # original 1-feature model
│   └── dataset.csv          # generated training data
├── models/                  # model.pkl, metrics.json
├── public/                  # frontend (index.html, css/, js/)
├── api/index.py             # Vercel entrypoint
├── tests/                   # pytest suite
├── docs/ARCHITECTURE.md
├── Dockerfile · docker-compose.yml · vercel.json
└── requirements*.txt
```
## 🐳 Docker proof  C:\Users\Computer link\Downloads\studymark\studymark\docs\docker_screenshots\docker-build.png

| Build | Images | Running container |
|-------|--------|-------------------|
| ![Docker build](docs\docker_screenshots\docker-build.png) | ![Docker images](docs/docker_screenshots/docker-images.png) | ![Containers](docs/docker_screenshots/docker-containers.png) |

## 🚀 Quick start

### Run locally

```bash
git clone https://github.com/scientistayat-engineer/studymark.git
cd studymark
python -m venv .venv && source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt -r requirements-train.txt
python -m ml.train
uvicorn app.main:app --reload
```

Open http://localhost:8000

### Run with Docker

```bash
docker compose up --build
```

Open http://localhost:8000. Data is stored in the `studymark-data` volume, so it survives restarts.

### Demo accounts

| Role | Email | Password |
|------|-------|----------|
| Student | `student@demo.com` | `demo1234` |
| Teacher | `teacher@demo.com` | `demo1234` |

Set `SEED_DEMO=0` to turn demo data off.

## ⚙️ Configuration

| Variable | Default | Purpose |
|----------|---------|---------|
| `SECRET_KEY` | `dev-secret-change-me` | Signs login tokens. **Change it in production.** |
| `TOKEN_TTL_HOURS` | `72` | Token lifetime |
| `DATABASE_PATH` | `data/studymark.db` | SQLite file (`/tmp` on Vercel) |
| `SEED_DEMO` | `1` | Create demo accounts and a sample class |
| `GROQ_API_KEY` | empty | Enables the Groq study coach |
| `GROQ_MODEL` | `llama-3.1-8b-instant` | Model used by the coach |

## 🔌 API

Interactive docs are at `/api/docs`.

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/health` | none | Service status |
| GET | `/api/model` | none | Coefficients, metrics, comparison |
| POST | `/api/predict` | none | Predict marks, grade and contributions |
| POST | `/api/auth/signup` · `/api/auth/login` | none | Create account, log in |
| GET | `/api/auth/me` | token | Current user |
| GET · POST | `/api/predictions` | token | Prediction history, save a prediction |
| GET · POST · PATCH · DELETE | `/api/goals` | token | Goals tracker |
| GET · PUT | `/api/week` | token | Weekly study hours |
| GET | `/api/admin/students` | teacher | Class overview |
| POST | `/api/coach` | none | Study coach reply |

```bash
curl -X POST http://localhost:8000/api/predict \
  -H "Content-Type: application/json" \
  -d '{"hours": 5, "attendance": 80, "sleep": 7, "previous": 60}'
```

## 🧠 The model

Linear Regression on four inputs, with sleep counted up to 8 hours. A Random Forest is trained alongside it for comparison.

| Model | R² | MAE | RMSE |
|-------|----|-----|------|
| **Linear Regression** (used) | 0.962 | 2.19 | 2.72 |
| Random Forest | 0.929 | 3.00 | 3.72 |

Metrics are measured on a 20% hold-out split of 600 samples.

> ⚠️ **The training data is synthetic.** `ml/data.py` generates it from a known formula plus noise, so the scores show that the pipeline works, not that the model predicts real students. Replace `ml/dataset.csv` with real records and retrain (`python -m ml.train`) before relying on the output. The original 1-feature model is kept in `ml/train_simple.py`.

## ☁️ Deployment

**Docker (recommended for data you want to keep):** `docker compose up --build`, or build the image and run it on any host that supports containers. Mount a volume at `/data`.

**Vercel:**
1. Commit `models/metrics.json` (already included).
2. Import the repo on [vercel.com](https://vercel.com/new) and add `SECRET_KEY` (and optionally `GROQ_API_KEY`) as environment variables.
3. Deploy. `vercel.json` routes `/api/*` to the FastAPI function and serves `public/` from the CDN.

> On Vercel the SQLite file lives in `/tmp`, which is not permanent: accounts and history reset when the function restarts. Use Docker, or swap `app/db.py` for a hosted database, when you need persistence.

## 🧪 Tests

```bash
pip install -r requirements-dev.txt
pytest
```

Covers password hashing and tokens, the model service, the database layer and the API endpoints (auth, history, goals, teacher-only access, coach fallback).

## 🗺️ Roadmap

- [ ] Train on real student data
- [ ] Hosted database for Vercel
- [ ] Email reminders for goals
- [ ] More languages

## 👩‍💻 Author

**Anushay Ayat** · [GitHub](https://github.com/scientistayat-engineer) · [LinkedIn](https://www.linkedin.com/in/anushay-ayat-adnan-7732663a7)

## 📄 License

MIT. See [LICENSE](LICENSE).
