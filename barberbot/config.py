"""Настройки барбершопа (config.yaml) и окружения (.env)."""

from __future__ import annotations

import os
from dataclasses import dataclass, field
from datetime import time
from pathlib import Path
from zoneinfo import ZoneInfo

import yaml

WEEKDAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"]
CLOSED_WORDS = {"", "off", "closed", "выходной", "нет", "-"}


class ConfigError(ValueError):
    pass


@dataclass(frozen=True)
class Service:
    id: str
    name: str
    price: int
    duration: int  # минуты


@dataclass(frozen=True)
class Master:
    id: str
    name: str
    telegram_id: int | None
    service_ids: tuple[str, ...]  # пусто = делает все услуги
    hours: dict[int, tuple[time, time] | None]  # день недели (0=пн) -> часы или None
    about: str = ""

    def does(self, service_id: str) -> bool:
        return not self.service_ids or service_id in self.service_ids


@dataclass
class ShopConfig:
    name: str
    address: str
    phone: str
    about: str
    tz: ZoneInfo
    currency: str
    slot_step: int
    days_ahead: int
    min_lead_minutes: int
    reminders_hours: list[int]
    return_after_days: int
    return_send_hours: tuple[int, int]
    report_time: time
    ask_phone: bool
    masters: list[Master]
    services: list[Service]
    _masters: dict[str, Master] = field(default_factory=dict, repr=False)
    _services: dict[str, Service] = field(default_factory=dict, repr=False)

    def __post_init__(self) -> None:
        self._masters = {m.id: m for m in self.masters}
        self._services = {s.id: s for s in self.services}

    def master(self, master_id: str | None) -> Master | None:
        return self._masters.get(master_id or "")

    def service(self, service_id: str | None) -> Service | None:
        return self._services.get(service_id or "")

    def masters_for(self, service_id: str | None) -> list[Master]:
        if not service_id:
            return list(self.masters)
        return [m for m in self.masters if m.does(service_id)]

    def services_for(self, master_id: str | None) -> list[Service]:
        m = self.master(master_id)
        if not m:
            return list(self.services)
        return [s for s in self.services if m.does(s.id)]


def _parse_time(value: str, where: str) -> time:
    try:
        hh, mm = str(value).strip().split(":")
        return time(int(hh), int(mm))
    except Exception as e:  # noqa: BLE001
        raise ConfigError(f"{where}: не понимаю время '{value}', нужно ЧЧ:ММ") from e


def _parse_range(value, where: str) -> tuple[time, time] | None:
    if value is None or str(value).strip().lower() in CLOSED_WORDS:
        return None
    try:
        start, end = str(value).split("-")
    except ValueError as e:
        raise ConfigError(f"{where}: нужно '10:00-21:00' или 'выходной', а не '{value}'") from e
    t1, t2 = _parse_time(start, where), _parse_time(end, where)
    if t2 <= t1:
        raise ConfigError(f"{where}: конец рабочего дня раньше начала")
    return t1, t2


def _parse_week(raw: dict | None, base: dict[int, tuple[time, time] | None], where: str):
    hours = dict(base)
    for key, value in (raw or {}).items():
        key = str(key).lower()
        if key not in WEEKDAYS:
            raise ConfigError(f"{where}: неизвестный день '{key}', используйте {WEEKDAYS}")
        hours[WEEKDAYS.index(key)] = _parse_range(value, f"{where}.{key}")
    return hours


