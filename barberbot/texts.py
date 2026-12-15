"""Тексты сообщений. Всё, что видит клиент, собрано здесь, чтобы легко править под барбершоп."""

from __future__ import annotations

from datetime import date, datetime
from html import escape

from .config import ShopConfig
from .db import Booking
from .timeutil import day_text, from_ts, hm, money, when_text

SOURCE_LABEL = {
    "bot": "через бота",
    "ai": "через ИИ-чат",
    "waitlist": "из листа ожидания",
    "return": "вернулся по напоминанию",
    "admin": "вручную",
}


def plural(n: int, one: str, few: str, many: str) -> str:
    n = abs(n)
    if n % 10 == 1 and n % 100 != 11:
        return one
    if 2 <= n % 10 <= 4 and not 12 <= n % 100 <= 14:
        return few
    return many


def mname(cfg: ShopConfig, master_id: str) -> str:
    """Имя мастера, даже если его уже убрали из config.yaml, а записи остались."""
    m = cfg.master(master_id)
    return m.name if m else master_id


def sname(cfg: ShopConfig, service_id: str) -> str:
    s = cfg.service(service_id)
    return s.name if s else service_id


def welcome(cfg: ShopConfig, name: str) -> str:
    return (
        f"Привет, {escape(name)}! 👋\n"
        f"Это бот барбершопа <b>{escape(cfg.name)}</b>.\n\n"
        "Здесь можно за 30 секунд записаться к мастеру, перенести или отменить визит.\n"
        "Жмите «💈 Записаться» или просто напишите, например: <i>«есть место завтра на 18:00?»</i>"
    )


def info(cfg: ShopConfig) -> str:
    lines = [f"<b>{escape(cfg.name)}</b>"]
    if cfg.address:
        lines.append(f"📍 {escape(cfg.address)}")
    if cfg.phone:
        lines.append(f"📞 {escape(cfg.phone)}")
    lines.append("\n<b>Услуги и цены</b>")
    for s in cfg.services:
        lines.append(f"• {escape(s.name)} — {money(s.price, cfg.currency)} ({s.duration} мин)")
    lines.append("\n<b>Мастера</b>")
    for m in cfg.masters:
        about = f" — {escape(m.about)}" if m.about else ""
        lines.append(f"• {escape(m.name)}{about}")
    return "\n".join(lines)


def summary(cfg: ShopConfig, master_id: str, service_id: str, start: datetime, today: date) -> str:
    service = cfg.service(service_id)
    price = f"\n💰 {money(service.price, cfg.currency)} · {service.duration} мин" if service else ""
    return (
        f"💈 <b>{escape(sname(cfg, service_id))}</b>\n"
        f"👤 Мастер: {escape(mname(cfg, master_id))}\n"
        f"🗓 {when_text(start, today).capitalize()}{price}"
    )


def booking_line(cfg: ShopConfig, b: Booking, today: date) -> str:
    start = from_ts(b.start_ts, cfg.tz)
    return (
        f"🗓 <b>{when_text(start, today).capitalize()}</b>\n"
        f"{escape(sname(cfg, b.service_id))} · мастер {escape(mname(cfg, b.master_id))}"
    )


def booked(cfg: ShopConfig, b: Booking, today: date) -> str:
    addr = f"\n📍 {escape(cfg.address)}" if cfg.address else ""
    reminders = ", ".join(_hours_phrase(h) for h in cfg.reminders_hours)
    remind = f"\n\nНапомню за {reminders} до визита." if reminders else ""
    return f"✅ <b>Вы записаны!</b>\n\n{summary(cfg, b.master_id, b.service_id, from_ts(b.start_ts, cfg.tz), today)}{addr}{remind}"


def _hours_phrase(h: int) -> str:
    if h % 24 == 0:
        d = h // 24
        return "сутки" if d == 1 else f"{d} {plural(d, 'день', 'дня', 'дней')}"
    return f"{h} {plural(h, 'час', 'часа', 'часов')}"


def reminder(cfg: ShopConfig, b: Booking, now: datetime) -> str:
    start = from_ts(b.start_ts, cfg.tz)
    left_min = max(0, int((start - now).total_seconds() // 60))
    if left_min < 180:
        left_min = max(5, round(left_min / 5) * 5)
        hours, mins = divmod(left_min, 60)
        if hours and mins >= 15:
            left = f"через {hours} ч {mins} мин"
        elif hours:
            left = f"через {hours} {plural(hours, 'час', 'часа', 'часов')}"
        else:
            left = f"через {mins} мин"
    else:
        left = when_text(start, now.date())
    return (
        f"⏰ <b>Напоминание</b>\n\n"
        f"{left.capitalize()} — {escape(sname(cfg, b.service_id))}, мастер {escape(mname(cfg, b.master_id))} · {hm(start)}\n"
        + (f"📍 {escape(cfg.address)}\n" if cfg.address else "")
        + "\nПодтвердите, пожалуйста, что придёте 👇"
    )


def offer(cfg: ShopConfig, name: str, master_id: str, start: datetime, today: date, has_booking: bool) -> str:
    tail = "Перенести вашу запись на это время?" if has_booking else "Хотите занять?"
    return (
        f"🔥 {escape(name)}, освободилось место!\n\n"
        f"<b>{when_text(start, today).capitalize()}</b>, мастер {escape(mname(cfg, master_id))}.\n"
        f"{tail} Кто первый нажмёт, того и время."
    )


def offer_gone() -> str:
    return "😔 Это время уже заняли. Вы остаётесь в листе ожидания, напишу, если освободится ещё."


def offer_stale() -> str:
    return "Это предложение уже неактуально."


def return_ping(cfg: ShopConfig, name: str, master_id: str, nearest: datetime | None, today: date) -> str:
    when = f" Ближайшее окно: <b>{when_text(nearest, today)}</b>." if nearest else ""
    return (
        f"{escape(name)}, пора освежить стрижку? ✂️\n\n"
        f"Ваш мастер {escape(mname(cfg, master_id))} свободен.{when}\n"
        "Записаться можно в один клик 👇"
    )


def staff_new(cfg: ShopConfig, b: Booking, today: date) -> str:
    phone = f" · {escape(b.client_phone)}" if b.client_phone else ""
    return (
        f"🆕 <b>Новая запись</b> ({SOURCE_LABEL.get(b.source, b.source)})\n"
        f"{escape(b.client_name)}{phone}\n"
        f"{summary(cfg, b.master_id, b.service_id, from_ts(b.start_ts, cfg.tz), today)}"
    )


def staff_cancel(cfg: ShopConfig, b: Booking, today: date) -> str:
    return f"❌ <b>Отмена записи</b>\n{escape(b.client_name)}\n{booking_line(cfg, b, today)}"


def staff_move(cfg: ShopConfig, old: Booking, new: Booking, today: date) -> str:
    return (
        f"🔁 <b>Перенос</b> ({SOURCE_LABEL.get(new.source, new.source)})\n{escape(new.client_name)}\n"
        f"Было: {when_text(from_ts(old.start_ts, cfg.tz), today)}, мастер {escape(mname(cfg, old.master_id))}\n"
        f"Стало: {when_text(from_ts(new.start_ts, cfg.tz), today)}, мастер {escape(mname(cfg, new.master_id))}"
    )


def day_header(day: date, today: date) -> str:
    return f"📅 <b>Расписание на {day_text(day, today)} ({day:%d.%m})</b>"
