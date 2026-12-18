from src.events.event import AnalyticsEvent


def test_talk_to_us_event():
    event = AnalyticsEvent(
        name="talk.to.us.launcher.opened",
        event_type="click",
    )

    assert event.name == "talk.to.us.launcher.opened"
    assert event.event_type == "click"