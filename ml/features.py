"""Feature definition shared by training and inference (no heavy imports)."""

FEATURES = ("hours", "attendance", "sleep", "previous")

# Ground truth used to generate the synthetic training data.
TRUE = {"intercept": 5.0, "hours": 3.2, "attendance": 0.18, "sleep": 1.2, "previous": 0.30}

SLEEP_CAP = 8  # extra sleep beyond 8 hours does not add marks


def row(hours, attendance, sleep, previous):
    return [hours, attendance, min(sleep, SLEEP_CAP), previous]
