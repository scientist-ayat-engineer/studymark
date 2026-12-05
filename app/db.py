"""SQLite data layer (standard library only)."""
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone

from app import config

SCHEMA = """
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL, role TEXT NOT NULL CHECK (role IN ('student','teacher')),
  demo INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS predictions (
  id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  hours REAL NOT NULL, attendance REAL NOT NULL, sleep REAL NOT NULL, previous REAL NOT NULL,
  marks REAL NOT NULL, grade TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS goals (
  id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL, done INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS week_plan (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, day INTEGER NOT NULL, hours REAL NOT NULL,
  PRIMARY KEY (user_id, day));
"""


def now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


@contextmanager
def connect():
    config.DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(config.DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def init_db() -> None:
    with connect() as c:
        c.executescript(SCHEMA)


def _one(c, sql, args=()):
    row = c.execute(sql, args).fetchone()
    return dict(row) if row else None


# users
def create_user(name, email, password_hash, role, demo=False) -> int:
    with connect() as c:
        return c.execute("INSERT INTO users (name,email,password_hash,role,demo,created_at) VALUES (?,?,?,?,?,?)",
                         (name, email.lower(), password_hash, role, int(demo), now())).lastrowid


def get_user(user_id):
    with connect() as c:
        return _one(c, "SELECT * FROM users WHERE id=?", (user_id,))


def get_user_by_email(email):
    with connect() as c:
        return _one(c, "SELECT * FROM users WHERE email=?", (email.lower(),))


def count_demo_students() -> int:
    with connect() as c:
        return c.execute("SELECT COUNT(*) FROM users WHERE demo=1").fetchone()[0]


# predictions
def add_prediction(user_id, hours, attendance, sleep, previous, marks, grade, created_at=None) -> dict:
    with connect() as c:
        pid = c.execute("INSERT INTO predictions (user_id,hours,attendance,sleep,previous,marks,grade,created_at) VALUES (?,?,?,?,?,?,?,?)",
                        (user_id, hours, attendance, sleep, previous, marks, grade, created_at or now())).lastrowid
        return _one(c, "SELECT * FROM predictions WHERE id=?", (pid,))


def list_predictions(user_id):
    with connect() as c:
        return [dict(r) for r in c.execute("SELECT * FROM predictions WHERE user_id=? ORDER BY id", (user_id,))]


def class_overview():
    sql = """SELECT u.id, u.name, p.hours, p.attendance, p.sleep, p.previous, p.marks
             FROM users u JOIN predictions p ON p.id = (SELECT id FROM predictions WHERE user_id=u.id ORDER BY id DESC LIMIT 1)
             WHERE u.role='student' ORDER BY u.name"""
    with connect() as c:
        return [dict(r) for r in c.execute(sql)]


# goals
def list_goals(user_id):
    with connect() as c:
        return [dict(r) for r in c.execute("SELECT id,title,done FROM goals WHERE user_id=? ORDER BY id", (user_id,))]


def add_goal(user_id, title) -> dict:
    with connect() as c:
        gid = c.execute("INSERT INTO goals (user_id,title) VALUES (?,?)", (user_id, title)).lastrowid
        return _one(c, "SELECT id,title,done FROM goals WHERE id=?", (gid,))


def set_goal_done(user_id, goal_id, done) -> bool:
    with connect() as c:
        return c.execute("UPDATE goals SET done=? WHERE id=? AND user_id=?", (int(done), goal_id, user_id)).rowcount > 0


def delete_goal(user_id, goal_id) -> bool:
    with connect() as c:
        return c.execute("DELETE FROM goals WHERE id=? AND user_id=?", (goal_id, user_id)).rowcount > 0


# weekly plan
def get_week(user_id):
    with connect() as c:
        days = {r["day"]: r["hours"] for r in c.execute("SELECT day,hours FROM week_plan WHERE user_id=?", (user_id,))}
    return [days.get(i, 0.0) for i in range(7)]


def set_week(user_id, hours) -> None:
    with connect() as c:
        c.executemany("INSERT INTO week_plan (user_id,day,hours) VALUES (?,?,?) ON CONFLICT(user_id,day) DO UPDATE SET hours=excluded.hours",
                      [(user_id, i, h) for i, h in enumerate(hours)])
