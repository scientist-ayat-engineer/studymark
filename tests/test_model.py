from app.services.model_service import ModelService, grade_for, get_service


def test_grade_boundaries():
    assert grade_for(80)[0] == "A" and grade_for(79.9)[0] == "B"
    assert grade_for(49.9)[0] == "F" and grade_for(50)[0] == "D"


def test_more_study_hours_means_more_marks():
    svc = get_service()
    low = svc.predict(2, 80, 7, 60)["marks"]
    high = svc.predict(8, 80, 7, 60)["marks"]
    assert high > low


def test_marks_are_clamped():
    svc = get_service()
    assert svc.predict(12, 100, 8, 100)["marks"] <= 100
    assert svc.predict(0, 0, 0, 0)["marks"] >= 0


def test_sleep_is_capped_at_eight_hours():
    svc = get_service()
    assert svc.predict(5, 80, 8, 60)["marks"] == svc.predict(5, 80, 11, 60)["marks"]


def test_contributions_cover_all_features():
    names = [c["name"] for c in get_service().predict(5, 80, 7, 60)["contributions"]]
    assert names == ["hours", "attendance", "sleep", "previous"]
