"""Панель владельца: расписание, отчёт, ручная запись, закрытие времени, рассылка. И /schedule для мастеров."""

from __future__ import annotations

import asyncio
import logging
from datetime import date, datetime, timedelta
from html import escape

from aiogram import F, Router
from aiogram.filters import Command, Filter, StateFilter
from aiogram.fsm.context import FSMContext
from aiogram.fsm.state import State, StatesGroup
from aiogram.types import CallbackQuery, Message, TelegramObject

from .. import texts
from ..keyboards import (
    BTN_ADMIN,
    Adm,
    admin_confirm_cancel_kb,
    admin_day_kb,
    admin_kb,
    admin_pick_kb,
    broadcast_confirm_kb,
)
from ..service import BookingService
from ..timeutil import at, day_label, from_ts, hm, to_ts
from .booking import start_flow

log = logging.getLogger(__name__)
router = Router(name="admin")


class IsOwner(Filter):
    async def __call__(self, event: TelegramObject, svc: BookingService) -> bool:
        user = getattr(event, "from_user", None)
        return bool(user and user.id in svc.owner_ids)


router.message.filter(IsOwner())
router.callback_query.filter(IsOwner())


class AdminFlow(StatesGroup):
    broadcast = State()


@router.message(Command("admin"))
@router.message(F.text == BTN_ADMIN)
async def admin_menu(message: Message, state: FSMContext):
    await state.clear()
    await message.answer("⚙️ <b>Управление барбершопом</b>", reply_markup=admin_kb())


@router.callback_query(Adm.filter(F.action == "menu"))
async def back_menu(cq: CallbackQuery, state: FSMContext):
    await state.clear()
    await cq.message.edit_text("⚙️ <b>Управление барбершопом</b>", reply_markup=admin_kb())
    await cq.answer()


@router.callback_query(Adm.filter(F.action == "day"))
async def show_day(cq: CallbackQuery, callback_data: Adm, svc: BookingService):
    day = svc.today() + timedelta(days=int(callback_data.value or 0))
    text, buttons = await svc.day_schedule(day)
    if buttons:
        text += "\n\nНажмите на запись, чтобы отменить её:"
    await cq.message.edit_text(text, reply_markup=admin_day_kb(buttons))
    await cq.answer()


@router.callback_query(Adm.filter(F.action == "cancel"))
async def ask_cancel(cq: CallbackQuery, callback_data: Adm, svc: BookingService):
    b = await svc.db.get_booking(int(callback_data.value))
    if not b or b.status != "booked":
        await cq.answer("Запись уже неактуальна", show_alert=True)
        return
    await cq.message.edit_text(
        f"Отменить запись клиента <b>{escape(b.client_name)}</b>?\n\n{texts.booking_line(svc.cfg, b, svc.today())}\n\n"
        "Клиент получит уведомление, а освободившееся время уйдёт листу ожидания.",
        reply_markup=admin_confirm_cancel_kb(b.id),
    )
    await cq.answer()


@router.callback_query(Adm.filter(F.action == "cancel_yes"))
async def do_cancel(cq: CallbackQuery, callback_data: Adm, svc: BookingService):
    b = await svc.cancel_booking(int(callback_data.value), notify=False)
    if not b:
        await cq.answer("Запись уже неактуальна", show_alert=True)
        return
    if b.client_tg_id:
        await svc.notifier.send(
            b.client_tg_id,
            f"😔 К сожалению, ваша запись отменена барбершопом:\n{texts.booking_line(svc.cfg, b, svc.today())}\n\n"
            "Приносим извинения! Нажмите «💈 Записаться», чтобы выбрать другое время.",
        )
    await cq.message.edit_text(f"Запись {escape(b.client_name)} отменена.", reply_markup=admin_kb())
    await cq.answer()


@router.callback_query(Adm.filter(F.action == "report"))
async def report(cq: CallbackQuery, svc: BookingService):
    await cq.message.answer(await svc.build_report(svc.today()))
    await cq.answer()


@router.callback_query(Adm.filter(F.action == "manual"))
async def manual(cq: CallbackQuery, state: FSMContext, svc: BookingService):
    await cq.answer()
    await start_flow(cq, state, svc, admin=True, source="admin")


# ---------- закрыть время мастера ----------

@router.callback_query(Adm.filter(F.action == "block"))
async def block_master(cq: CallbackQuery, svc: BookingService):
    items = [(m.name, m.id) for m in svc.cfg.masters]
    await cq.message.edit_text("⛔ Чьё время закрыть?", reply_markup=admin_pick_kb(items, "block_m"))
    await cq.answer()


@router.callback_query(Adm.filter(F.action == "block_m"))
async def block_day(cq: CallbackQuery, callback_data: Adm, svc: BookingService):
    m = svc.cfg.master(callback_data.value)
    today = svc.today()
    items = []
    for i in range(svc.cfg.days_ahead + 1):
        d = today + timedelta(days=i)
        if svc.work_hours(m, d):
            items.append((day_label(d, today), f"{m.id}|{d:%Y%m%d}"))
    await cq.message.edit_text(f"⛔ {escape(m.name)}: какой день?", reply_markup=admin_pick_kb(items, "block_d", 3))
    await cq.answer()


