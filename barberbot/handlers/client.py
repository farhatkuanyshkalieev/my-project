"""Старт, меню, «Мои записи», напоминания, лист ожидания, возврат клиентов."""

from __future__ import annotations

import secrets

from aiogram import F, Router
from aiogram.filters import Command, CommandObject, CommandStart
from aiogram.fsm.context import FSMContext
from aiogram.types import CallbackQuery, Message

from .. import texts
from ..keyboards import (
    BTN_BOOK,
    BTN_INFO,
    BTN_MY,
    Mine,
    OfferCb,
    Remind,
    Ret,
    booking_kb,
    cancel_confirm_kb,
    main_menu,
)
from ..service import BookingService
from ..timeutil import day_text, from_ts
from .booking import start_flow

router = Router(name="client")


@router.message(CommandStart())
async def cmd_start(message: Message, command: CommandObject, state: FSMContext, svc: BookingService):
    await state.clear()
    is_admin = message.from_user.id in svc.owner_ids
    await message.answer(texts.welcome(svc.cfg, message.from_user.first_name or "друг"), reply_markup=main_menu(is_admin))
    # Ссылка вида t.me/<бот>?start=ahmed сразу открывает запись к мастеру (удобно для Instagram)
    payload = (command.args or "").strip()
    if payload and svc.cfg.master(payload):
        await start_flow(message, state, svc, master_id=payload, source="bot")


@router.message(Command("book"))
@router.message(F.text == BTN_BOOK)
async def cmd_book(message: Message, state: FSMContext, svc: BookingService):
    await start_flow(message, state, svc)


@router.message(Command("info"))
@router.message(F.text == BTN_INFO)
async def cmd_info(message: Message, svc: BookingService):
    await message.answer(texts.info(svc.cfg))


@router.message(Command("id"))
async def cmd_id(message: Message):
    """Помогает при настройке: владелец и мастера узнают свой Telegram ID прямо в боте."""
    await message.answer(
        f"Ваш Telegram ID: <code>{message.from_user.id}</code>\n\n"
        "Его вписывают в .env (OWNER_IDS) для владельца или в config.yaml (telegram_id) для мастера."
    )


@router.message(Command("owner"))
async def cmd_owner(message: Message, command: CommandObject, svc: BookingService, owner_code: str = ""):
    """Подключение владельца прямо из Telegram по коду из .env (OWNER_CODE)."""
    code = (command.args or "").strip()
    if not owner_code or not code or not secrets.compare_digest(code, owner_code):
        await message.answer("Неверный код. Код владельца выдаёт мастер настройки (строка OWNER_CODE в .env).")
        return
    await svc.add_owner(message.from_user.id)
    await message.answer(
        "✅ Вы подключены как владелец. Теперь вам доступна кнопка «⚙️ Управление», "
        "будут приходить уведомления о записях и ежедневный отчёт.",
        reply_markup=main_menu(True),
    )


@router.message(Command("help"))
async def cmd_help(message: Message):
    await message.answer(
        "Что я умею:\n"
        "• 💈 Записаться к мастеру\n"
        "• 📋 Показать, перенести или отменить ваши записи\n"
        "• ⏰ Напомнить о визите\n"
        "• 🔔 Сообщить, если освободится время пораньше\n\n"
        "Можно писать обычным текстом: <i>«запиши к Ахмеду на завтра в 18:00»</i>."
    )


async def show_my_bookings(message: Message, svc: BookingService, note: str = "") -> None:
    bookings = await svc.upcoming(message.chat.id)
    if note:
        await message.answer(note)
    if not bookings:
        await message.answer("У вас нет предстоящих записей. Нажмите «💈 Записаться», чтобы выбрать время.")
        return
    for b in bookings:
        await message.answer(texts.booking_line(svc.cfg, b, svc.today()), reply_markup=booking_kb(b.id))


@router.message(Command("my"))
@router.message(F.text == BTN_MY)
async def cmd_my(message: Message, state: FSMContext, svc: BookingService):
    await state.clear()
    await show_my_bookings(message, svc)


