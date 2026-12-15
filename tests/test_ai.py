from __future__ import annotations

import json
from datetime import date, datetime, time
from types import SimpleNamespace

import pytest

from barberbot.ai import AIUnavailable, IntentParser
from barberbot.config import load_config


class FakeMessages:
    def __init__(self, payload, stop_reason="end_turn"):
        self.payload, self.stop_reason, self.kwargs = payload, stop_reason, None

    async def create(self, **kwargs):
        self.kwargs = kwargs
        text = self.payload if isinstance(self.payload, str) else json.dumps(self.payload)
        return SimpleNamespace(stop_reason=self.stop_reason, content=[SimpleNamespace(type="text", text=text)])


def parser(cfg, payload, stop_reason="end_turn"):
    msgs = FakeMessages(payload, stop_reason)
    client = SimpleNamespace(beta=SimpleNamespace(messages=msgs))
    return IntentParser(cfg, client=client), msgs


NOW = datetime(2026, 12, 17, 12, 0)


async def test_parse_valid_intent(cfg):
    p, msgs = parser(cfg, {"intent": "book", "master_id": "ahmed", "service_id": "combo",
                           "date": "2026-12-18", "time": "18:00", "reply": "Сейчас посмотрю"})
    it = await p.parse("запиши к Ахмеду завтра в 6 вечера на стрижку с бородой", NOW.replace(tzinfo=cfg.tz))
    assert (it.intent, it.master_id, it.service_id, it.day, it.time) == ("book", "ahmed", "combo", date(2026, 12, 18), time(18))
    # запрос к API: структурированный ответ, низкое усилие, клиентский текст изолирован тегами
    assert msgs.kwargs["model"] == "claude-opus-5-5"
    assert msgs.kwargs["output_config"]["effort"] == "low"
    assert msgs.kwargs["output_config"]["format"]["type"] == "json_schema"
    assert "<client_message>" in msgs.kwargs["messages"][0]["content"]
    assert "Ахмед" in msgs.kwargs["system"] and "5000" in msgs.kwargs["system"]


async def test_parse_rejects_garbage_fields(cfg):
    p, _ = parser(cfg, {"intent": "hack", "master_id": "nobody", "service_id": "x",
                        "date": "2030-01-01", "time": "25:99", "reply": "ok"})
    it = await p.parse("...", NOW.replace(tzinfo=cfg.tz))
    assert (it.intent, it.master_id, it.service_id, it.day, it.time) == ("other", None, None, None, None)


async def test_parse_refusal_and_bad_json(cfg):
    p, _ = parser(cfg, "{}", stop_reason="refusal")
    with pytest.raises(AIUnavailable):
        await p.parse("...", NOW.replace(tzinfo=cfg.tz))
    p, _ = parser(cfg, "not json")
    with pytest.raises(AIUnavailable):
        await p.parse("...", NOW.replace(tzinfo=cfg.tz))


def test_rate_limit(cfg):
    p, _ = parser(cfg, {})
    p.limit = 2
    assert p.allow(1) and p.allow(1) and not p.allow(1) and p.allow(2)


def test_example_config_loads():
    cfg = load_config("config.example.yaml")
    assert len(cfg.masters) == 3 and cfg.master("timur").hours[6] is None
    assert cfg.master("islam").hours[0] is None and not cfg.master("timur").does("combo")
