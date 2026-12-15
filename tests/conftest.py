from __future__ import annotations

from datetime import datetime

import pytest
import pytest_asyncio

from barberbot.config import parse_config
from barberbot.db import Database
from barberbot.service import BookingService

CONFIG = {
    "shop": {"name": "Test Barber", "address": "ул. Абая 10", "phone": "+7 700 000 00 00", "timezone": "Asia/Almaty"},
    "working_hours": {d: "10:00-21:00" for d in ["mon", "tue", "wed", "thu", "fri", "sat", "sun"]},
    "booking": {"slot_step_minutes": 30, "days_ahead": 7, "min_lead_minutes": 30, "ask_phone": True},
    "bot": {"reminders_hours_before": [24, 2], "return_after_days": 21, "report_time": "21:00"},
    "masters": [
        {"id": "ahmed", "name": "Ахмед", "telegram_id": 900},
        {"id": "islam", "name": "Ислам", "services": ["haircut"], "days_off": ["sun"]},
    ],
    "services": [
        {"id": "haircut", "name": "Стрижка", "price": 5000, "duration": 60},
        {"id": "combo", "name": "Стрижка + борода", "price": 7000, "duration": 60},
        {"id": "beard", "name": "Борода", "price": 3000, "duration": 30},
    ],
}


class FakeNotifier:
    def __init__(self):
        self.sent: list[tuple[int, str, object]] = []
        self.edited: list[tuple[int, int, str]] = []
        self.blocked: set[int] = set()
        self._mid = 0

    async def send(self, chat_id, text, reply_markup=None):
        if chat_id in self.blocked:
            return None
        self._mid += 1
        self.sent.append((chat_id, text, reply_markup))
        return self._mid

    async def edit(self, chat_id, message_id, text, reply_markup=None):
        self.edited.append((chat_id, message_id, text))

    def to(self, chat_id):
        return [t for c, t, _ in self.sent if c == chat_id]


class Clock:
    def __init__(self, cfg):
        # Четверг, 17 декабря 2026, 12:00 по Алматы
        self.value = datetime(2026, 12, 17, 12, 0, tzinfo=cfg.tz)

    def __call__(self):
        return self.value


@pytest.fixture
def cfg():
    return parse_config(CONFIG)


@pytest_asyncio.fixture
async def env(cfg, monkeypatch):
    db = await Database.open(":memory:")
    clock = Clock(cfg)
    # created_ts в БД берётся из реального времени: подменяем на часы теста
    import barberbot.db as dbmod

    monkeypatch.setattr(dbmod, "_now", lambda: int(clock().timestamp()))
    notifier = FakeNotifier()
    svc = BookingService(db, cfg, notifier, owner_ids={1}, clock=clock)
    for tg, name in [(101, "Марат"), (102, "Саид"), (103, "Тимур")]:
        await svc.touch_client(tg, name, None)
    yield svc, notifier, clock
    await db.close()
