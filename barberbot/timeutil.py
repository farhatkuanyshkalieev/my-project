"""Время, даты и форматирование по-русски."""

from __future__ import annotations

from datetime import date, datetime, time
from zoneinfo import ZoneInfo

WD_SHORT = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"]
WD_FULL = ["понедельник", "вторник", "среда", "четверг", "пятница", "суббота", "воскресенье"]
MONTHS_GEN = [
    "января", "февраля", "марта", "апреля", "мая", "июня",
    "июля", "августа", "сентября", "октября", "ноября", "декабря",
]


def now(tz: ZoneInfo) -> datetime:
    return datetime.now(tz)


def to_ts(dt: datetime) -> int:
    return int(dt.timestamp())


def from_ts(ts: int, tz: ZoneInfo) -> datetime:
    return datetime.fromtimestamp(ts, tz)


def at(day: date, t: time, tz: ZoneInfo) -> datetime:
    return datetime.combine(day, t, tzinfo=tz)


def hm(dt: datetime | time) -> str:
    return f"{dt.hour:02d}:{dt.minute:02d}"


def parse_hm(value: str) -> time | None:
    try:
        hh, mm = value.strip().replace(".", ":").split(":")
        return time(int(hh), int(mm))
    except Exception:  # noqa: BLE001
        return None


def day_label(day: date, today: date) -> str:
    """Короткая подпись дня для кнопок: «Сегодня», «Завтра», «Чт 18.12»."""
    delta = (day - today).days
    if delta == 0:
        return "Сегодня"
    if delta == 1:
        return "Завтра"
    return f"{WD_SHORT[day.weekday()]} {day:%d.%m}"


def day_text(day: date, today: date) -> str:
    """Для текста: «сегодня», «завтра», «чт, 18 декабря»."""
    delta = (day - today).days
    if delta == 0:
        return "сегодня"
    if delta == 1:
        return "завтра"
    return f"{WD_SHORT[day.weekday()].lower()}, {day.day} {MONTHS_GEN[day.month - 1]}"


def when_text(dt: datetime, today: date) -> str:
    return f"{day_text(dt.date(), today)} в {hm(dt)}"


def money(amount: int, currency: str) -> str:
    return f"{amount:,}".replace(",", " ") + f" {currency}"
