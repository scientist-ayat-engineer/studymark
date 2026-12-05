import os
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ON_VERCEL = bool(os.getenv("VERCEL"))

SECRET_KEY = os.getenv("SECRET_KEY", "dev-secret-change-me")
TOKEN_TTL_HOURS = int(os.getenv("TOKEN_TTL_HOURS", "72"))
SEED_DEMO = os.getenv("SEED_DEMO", "1") == "1"

# Vercel's filesystem is read-only except /tmp, so data there is not permanent.
DB_PATH = Path(os.getenv("DATABASE_PATH", "/tmp/studymark.db" if ON_VERCEL else str(ROOT / "data" / "studymark.db")))

GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")
GROQ_MODEL = os.getenv("GROQ_MODEL", "llama-3.1-8b-instant")