async def _own_booking(cq: CallbackQuery, svc: BookingService, booking_id: int):
    b = await svc.db.get_booking(booking_id)
    if not b or b.client_tg_id != cq.from_user.id:
        await cq.answer("Запись не найдена", show_alert=True)
        return None
    if b.status != "booked":
        await cq.answer("Эта запись уже неактуальна", show_alert=True)
        await cq.message.edit_reply_markup(reply_markup=None)
        return None
    return b


@router.callback_query(Mine.filter(F.action == "cancel"))
async def ask_cancel(cq: CallbackQuery, callback_data: Mine, svc: BookingService):
    if b := await _own_booking(cq, svc, callback_data.booking_id):
        await cq.message.edit_text(
            f"Отменить запись?\n\n{texts.booking_line(svc.cfg, b, svc.today())}", reply_markup=cancel_confirm_kb(b.id)
        )
        await cq.answer()


@router.callback_query(Mine.filter(F.action == "cancel_yes"))
async def do_cancel(cq: CallbackQuery, callback_data: Mine, svc: BookingService):
    if b := await _own_booking(cq, svc, callback_data.booking_id):
        await svc.cancel_booking(b.id)
        await cq.message.edit_text(
            f"Запись отменена.\n<s>{texts.booking_line(svc.cfg, b, svc.today())}</s>\n\nБудем ждать вас снова 🙌"
        )
        await cq.answer()


@router.callback_query(Mine.filter(F.action == "keep"))
async def keep(cq: CallbackQuery, callback_data: Mine, svc: BookingService):
    if b := await _own_booking(cq, svc, callback_data.booking_id):
        await cq.message.edit_text(texts.booking_line(svc.cfg, b, svc.today()), reply_markup=booking_kb(b.id))
        await cq.answer("Оставили 👍")


@router.callback_query(Mine.filter(F.action == "resched"))
async def resched(cq: CallbackQuery, callback_data: Mine, state: FSMContext, svc: BookingService):
    if b := await _own_booking(cq, svc, callback_data.booking_id):
        await cq.answer()
        await start_flow(cq, state, svc, master_id=b.master_id, service_id=b.service_id, reschedule_id=b.id)


@router.callback_query(Mine.filter(F.action == "earlier"))
async def earlier(cq: CallbackQuery, callback_data: Mine, svc: BookingService):
    if b := await _own_booking(cq, svc, callback_data.booking_id):
        day = from_ts(b.start_ts, svc.cfg.tz).date()
        await svc.join_waitlist(cq.from_user.id, b.master_id, b.service_id, day, booking_id=b.id)
        await cq.answer(
            f"Готово! Если {day_text(day, svc.today())} освободится время раньше, я сразу предложу перенос.",
            show_alert=True,
        )


@router.callback_query(Remind.filter(F.action == "ok"))
async def reminder_ok(cq: CallbackQuery, callback_data: Remind, svc: BookingService):
    if b := await _own_booking(cq, svc, callback_data.booking_id):
        await svc.db.set_confirmed(b.id)
        await cq.message.edit_text(f"{cq.message.html_text}\n\n✅ <b>Отлично, ждём вас!</b>")
        await cq.answer("Спасибо!")


@router.callback_query(OfferCb.filter(F.action == "yes"))
async def offer_yes(cq: CallbackQuery, callback_data: OfferCb, svc: BookingService):
    status, b = await svc.accept_offer(callback_data.offer_id, cq.from_user.id)
    if status == "ok":
        await cq.message.edit_text(texts.booked(svc.cfg, b, svc.today()), reply_markup=booking_kb(b.id, earlier=False))
        await cq.answer("Время ваше! 🎉")
    elif status == "gone":
        await cq.message.edit_text(texts.offer_gone())
        await cq.answer()
    else:
        await cq.answer("Предложение не найдено", show_alert=True)


@router.callback_query(OfferCb.filter(F.action == "no"))
async def offer_no(cq: CallbackQuery, callback_data: OfferCb, svc: BookingService):
    await svc.decline_offer(callback_data.offer_id, cq.from_user.id)
    await cq.message.edit_text("Хорошо, оставляем как есть 👌")
    await cq.answer()


@router.callback_query(Ret.filter())
async def return_book(cq: CallbackQuery, callback_data: Ret, state: FSMContext, svc: BookingService):
    await cq.answer()
    await start_flow(cq, state, svc, master_id=callback_data.master_id, service_id=callback_data.service_id,
                     source="return")
