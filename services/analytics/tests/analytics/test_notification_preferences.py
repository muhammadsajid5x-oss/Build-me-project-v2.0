from pathlib import Path
import sys

ANALYTICS_SRC = Path(__file__).resolve().parents[2] / "src"
sys.path.insert(0, str(ANALYTICS_SRC))

from events import AnalyticsEvent
from processing import AnalyticsProcessor
from tracking import AnalyticsTracker


def test_notification_analytics_events():
    tracker = AnalyticsTracker()

    events = [
        ("notification.alerts.viewed", "view"),
        ("notification.guides.completed", "click"),
    ]

    for name, event_type in events:
        tracker.track(
            AnalyticsEvent(
                name=name,
                properties={"feature": "notifications"},
                timestamp="2026-12-16T18:00:00Z",
                event_type=event_type,
            )
        )

    metrics = AnalyticsProcessor().process(tracker.get_events())

    assert metrics["total_events"] == 2
    assert metrics["event_counts"] == {
        "notification.alerts.viewed": 1,
        "notification.guides.completed": 1,
    }
    assert metrics["event_type_counts"] == {
        "view": 1,
        "click": 1,
    }
