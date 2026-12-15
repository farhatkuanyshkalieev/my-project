"""Сценарий записи: мастер → услуга → день → время → подтверждение.

Форма сама спрашивает только то, чего ещё не знает. Поэтому в неё можно войти
с любыми заранее известными полями: из кнопки, из ссылки «записаться к Ахмеду»,
из напоминания «пора освежить стрижку» или из ИИ-чата («есть место на 18:00?»).
"""

from __future__ import annotations

import logging
import re
from datetime import date

from aiogram import F, Router
from aiogram.exceptions import TelegramBadRequest
from aiogram.fsm.context import FSMContext
from aiogram.fsm.state import State, StatesGroup
from aiogram.types import CallbackQuery, Message
from html import escape

from .. import texts
from ..keyboards import (
    ANY_MASTER,
    BTN_SKIP_PHONE,
    Book,
    booking_kb,
    confirm_kb,
    days_kb,
    main_menu,
    masters_kb,
    phone_request,
    services_kb,
    times_kb,
)
from ..service import BookingService
from ..timeutil import at, day_text, parse_hm

log = logging.getLogger(__name__)
router = Router(name="booking")

STEPS = ["master_id", "service_id", "day", "time"]


class Flow(StatesGroup):
    choosing = State()
    phone = State()
    admin_name = State()


async def start_flow(target: Message | CallbackQuery, state: FSMContext, svc: BookingService, **preset) -> None:
    await state.clear()
    await state.set_state(Flow.choosing)
    await state.set_data({"source": "bot", **{k: v for k, v in preset.items() if v is not None}})
    await render(target, state, svc, new=True)


async def _show(target: Message | CallbackQuery, text: str, kb, new: bool) -> None:
    if isinstance(target, CallbackQuery):
        if not new:
            try:
                await target.message.edit_text(text, reply_markup=kb)
                return
            except TelegramBadRequest as e:
                if "not modified" in str(e):
                    return
        await target.message.answer(text, reply_markup=kb)
    else:
        await target.answer(text, reply_markup=kb)


def _header(svc: BookingService, data: dict) -> str:
    cfg = svc.cfg
    parts = []
    if data.get("reschedule_id"):
        parts.append("🔁 <b>Перенос записи</b>")
    if data.get("admin"):
        parts.append("➕ <b>Запись клиента вручную</b>")
    m = data.get("master_id")
    if m:
        parts.append(f"👤 Мастер: {'любой свободный' if m == ANY_MASTER else escape(cfg.master(m).name)}")
    if data.get("service_id"):
        parts.append(f"💈 {escape(cfg.service(data['service_id']).name)}")
    if data.get("day"):
        parts.append(f"🗓 {day_text(date.fromisoformat(data['day']), svc.today()).capitalize()}")
    return "\n".join(parts) + ("\n\n" if parts else "")


async def render(target, state: FSMContext, svc: BookingService, new: bool = False, note: str = "") -> None:
    cfg = svc.cfg
    data = await state.get_data()

    # Чистим несовместимые/устаревшие значения
    m, s = data.get("master_id"), data.get("service_id")
    if m and m != ANY_MASTER and not cfg.master(m):
        data["master_id"] = m = None
    if s and not cfg.service(s):
        data["service_id"] = s = None
    if m and m != ANY_MASTER and s and not cfg.master(m).does(s):
        data["service_id"] = s = None
    if data.get("day") and date.fromisoformat(data["day"]) < svc.today():
        data["day"] = None

    # Автовыбор, если вариант всего один
    if not m:
        options = cfg.masters_for(s)
        if len(options) == 1:
            data["master_id"] = m = options[0].id
    if m and not s:
        options = cfg.services_for(None if m == ANY_MASTER else m)
        if len(options) == 1:
            data["service_id"] = s = options[0].id
    await state.set_data(data)

    note = f"{note}\n\n" if note else ""
    if not m:
        await _show(target, f"{note}{_header(svc, data)}Выберите мастера:", masters_kb(cfg, s), new)
        return
    if not s:
        await _show(target, f"{note}{_header(svc, data)}Выберите услугу:", services_kb(cfg, m), new)
        return
    if not data.get("day"):
        days = await svc.available_days(m, s)
        if not days:
            data["day"] = svc.today().isoformat()
            await state.set_data(data)
            await _show(
                target,
                f"{note}{_header(svc, data)}😔 На ближайшие {cfg.days_ahead} дней у этого мастера всё занято. "
                "Можно выбрать другого мастера или встать в лист ожидания.",
                times_kb([]),
                new,
            )
            return
        await _show(target, f"{note}{_header(svc, data)}Выберите день:", days_kb(days, svc.today()), new)
        return

    day = date.fromisoformat(data["day"])
    if not data.get("time"):
        slots = await svc.slots(m, s, day)
        want = data.pop("want_time", None)
        await state.set_data(data)
        if want and (wt := parse_hm(want)):
            want_dt = at(day, wt, cfg.tz)
            if want_dt in slots:
                data["time"] = want
                await state.set_data(data)
                await render(target, state, svc, new, note=f"{note}Да, есть! ✅".strip())
                return
            if slots:
                near = sorted(slots, key=lambda x: abs((x - want_dt).total_seconds()))[:8]
                await _show(
                    target,
                    f"{note}{_header(svc, data)}На {want} {day_text(day, svc.today())} уже занято 😔\n"
                    "Ближайшее свободное время:",
                    times_kb(sorted(near)),
                    new,
                )
                return
        if not slots:
            await _show(
                target,
                f"{note}{_header(svc, data)}😔 На {day_text(day, svc.today())} свободного времени нет. "
                "Нажмите «Назад», чтобы выбрать другой день, или встаньте в лист ожидания: "
                "если кто-то отменит запись, я сразу напишу.",
                times_kb([]),
                new,
            )
            return
        await _show(target, f"{note}{_header(svc, data)}Выберите время:", times_kb(slots), new)
        return

    start = at(day, parse_hm(data["time"]), cfg.tz)
    master_id = m
    if m == ANY_MASTER:
        master_id = await svc.pick_master(s, start)
    elif start not in await svc.free_slots(m, s, day, data.get("reschedule_id")):
        master_id = None
    if not master_id:
        data["time"] = None
        await state.set_data(data)
        await render(target, state, svc, new, note="😔 Это время только что заняли, выберите другое.")
        return
    data["resolved_master"] = master_id
    await state.set_data(data)
    title = "Проверьте перенос:" if data.get("reschedule_id") else "Проверьте запись:"
    await _show(
        target,
        f"{note}<b>{title}</b>\n\n{texts.summary(cfg, master_id, s, start, svc.today())}",
        confirm_kb(),
        new,
    )