def parse_config(data: dict) -> ShopConfig:
    shop = data.get("shop") or {}
    if not shop.get("name"):
        raise ConfigError("shop.name обязателен")

    base_hours = _parse_week(data.get("working_hours"), {i: None for i in range(7)}, "working_hours")

    services: list[Service] = []
    for i, s in enumerate(data.get("services") or []):
        where = f"services[{i}]"
        try:
            services.append(
                Service(id=str(s["id"]), name=str(s["name"]), price=int(s["price"]), duration=int(s["duration"]))
            )
        except KeyError as e:
            raise ConfigError(f"{where}: не хватает поля {e}") from e
    if not services:
        raise ConfigError("Добавьте хотя бы одну услугу в services")
    service_ids = {s.id for s in services}

    masters: list[Master] = []
    for i, m in enumerate(data.get("masters") or []):
        where = f"masters[{i}]"
        if "id" not in m or "name" not in m:
            raise ConfigError(f"{where}: нужны id и name")
        hours = _parse_week(m.get("working_hours"), base_hours, f"{where}.working_hours")
        for day in m.get("days_off") or []:
            day = str(day).lower()
            if day not in WEEKDAYS:
                raise ConfigError(f"{where}.days_off: неизвестный день '{day}'")
            hours[WEEKDAYS.index(day)] = None
        svc = [str(x) for x in (m.get("services") or []) if str(x) != "all"]
        unknown = set(svc) - service_ids
        if unknown:
            raise ConfigError(f"{where}.services: нет таких услуг {sorted(unknown)}")
        tg = m.get("telegram_id")
        masters.append(
            Master(
                id=str(m["id"]),
                name=str(m["name"]),
                telegram_id=int(tg) if tg else None,
                service_ids=tuple(svc),
                hours=hours,
                about=str(m.get("about") or ""),
            )
        )
    if not masters:
        raise ConfigError("Добавьте хотя бы одного мастера в masters")
    if len({m.id for m in masters}) != len(masters):
        raise ConfigError("id мастеров должны быть уникальны")
    if len(service_ids) != len(services):
        raise ConfigError("id услуг должны быть уникальны")

    booking = data.get("booking") or {}
    bot = data.get("bot") or {}
    send_from, send_to = (bot.get("return_send_hours") or [11, 20])[:2]
    return ShopConfig(
        name=str(shop["name"]),
        address=str(shop.get("address") or ""),
        phone=str(shop.get("phone") or ""),
        about=str(shop.get("about") or ""),
        tz=ZoneInfo(str(shop.get("timezone") or "Asia/Almaty")),
        currency=str(shop.get("currency") or "₸"),
        slot_step=int(booking.get("slot_step_minutes", 30)),
        days_ahead=int(booking.get("days_ahead", 14)),
        min_lead_minutes=int(booking.get("min_lead_minutes", 30)),
        ask_phone=bool(booking.get("ask_phone", True)),
        reminders_hours=sorted({int(h) for h in bot.get("reminders_hours_before", [24, 2])}, reverse=True),
        return_after_days=int(bot.get("return_after_days", 21)),
        return_send_hours=(int(send_from), int(send_to)),
        report_time=_parse_time(bot.get("report_time", "21:00"), "bot.report_time"),
        masters=masters,
        services=services,
    )


def load_config(path: str | Path) -> ShopConfig:
    if not Path(path).exists():
        raise ConfigError(f"Не найден файл {path}. Скопируйте config.example.yaml в config.yaml")
    with open(path, encoding="utf-8-sig") as f:
        try:
            data = yaml.safe_load(f) or {}
        except yaml.YAMLError as e:
            mark = getattr(e, "problem_mark", None)
            where = f" (строка {mark.line + 1})" if mark else ""
            raise ConfigError(
                f"{path}: ошибка в оформлении{where}. Проверьте отступы (только пробелы, без Tab) "
                "и возьмите в кавычки текст, где есть двоеточие"
            ) from e
    return parse_config(data)


@dataclass
class Settings:
    bot_token: str
    owner_ids: set[int]
    db_path: str
    config_path: str
    ai_model: str
    ai_enabled: bool
    owner_code: str = ""

    @classmethod
    def from_env(cls) -> "Settings":
        _load_dotenv()
        # Блокнот Windows и docker compose могут оставить в значениях \r и пробелы: чистим
        for key in ("BOT_TOKEN", "OWNER_IDS", "OWNER_CODE", "ANTHROPIC_API_KEY", "AI_MODEL", "AI_ENABLED", "CONFIG_PATH", "DB_PATH"):
            if key in os.environ:
                os.environ[key] = os.environ[key].strip().strip('"').strip("'")
        token = os.environ.get("BOT_TOKEN", "").strip()
        if not token:
            raise ConfigError("Не задан BOT_TOKEN (возьмите у @BotFather и положите в .env)")
        owners = {int(x) for x in os.environ.get("OWNER_IDS", "").replace(" ", "").split(",") if x}
        has_key = bool(os.environ.get("ANTHROPIC_API_KEY") or os.environ.get("ANTHROPIC_AUTH_TOKEN"))
        ai_flag = os.environ.get("AI_ENABLED", "auto").lower()
        return cls(
            bot_token=token,
            owner_ids=owners,
            db_path=os.environ.get("DB_PATH", "data/barberbot.sqlite3"),
            config_path=os.environ.get("CONFIG_PATH", "config.yaml"),
            ai_model=os.environ.get("AI_MODEL", "claude-opus-5-5"),
            ai_enabled=has_key if ai_flag == "auto" else ai_flag in {"1", "true", "yes", "on"},
            owner_code=os.environ.get("OWNER_CODE", "").strip(),
        )


def _load_dotenv(path: str = ".env") -> None:
    """Минимальный загрузчик .env, чтобы не тянуть лишнюю зависимость."""
    p = Path(path)
    if not p.exists():
        return
    for line in p.read_text(encoding="utf-8-sig").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))
