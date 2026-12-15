"""Кнопки бота."""

from __future__ import annotations

from datetime import date, datetime

from aiogram.filters.callback_data import CallbackData
from aiogram.types import (
    InlineKeyboardButton,
    InlineKeyboardMarkup,
    KeyboardButton,
    ReplyKeyboardMarkup,
)
from aiogram.utils.keyboard import InlineKeyboardBuilder

from .config import ShopConfig
from .timeutil import day_label, hm, money

BTN_BOOK = "💈 Записаться"
BTN_MY = "📋 Мои записи"
BTN_INFO = "📍 Цены и контакты"
BTN_ADMIN = "⚙️ Управление"
BTN_SKIP_PHONE = "Пропустить"
ANY_MASTER = "any"


class Book(CallbackData, prefix="bk"):
    action: str  # master | service | day | time | confirm | back | wait | stop
    value: str = ""


class Mine(CallbackData, prefix="my"):
    action: str  # cancel | cancel_yes | resched | earlier | keep
    booking_id: int


class Remind(CallbackData, prefix="rm"):
    action: str  # ok
    booking_id: int


class OfferCb(CallbackData, prefix="of"):
    action: str  # yes | no
    offer_id: int


class Ret(CallbackData, prefix="rt"):
    master_id: str
    service_id: str


class Adm(CallbackData, prefix="ad"):
    action: str
    value: str = ""


def main_menu(is_admin: bool = False) -> ReplyKeyboardMarkup:
    rows = [
        [KeyboardButton(text=BTN_BOOK)],
        [KeyboardButton(text=BTN_MY), KeyboardButton(text=BTN_INFO)],
    ]
    if is_admin:
        rows.append([KeyboardButton(text=BTN_ADMIN)])
    return ReplyKeyboardMarkup(
        keyboard=rows, resize_keyboard=True, input_field_placeholder="Или просто напишите: «есть место на 18:00?»"
    )


def phone_request() -> ReplyKeyboardMarkup:
    return ReplyKeyboardMarkup(
        keyboard=[
            [KeyboardButton(text="📱 Отправить номер", request_contact=True)],
            [KeyboardButton(text=BTN_SKIP_PHONE)],
        ],
        resize_keyboard=True,
        one_time_keyboard=True,
    )


def _nav(kb: InlineKeyboardBuilder, back: bool = True) -> None:
    row = []
    if back:
        row.append(("← Назад", Book(action="back").pack()))
    row.append(("✕ Отмена", Book(action="stop").pack()))
    kb.row(*[_btn(t, d) for t, d in row])


def _btn(text: str, data: str) -> InlineKeyboardButton:
    return InlineKeyboardButton(text=text, callback_data=data)


def masters_kb(cfg: ShopConfig, service_id: str | None) -> InlineKeyboardMarkup:
    kb = InlineKeyboardBuilder()
    masters = cfg.masters_for(service_id)
    for m in masters:
        kb.button(text=m.name, callback_data=Book(action="master", value=m.id))
    kb.adjust(2)
    if len(masters) > 1:
        kb.row(_btn("🎲 Любой свободный", Book(action="master", value=ANY_MASTER).pack()))
    _nav(kb, back=False)
    return kb.as_markup()


def services_kb(cfg: ShopConfig, master_id: str | None) -> InlineKeyboardMarkup:
    kb = InlineKeyboardBuilder()
    for s in cfg.services_for(None if master_id == ANY_MASTER else master_id):
        kb.row(
            _btn(
                f"{s.name} · {money(s.price, cfg.currency)} · {s.duration} мин",
                Book(action="service", value=s.id).pack(),
            )
        )
    _nav(kb)
    return kb.as_markup()


def days_kb(days: list[date], today: date) -> InlineKeyboardMarkup:
    kb = InlineKeyboardBuilder()
    for d in days:
        kb.button(text=day_label(d, today), callback_data=Book(action="day", value=d.strftime("%Y%m%d")))
    kb.adjust(3)
    _nav(kb)
    return kb.as_markup()


def times_kb(slots: list[datetime]) -> InlineKeyboardMarkup:
    kb = InlineKeyboardBuilder()
    for s in slots:
        kb.button(text=hm(s), callback_data=Book(action="time", value=f"{s.hour:02d}{s.minute:02d}"))
    kb.adjust(4)
    kb.row(_btn("🔔 Нет удобного? Сообщить, если освободится", Book(action="wait").pack()))
    _nav(kb)
    return kb.as_markup()