# ---------- кнопки сценария ----------

@router.callback_query(Book.filter(F.action == "master"))
async def pick_master(cq: CallbackQuery, callback_data: Book, state: FSMContext, svc: BookingService):
    data = await state.get_data()
    keep_day = data.get("day") if data.get("want_time") else None  # пришли из ИИ-чата с датой и временем
    data.update(master_id=callback_data.value, day=keep_day, time=None)
    await state.set_state(Flow.choosing)
    await state.set_data(data)
    await render(cq, state, svc)
    await cq.answer()


@router.callback_query(Book.filter(F.action == "service"))
async def pick_service(cq: CallbackQuery, callback_data: Book, state: FSMContext, svc: BookingService):
    data = await state.get_data()
    data.update(service_id=callback_data.value, day=data.get("day") if data.get("want_time") else None, time=None)
    await state.set_state(Flow.choosing)
    await state.set_data(data)
    await render(cq, state, svc)
    await cq.answer()


@router.callback_query(Book.filter(F.action == "day"))
async def pick_day(cq: CallbackQuery, callback_data: Book, state: FSMContext, svc: BookingService):
    v = callback_data.value
    data = await state.get_data()
    data.update(day=f"{v[:4]}-{v[4:6]}-{v[6:]}", time=None)
    await state.set_data(data)
    await render(cq, state, svc)
    await cq.answer()


@router.callback_query(Book.filter(F.action == "time"))
async def pick_time(cq: CallbackQuery, callback_data: Book, state: FSMContext, svc: BookingService):
    v = callback_data.value
    data = await state.get_data()
    if not data.get("day"):
        await cq.answer("Сессия устарела, начните заново", show_alert=True)
        return
    data.update(time=f"{v[:2]}:{v[2:]}")
    await state.set_data(data)
    await render(cq, state, svc)
    await cq.answer()


@router.callback_query(Book.filter(F.action == "back"))
async def go_back(cq: CallbackQuery, state: FSMContext, svc: BookingService):
    data = await state.get_data()
    data.pop("want_time", None)
    for key in reversed(STEPS):
        if data.get(key):
            data[key] = None
            break
    await state.set_data(data)
    await render(cq, state, svc)
    await cq.answer()


@router.callback_query(Book.filter(F.action == "stop"))
async def stop(cq: CallbackQuery, state: FSMContext):
    await state.clear()
    await cq.message.edit_text("Хорошо, ничего не записываю. Если что, я здесь 👋")
    await cq.answer()


@router.callback_query(Book.filter(F.action == "wait"))
async def join_wait(cq: CallbackQuery, state: FSMContext, svc: BookingService):
    data = await state.get_data()
    if not (data.get("service_id") and data.get("day")) or data.get("admin"):
        await cq.answer("Сначала выберите день", show_alert=True)
        return
    day = date.fromisoformat(data["day"])
    await svc.join_waitlist(
        cq.from_user.id, data.get("master_id"), data["service_id"], day, booking_id=data.get("reschedule_id")
    )
    await state.clear()
    await cq.message.edit_text(
        f"🔔 Готово! Вы в листе ожидания на {day_text(day, svc.today())}.\n"
        "Как только кто-то отменит запись, я сразу пришлю предложение, кто первый нажмёт, того и время."
    )
    await cq.answer()


