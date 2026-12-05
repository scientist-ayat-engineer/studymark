from app import db


def setup_module():
    db.init_db()


def test_user_and_prediction_flow():
    uid = db.create_user("Ali", "ali@example.com", "hash", "student")
    assert db.get_user_by_email("ALI@example.com")["id"] == uid
    db.add_prediction(uid, 5, 80, 7, 60, 63.0, "C")
    db.add_prediction(uid, 6, 82, 7, 60, 66.0, "C")
    assert [p["marks"] for p in db.list_predictions(uid)] == [63.0, 66.0]
    assert db.class_overview()[0]["marks"] == 66.0


def test_goals_belong_to_their_owner():
    a = db.create_user("A", "a@example.com", "h", "student")
    b = db.create_user("B", "b@example.com", "h", "student")
    goal = db.add_goal(a, "Revise")
    assert db.set_goal_done(a, goal["id"], True)
    assert not db.set_goal_done(b, goal["id"], True)
    assert not db.delete_goal(b, goal["id"])
    assert db.delete_goal(a, goal["id"])


def test_week_plan_defaults_and_updates():
    uid = db.create_user("W", "w@example.com", "h", "student")
    assert db.get_week(uid) == [0.0] * 7
    db.set_week(uid, [1, 2, 3, 4, 5, 6, 7])
    db.set_week(uid, [2, 2, 3, 4, 5, 6, 7])
    assert db.get_week(uid)[0] == 2