def confirm_kb() -> InlineKeyboardMarkup:
    kb = InlineKeyboardBuilder()
    kb.row(_btn("✅ Подтвердить запись", Book(action="confirm").pack()))
    _nav(kb)
    return kb.as_markup()


def booking_kb(booking_id: int, earlier: bool = True) -> InlineKeyboardMarkup:
    kb = InlineKeyboardBuilder()
    if earlier:
        kb.row(_btn("⏩ Хочу пораньше, если освободится", Mine(action="earlier", booking_id=booking_id).pack()))
    kb.row(
        _btn("🔁 Перенести", Mine(action="resched", booking_id=booking_id).pack()),
        _btn("❌ Отменить", Mine(action="cancel", booking_id=booking_id).pack()),
    )
    return kb.as_markup()


def cancel_confirm_kb(booking_id: int) -> InlineKeyboardMarkup:
    kb = InlineKeyboardBuilder()
    kb.row(
        _btn("Да, отменить", Mine(action="cancel_yes", booking_id=booking_id).pack()),
        _btn("Нет, оставить", Mine(action="keep", booking_id=booking_id).pack()),
    )
    return kb.as_markup()


def reminder_kb(booking_id: int) -> InlineKeyboardMarkup:
    kb = InlineKeyboardBuilder()
    kb.row(
        _btn("✅ Приду", Remind(action="ok", booking_id=booking_id).pack()),
        _btn("🔁 Перенести", Mine(action="resched", booking_id=booking_id).pack()),
    )
    kb.row(_btn("❌ Не смогу прийти", Mine(action="cancel", booking_id=booking_id).pack()))
    return kb.as_markup()


def offer_kb(offer_id: int) -> InlineKeyboardMarkup:
    kb = InlineKeyboardBuilder()
    kb.row(
        _btn("✅ Да, хочу!", OfferCb(action="yes", offer_id=offer_id).pack()),
        _btn("Нет, спасибо", OfferCb(action="no", offer_id=offer_id).pack()),
    )
    return kb.as_markup()


def return_kb(master_id: str, master_name: str, service_id: str) -> InlineKeyboardMarkup:
    kb = InlineKeyboardBuilder()
    kb.row(_btn(f"💈 Записаться снова · {master_name}", Ret(master_id=master_id, service_id=service_id).pack()))
    return kb.as_markup()


def admin_kb() -> InlineKeyboardMarkup:
    kb = InlineKeyboardBuilder()
    kb.row(_btn("📅 Сегодня", Adm(action="day", value="0").pack()), _btn("📅 Завтра", Adm(action="day", value="1").pack()))
    kb.row(_btn("📊 Отчёт за сегодня", Adm(action="report").pack()))
    kb.row(_btn("➕ Записать клиента вручную", Adm(action="manual").pack()))
    kb.row(_btn("⛔ Закрыть время мастера", Adm(action="block").pack()))
    kb.row(_btn("📣 Рассылка клиентам", Adm(action="broadcast").pack()))
    return kb.as_markup()


def admin_day_kb(bookings_buttons: list[tuple[str, int]]) -> InlineKeyboardMarkup:
    kb = InlineKeyboardBuilder()
    for text, bid in bookings_buttons:
        kb.row(_btn(f"✕ {text}", Adm(action="cancel", value=str(bid)).pack()))
    kb.row(_btn("← В меню", Adm(action="menu").pack()))
    return kb.as_markup()


def admin_confirm_cancel_kb(booking_id: int) -> InlineKeyboardMarkup:
    kb = InlineKeyboardBuilder()
    kb.row(
        _btn("Да, отменить запись", Adm(action="cancel_yes", value=str(booking_id)).pack()),
        _btn("Нет", Adm(action="menu").pack()),
    )
    return kb.as_markup()


def admin_pick_kb(items: list[tuple[str, str]], action: str, cols: int = 2) -> InlineKeyboardMarkup:
    kb = InlineKeyboardBuilder()
    for text, value in items:
        kb.button(text=text, callback_data=Adm(action=action, value=value))
    kb.adjust(cols)
    kb.row(_btn("← В меню", Adm(action="menu").pack()))
    return kb.as_markup()


def broadcast_confirm_kb() -> InlineKeyboardMarkup:
    kb = InlineKeyboardBuilder()
    kb.row(
        _btn("📣 Отправить всем", Adm(action="broadcast_go").pack()),
        _btn("Отмена", Adm(action="menu").pack()),
    )
    return kb.as_markup()