@router.callback_query(Book.filter(F.action == "confirm"))
async def confirm(cq: CallbackQuery, state: FSMContext, svc: BookingService):
    data = await state.get_data()
    if not data.get("time") or not data.get("resolved_master"):
        await cq.answer("Сессия устарела, начните заново", show_alert=True)
        return
    await cq.answer()
    if data.get("admin"):
        await state.set_state(Flow.admin_name)
        await cq.message.edit_text("Как зовут клиента? Можно сразу с телефоном, например: <i>Марат +7 701 123 45 67</i>")
        return
    client = await svc.db.get_client(cq.from_user.id)
    if svc.cfg.ask_phone and not data.get("reschedule_id") and not (client and client.phone):
        await state.set_state(Flow.phone)
        await cq.message.edit_text(f"{texts.summary(svc.cfg, data['resolved_master'], data['service_id'], _start(svc, data), svc.today())}")
        await cq.message.answer(
            "Последний шаг: оставьте номер телефона, чтобы мастер мог связаться, если что-то изменится 📱",
            reply_markup=phone_request(),
        )
        return
    await cq.message.edit_reply_markup(reply_markup=None)
    await finish(cq.message, cq.from_user.id, state, svc)


def _start(svc: BookingService, data: dict):
    return at(date.fromisoformat(data["day"]), parse_hm(data["time"]), svc.cfg.tz)


async def finish(msg: Message, user_id: int, state: FSMContext, svc: BookingService, after_phone: bool = False):
    data = await state.get_data()
    start = _start(svc, data)
    if data.get("reschedule_id"):
        b = await svc.reschedule(
            data["reschedule_id"], master_id=data["resolved_master"], service_id=data["service_id"],
            start=start, source=data.get("source", "bot"),
        )
    else:
        client = await svc.db.get_client(user_id)
        b = await svc.create_booking(
            client_tg_id=user_id,
            client_name=client.name if client else "Клиент",
            client_phone=client.phone if client else None,
            master_id=data["resolved_master"],
            service_id=data["service_id"],
            start=start,
            source=data.get("source", "bot"),
        )
    is_admin = user_id in svc.owner_ids
    if not b:
        data["time"] = None
        await state.set_state(Flow.choosing)
        await state.set_data(data)
        if after_phone:
            await msg.answer("Спасибо!", reply_markup=main_menu(is_admin))
        await render(msg, state, svc, new=True, note="😔 Пока вы подтверждали, это время заняли. Выберите другое:")
        return
    await state.clear()
    if after_phone:
        await msg.answer("Спасибо! 🙌", reply_markup=main_menu(is_admin))
    title = texts.booked(svc.cfg, b, svc.today())
    if data.get("reschedule_id"):
        title = title.replace("Вы записаны!", "Запись перенесена!")
    await msg.answer(title, reply_markup=booking_kb(b.id))


# ---------- телефон ----------

@router.message(Flow.phone, F.contact)
async def got_contact(message: Message, state: FSMContext, svc: BookingService):
    if message.contact.user_id and message.contact.user_id != message.from_user.id:
        await message.answer("Пожалуйста, отправьте свой номер кнопкой ниже 👇", reply_markup=phone_request())
        return
    await svc.db.set_client_phone(message.from_user.id, message.contact.phone_number)
    await finish(message, message.from_user.id, state, svc, after_phone=True)


@router.message(Flow.phone, F.text == BTN_SKIP_PHONE)
async def skip_phone(message: Message, state: FSMContext, svc: BookingService):
    await finish(message, message.from_user.id, state, svc, after_phone=True)


@router.message(Flow.phone, F.text)
async def typed_phone(message: Message, state: FSMContext, svc: BookingService):
    digits = re.sub(r"\D", "", message.text)
    if len(digits) < 10:
        await message.answer("Не похоже на номер 🤔 Отправьте его кнопкой ниже или нажмите «Пропустить».",
                             reply_markup=phone_request())
        return
    await svc.db.set_client_phone(message.from_user.id, message.text.strip()[:32])
    await finish(message, message.from_user.id, state, svc, after_phone=True)


# ---------- ручная запись администратором ----------

@router.message(Flow.admin_name, F.text)
async def admin_client_name(message: Message, state: FSMContext, svc: BookingService):
    if message.from_user.id not in svc.owner_ids:
        await state.clear()
        return
    data = await state.get_data()
    raw = message.text.strip()[:100]
    phone_match = re.search(r"\+?\d[\d\s\-()]{8,}\d", raw)
    phone = phone_match.group(0) if phone_match else None
    name = (raw.replace(phone, "") if phone else raw).strip(" ,-") or "Клиент"
    b = await svc.create_booking(
        client_tg_id=None, client_name=name, client_phone=phone, master_id=data["resolved_master"],
        service_id=data["service_id"], start=_start(svc, data), source="admin", notify_staff=False,
    )
    if not b:
        data["time"] = None
        await state.set_state(Flow.choosing)
        await state.set_data(data)
        await render(message, state, svc, new=True, note="😔 Это время уже занято, выберите другое:")
        return
    await state.clear()
    await message.answer(
        f"✅ Записал: <b>{escape(name)}</b>\n\n{texts.summary(svc.cfg, b.master_id, b.service_id, _start(svc, data), svc.today())}"
    )

