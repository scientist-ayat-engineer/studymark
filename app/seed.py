"""Demo accounts and a sample class so the app looks alive on first run."""
import secrets
from datetime import datetime, timedelta, timezone

from app import config, db
from app.security import hash_password
from app.services.model_service import get_service

CLASS = [("Ayesha K.", 6, 92, 7.5, 74), ("Bilal R.", 2, 58, 5, 48), ("Hira S.", 4, 81, 7, 66), ("Usman T.", 5, 76, 6.5, 61),
         ("Sana M.", 7, 95, 8, 82), ("Daniyal A.", 1.5, 52, 5.5, 45), ("Mahnoor F.", 4.5, 88, 7, 70), ("Zain H.", 3, 64, 6, 52)]
HISTORY = [(3, 70, 6, 55), (3.5, 72, 6.5, 55), (4, 75, 7, 58), (4.5, 78, 7, 60), (5, 80, 7, 60), (5.5, 84, 7.5, 62)]


def seed_demo() -> None:
    if not config.SEED_DEMO:
        return
    svc = get_service()
    for name, email, role in [("Demo Student", "student@demo.com", "student"), ("Demo Teacher", "teacher@demo.com", "teacher")]:
        if db.get_user_by_email(email):
            continue
        uid = db.create_user(name, email, hash_password("demo1234"), role)
        if role == "student":
            start = datetime.now(timezone.utc) - timedelta(weeks=len(HISTORY))
            for i, (h, a, s, p) in enumerate(HISTORY):
                r = svc.predict(h, a, s, p)
                db.add_prediction(uid, h, a, s, p, r["marks"], r["grade"], (start + timedelta(weeks=i + 1)).isoformat(timespec="seconds"))
            for title, done in [("Finish the regression chapter", True), ("Solve 20 practice questions", False), ("Revise formulas before Friday", False)]:
                db.set_goal_done(uid, db.add_goal(uid, title)["id"], done)
            db.set_week(uid, [2, 3, 1, 4, 2, 0, 3])
    if db.count_demo_students() == 0:
        for i, (name, h, a, s, p) in enumerate(CLASS, 1):
            uid = db.create_user(name, f"student{i}@class.demo", "!", "student", demo=True)  # "!" can never log in
            r = svc.predict(h, a, s, p)
            db.add_prediction(uid, h, a, s, p, r["marks"], r["grade"])
