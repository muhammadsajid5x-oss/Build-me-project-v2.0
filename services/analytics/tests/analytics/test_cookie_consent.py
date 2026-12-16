from pathlib import Path
import sys

ANALYTICS_SRC = Path(__file__).resolve().parents[2] / "src"
sys.path.insert(0, str(ANALYTICS_SRC))

from events import AnalyticsEvent, InvalidEventError
from processing import AnalyticsProcessor
from reporting import AnalyticsReporter
from tracking import AnalyticsTracker


def test_cookie_consent_analytics_flow():
    tracker = AnalyticsTracker()

    events = [
        ("cookie.consent.viewed", "view"),
        ("cookie.consent.clicked", "click"),
        ("cookie.consent.completed", "click"),
        ("cookie.consent.accepted", "click"),
        ("cookie.consent.rejected", "click"),
        ("cookie.preferences.saved", "click"),
    ]

    for name, event_type in events:
        tracker.track(
            AnalyticsEvent(
                name=name,
                properties={"feature": "cookie-consent"},
                timestamp="2026-12-15T18:00:00Z",
                event_type=event_type,
            )
        )

    tracked_events = tracker.get_events()
    metrics = AnalyticsProcessor().process(tracked_events)
    report = AnalyticsReporter().report(metrics)

    assert metrics["total_events"] == 6

    assert metrics["event_counts"] == {
        "cookie.consent.viewed": 1,
        "cookie.consent.clicked": 1,
        "cookie.consent.completed": 1,
        "cookie.consent.accepted": 1,
        "cookie.consent.rejected": 1,
        "cookie.preferences.saved": 1,
    }

    assert metrics["event_type_counts"] == {
        "view": 1,
        "click": 5,
    }

    assert report["summary"]["total_events"] == 6
    assert report["summary"]["event_counts"] == metrics["event_counts"]
    assert report["summary"]["event_type_counts"] == metrics["event_type_counts"]


def test_cookie_consent_analytics_preserves_event_order():
    tracker = AnalyticsTracker()

    event_names = [
        "cookie.consent.viewed",
        "cookie.consent.clicked",
        "cookie.consent.accepted",
        "cookie.preferences.saved",
    ]

    for name in event_names:
        event_type = "view" if name.endswith(".viewed") else "click"

        tracker.track(
            AnalyticsEvent(
                name=name,
                properties={"feature": "cookie-consent"},
                timestamp="2026-12-15T18:00:00Z",
                event_type=event_type,
            )
        )

    assert [event.name for event in tracker.get_events()] == event_names
    assert tracker.count() == 4


def test_cookie_consent_analytics_rejects_invalid_event_type():
    try:
        AnalyticsEvent(
            name="cookie.consent.accepted",
            properties={"feature": "cookie-consent"},
            timestamp="2026-12-15T18:00:00Z",
            event_type="accepted",
        )
    except InvalidEventError as error:
        assert str(error) == "Event type must be 'view' or 'click'."
    else:
        raise AssertionError("Expected InvalidEventError for invalid analytics event type.")