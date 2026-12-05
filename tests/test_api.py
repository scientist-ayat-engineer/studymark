from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)
PAYLOAD = {"hours": 5, "attendance": 80, "sleep": 7, "previous": 60}


def signup(email, role="student"):
    r = client.post("/api/auth/signup", json={"name": "Test User", "email": email, "password": "secret123", "role": role})
    assert r.status_code == 201
    return {"Authorization": "Bearer " + r.json()["token"]}


def test_health():
    assert client.get("/api/health").json() == {"status": "ok"}


def test_predict_is_public_and_validated():
    assert client.post("/api/predict", json=PAYLOAD).status_code == 200
    assert client.post("/api/predict", json={**PAYLOAD, "hours": 40}).status_code == 422


def test_signup_login_and_duplicate_email():
    signup("api1@example.com")
    assert client.post("/api/auth/signup", json={"name": "Dup", "email": "api1@example.com", "password": "secret123"}).status_code == 409
    assert client.post("/api/auth/login", json={"email": "api1@example.com", "password": "bad"}).status_code == 401
    assert client.post("/api/auth/login", json={"email": "api1@example.com", "password": "secret123"}).status_code == 200


def test_history_requires_login_and_saves():
    assert client.get("/api/predictions").status_code == 401
    h = signup("api2@example.com")
    assert client.post("/api/predictions", json=PAYLOAD, headers=h).status_code == 201
    assert len(client.get("/api/predictions", headers=h).json()) == 1


def test_goals_and_week():
    h = signup("api3@example.com")
    gid = client.post("/api/goals", json={"title": "Revise"}, headers=h).json()["id"]
    assert client.patch(f"/api/goals/{gid}", json={"done": True}, headers=h).status_code == 200
    assert client.get("/api/goals", headers=h).json()[0]["done"] is True
    assert client.delete(f"/api/goals/{gid}", headers=h).status_code == 204
    assert client.put("/api/week", json={"hours": [1, 2, 3, 4, 5, 6, 7]}, headers=h).status_code == 200
    assert client.get("/api/week", headers=h).json()["hours"][6] == 7


def test_teacher_panel_is_teachers_only():
    student, teacher = signup("api4@example.com"), signup("api5@example.com", "teacher")
    client.post("/api/predictions", json=PAYLOAD, headers=student)
    assert client.get("/api/admin/students", headers=student).status_code == 403
    assert client.get("/api/admin/students", headers=teacher).status_code == 200


def test_coach_falls_back_to_rules():
    r = client.post("/api/coach", json={"question": "How is my attendance?", "features": PAYLOAD})
    assert r.status_code == 200 and r.json()["source"] == "rules"
