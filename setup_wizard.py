#!/usr/bin/env python3
"""Мастер настройки Barber Bot.

Задаёт вопросы и сам создаёт config.yaml и .env, чтобы ничего не править руками
(удобно, если настраиваете с телефона через SSH). Работает без установки зависимостей.

Запуск:  python3 setup_wizard.py
"""

from __future__ import annotations

import re
import secrets
import sys
from pathlib import Path

TRANSLIT = dict(zip(
    "абвгдеёжзийклмнопрстуфхцчшщъыьэюяәғқңөұүһі",
    ["a", "b", "v", "g", "d", "e", "e", "zh", "z", "i", "y", "k", "l", "m", "n", "o", "p", "r", "s", "t",
     "u", "f", "h", "ts", "ch", "sh", "sch", "", "y", "", "e", "yu", "ya", "a", "g", "k", "n", "o", "u", "u",
     "h", "i"],
))

TIMEZONES = [
    ("Алматы / Астана", "Asia/Almaty", "₸"),
    ("Москва", "Europe/Moscow", "₽"),
    ("Ташкент", "Asia/Tashkent", "сум"),
    ("Бишкек", "Asia/Bishkek", "сом"),
    ("Другой (ввести вручную)", None, None),
]


def slug(name: str, used: set[str], fallback: str) -> str:
    s = "".join(TRANSLIT.get(ch, ch) for ch in name.lower())
    s = re.sub(r"[^a-z0-9]+", "_", s).strip("_")[:20] or fallback
    base, i = s, 2
    while s in used:
        s, i = f"{base}{i}", i + 1
    used.add(s)
    return s


def q(text: str) -> str:
    """Строка в кавычках для YAML."""
    return '"' + text.replace("\\", "\\\\").replace('"', '\\"') + '"'


def ask(prompt: str, default: str | None = None, required: bool = True) -> str:
    hint = f" [{default}]" if default else ""
    while True:
        try:
            value = input(f"{prompt}{hint}: ").strip()
        except EOFError:
            print("\nНастройка прервана.")
            sys.exit(1)
        if not value and default is not None:
            return default
        if value or not required:
            return value
        print("  ↳ Это поле обязательно.")


def ask_int(prompt: str, default: int | None = None) -> int:
    while True:
        raw = ask(prompt, str(default) if default is not None else None).replace(" ", "")
        if raw.isdigit() and int(raw) > 0:
            return int(raw)
        print("  ↳ Введите число, например 5000.")


def ask_hours(prompt: str, default: str) -> str:
    while True:
        raw = ask(prompt + " (например 10:00-21:00 или «выходной»)", default)
        raw = raw.replace(" ", "").replace("–", "-").replace("—", "-").replace(".", ":")
        if raw.lower() in {"выходной", "нет", "-", "off"}:
            return "выходной"
        m = re.fullmatch(r"(\d{1,2})(?::(\d{2}))?-(\d{1,2})(?::(\d{2}))?", raw)
        if m:
            h1, m1, h2, m2 = (int(x or 0) for x in m.groups())
            if 0 <= h1 < 24 and 0 <= h2 <= 24 and m1 < 60 and m2 < 60 and (h1, m1) < (h2, m2):
                return f"{h1:02d}:{m1:02d}-{h2:02d}:{m2:02d}"
        print("  ↳ Не понял. Пример: 10:00-21:00")


def ask_yes(prompt: str, default: bool = True) -> bool:
    raw = ask(prompt + (" (да/нет)"), "да" if default else "нет").lower()
    return raw.startswith(("д", "y"))


