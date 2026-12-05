from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app import db
from app.routers import admin, auth, coach, planner, predictions
from app.seed import seed_demo

ROOT = Path(__file__).resolve().parent.parent

db.init_db()
seed_demo()

app = FastAPI(
    title="StudyMark API",
    description="Predict marks from study hours, attendance, sleep and previous marks; plan study time; teacher overview.",
    version="2.0.0",
    docs_url="/api/docs",
    openapi_url="/api/openapi.json",
)
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

for module in (auth, predictions, planner, admin, coach):
    app.include_router(module.router)


@app.get("/api/health", tags=["system"])
def health():
    return {"status": "ok"}


# Local and Docker: serve the frontend. On Vercel the CDN serves /public instead.
public = ROOT / "public"
if public.exists():
    app.mount("/", StaticFiles(directory=public, html=True), name="public")