@router.callback_query(Adm.filter(F.action == "block_d"))
async def block_start(cq: CallbackQuery, callback_data: Adm, svc: BookingService):
    master_id, d = callback_data.value.split("|")
    m, day = svc.cfg.master(master_id), datetime.strptime(d, "%Y%m%d").date()
    open_dt, close_dt = svc.work_hours(m, day)
    items = [("🚫 Весь день", f"{master_id}|{d}|day")]
    t = open_dt
    while t < close_dt:
        items.append((hm(t), f"{master_id}|{d}|{t:%H%M}"))
        t += timedelta(minutes=60)
    await cq.message.edit_text(f"⛔ {escape(m.name)}, {day:%d.%m}: с какого времени?",
                               reply_markup=admin_pick_kb(items, "block_t", 4))
    await cq.answer()


@router.callback_query(Adm.filter(F.action == "block_t"))
async def block_len(cq: CallbackQuery, callback_data: Adm, svc: BookingService):
    master_id, d, start = callback_data.value.split("|")
    if start == "day":
        await _do_block(cq, svc, master_id, d, "day", "end")
        return
    items = [("1 час", "60"), ("2 часа", "120"), ("3 часа", "180"), ("До конца дня", "end")]
    items = [(t, f"{master_id}|{d}|{start}|{v}") for t, v in items]
    await cq.message.edit_text("⛔ На сколько закрыть?", reply_markup=admin_pick_kb(items, "block_go"))
    await cq.answer()


@router.callback_query(Adm.filter(F.action == "block_go"))
async def block_go(cq: CallbackQuery, callback_data: Adm, svc: BookingService):
    master_id, d, start, length = callback_data.value.split("|")
    await _do_block(cq, svc, master_id, d, start, length)


async def _do_block(cq: CallbackQuery, svc: BookingService, master_id: str, d: str, start: str, length: str):
    m, day = svc.cfg.master(master_id), datetime.strptime(d, "%Y%m%d").date()
    open_dt, close_dt = svc.work_hours(m, day)
    s = open_dt if start == "day" else at(day, datetime.strptime(start, "%H%M").time(), svc.cfg.tz)
    e = close_dt if length == "end" else min(close_dt, s + timedelta(minutes=int(length)))
    await svc.block_time(master_id, s, e, "закрыто администратором")
    clash = await svc.db.busy_bookings(master_id, to_ts(s), to_ts(e))
    warn = ""
    if clash:
        names = ", ".join(f"{hm(from_ts(b.start_ts, svc.cfg.tz))} {escape(b.client_name)}" for b in clash)
        warn = f"\n\n⚠️ На это время уже есть записи: {names}. Их нужно отменить вручную в «Сегодня/Завтра»."
    await cq.message.edit_text(
        f"⛔ Закрыто: {escape(m.name)}, {day:%d.%m} {hm(s)}–{hm(e)}. Клиенты не смогут записаться.{warn}",
        reply_markup=admin_kb(),
    )
    await cq.answer()


# ---------- рассылка ----------

@router.callback_query(Adm.filter(F.action == "broadcast"))
async def broadcast_ask(cq: CallbackQuery, state: FSMContext, svc: BookingService):
    n = len(await svc.db.active_client_ids())
    await state.set_state(AdminFlow.broadcast)
    await cq.message.edit_text(
        f"📣 Напишите текст рассылки (получат {n} клиентов).\n"
        "Например: <i>«Во вторник −20% на стрижку + бороду! Записывайтесь 👇»</i>"
    )
    await cq.answer()


@router.message(StateFilter(AdminFlow.broadcast), F.text)
async def broadcast_preview(message: Message, state: FSMContext):
    await state.update_data(text=message.html_text)
    await message.answer(f"Так будет выглядеть сообщение:\n\n{message.html_text}", reply_markup=broadcast_confirm_kb())


@router.callback_query(Adm.filter(F.action == "broadcast_go"))
async def broadcast_go(cq: CallbackQuery, state: FSMContext, svc: BookingService):
    data = await state.get_data()
    await state.clear()
    text = data.get("text")
    if not text:
        await cq.answer("Текст не найден, начните заново", show_alert=True)
        return
    await cq.message.edit_text("📣 Рассылка запущена, пришлю итог, когда закончу.")
    await cq.answer()

    async def run():
        ok, fail = await svc.broadcast(text)
        await cq.message.answer(f"📣 Рассылка завершена: доставлено {ok}, не доставлено {fail}.")

    asyncio.create_task(run())


# ---------- расписание для мастеров ----------

master_router = Router(name="masters")


@master_router.message(Command("schedule"))
async def schedule(message: Message, svc: BookingService):
    uid = message.from_user.id
    days = [svc.today(), svc.today() + timedelta(days=1)]
    if uid in svc.owner_ids:
        for d in days:
            text, _ = await svc.day_schedule(d)
            await message.answer(text)
        return
    master = next((m for m in svc.cfg.masters if m.telegram_id == uid), None)
    if not master:
        await message.answer("Эта команда для мастеров и владельца.")
        return
    for d in days:
        await message.answer(await _master_day(svc, master.id, d))


async def _master_day(svc: BookingService, master_id: str, day: date) -> str:
    start_ts, end_ts = svc.day_bounds(day)
    bookings = [b for b in await svc.db.bookings_between(start_ts, end_ts) if b.master_id == master_id]
    lines = [texts.day_header(day, svc.today()), ""]
    for b in bookings:
        svc_name = svc.cfg.service(b.service_id).name if svc.cfg.service(b.service_id) else b.service_id
        phone = f" · {escape(b.client_phone)}" if b.client_phone else ""
        lines.append(f"{'✅' if b.confirmed else '•'} {hm(from_ts(b.start_ts, svc.cfg.tz))} "
                     f"{escape(b.client_name)} — {escape(svc_name)}{phone}")
    if not bookings:
        lines.append("Записей нет.")
    return "\n".join(lines)