def main() -> None:
    root = Path(__file__).resolve().parent
    cfg_path, env_path = root / "config.yaml", root / ".env"

    print("\n💈 Мастер настройки Barber Bot")
    print("Отвечайте на вопросы. В [скобках] значение по умолчанию: просто нажмите Enter, чтобы его оставить.\n")
    if cfg_path.exists() or env_path.exists():
        if not ask_yes("Настройки уже есть. Перезаписать их?", default=False):
            print("Ничего не изменено.")
            return

    print("── Барбершоп ──")
    name = ask("Название барбершопа")
    address = ask("Адрес (улица, дом)", required=False)
    phone = ask("Телефон для клиентов", required=False)
    about = ask("Что ещё знать клиентам: оплата, парковка (одной строкой, можно пропустить)", required=False)

    print("\nГород (часовой пояс):")
    for i, (label, _, _) in enumerate(TIMEZONES, 1):
        print(f"  {i}. {label}")
    choice = ask_int("Номер", 1)
    label, tz, currency = TIMEZONES[min(choice, len(TIMEZONES)) - 1]
    if tz is None:
        tz = ask("Часовой пояс, например Europe/Kyiv")
        currency = ask("Валюта", "₸")
    else:
        currency = ask("Валюта", currency)

    print("\n── Часы работы ──")
    weekdays = ask_hours("Понедельник–пятница", "10:00-21:00")
    saturday = ask_hours("Суббота", weekdays)
    sunday = ask_hours("Воскресенье", "11:00-19:00")

    print("\n── Мастера ──")
    while True:
        names = [n.strip() for n in ask("Имена мастеров через запятую (например: Ахмед, Ислам, Тимур)").split(",")]
        names = [n for n in names if n]
        if names:
            break
    used: set[str] = set()
    masters = [(slug(n, used, f"master{i}"), n) for i, n in enumerate(names, 1)]

    print("\n── Услуги ──")
    print("Вводите по одной. Когда закончите, оставьте название пустым и нажмите Enter.")
    services: list[tuple[str, str, int, int]] = []
    used_s: set[str] = set()
    while True:
        n = len(services) + 1
        title = ask(f"Услуга {n}: название", required=(n == 1))
        if not title:
            break
        price = ask_int(f"  Цена «{title}» в {currency}")
        duration = ask_int(f"  Сколько минут длится «{title}»", 60)
        services.append((slug(title, used_s, f"service{n}"), title, price, duration))

    print("\n── Telegram и ИИ ──")
    while True:
        token = ask("Токен бота от @BotFather")
        if re.fullmatch(r"\d{5,}:[A-Za-z0-9_-]{30,}", token):
            break
        print("  ↳ Токен выглядит как 7712345678:AAH... Скопируйте его из @BotFather целиком.")
    api_key = ask("Ключ Claude API для ИИ-чата (sk-ant-..., можно пропустить)", required=False)
    owner_code = secrets.token_hex(4)

    week = {d: weekdays for d in ("mon", "tue", "wed", "thu", "fri")} | {"sat": saturday, "sun": sunday}
    lines = [
        "# Создано мастером настройки (python3 setup_wizard.py). Можно править вручную.",
        "shop:",
        f"  name: {q(name)}",
        f"  address: {q(address)}",
        f"  phone: {q(phone)}",
        f"  timezone: {q(tz)}",
        f"  currency: {q(currency)}",
        f"  about: {q(about)}",
        "",
        "working_hours:",
        *[f"  {d}: {q(h)}" for d, h in week.items()],
        "",
        "booking:",
        "  slot_step_minutes: 30",
        "  days_ahead: 14",
        "  min_lead_minutes: 30",
        "  ask_phone: true",
        "",
        "bot:",
        "  reminders_hours_before: [24, 2]",
        "  return_after_days: 21",
        "  return_send_hours: [11, 20]",
        '  report_time: "21:00"',
        "",
        "masters:",
    ]
    for mid, mname in masters:
        lines += [f"  - id: {mid}", f"    name: {q(mname)}", "    telegram_id: null"]
    lines += ["", "services:"]
    for sid, title, price, duration in services:
        lines += [f"  - id: {sid}", f"    name: {q(title)}", f"    price: {price}", f"    duration: {duration}"]
    cfg_path.write_text("\n".join(lines) + "\n", encoding="utf-8")

    env_path.write_text(
        "\n".join([
            f"BOT_TOKEN={token}",
            "# Владельцы. Проще всего подключиться командой /owner в боте (код ниже).",
            "OWNER_IDS=",
            f"OWNER_CODE={owner_code}",
            f"ANTHROPIC_API_KEY={api_key}",
            "AI_MODEL=claude-opus-5-5",
            "AI_ENABLED=auto",
            "CONFIG_PATH=config.yaml",
            "DB_PATH=data/barberbot.sqlite3",
        ]) + "\n",
        encoding="utf-8",
    )
    env_path.chmod(0o600)

    print("\n✅ Готово! Созданы config.yaml и .env.")
    print(f"   Мастеров: {len(masters)}, услуг: {len(services)}. ИИ-чат: {'включён' if api_key else 'выключен'}.\n")
    print("Что дальше:")
    print("  1. Запустите бота:   docker compose up -d --build")
    print(f"  2. Откройте бота в Telegram, нажмите «Старт» и отправьте:   /owner {owner_code}")
    print("     Вы станете владельцем: появится кнопка «⚙️ Управление» и будут приходить отчёты.\n")


if __name__ == "__main__":
    main()
