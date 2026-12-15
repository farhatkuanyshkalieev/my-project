"""Свободный текст клиента → ИИ разбирает → бот показывает реальные свободные окна."""

from __future__ import annotations

import logging
from html import escape

from aiogram import F, Router
from aiogram.enums import ChatAction
from aiogram.filters import StateFilter
from aiogram.fsm.context import FSMContext
from aiogram.types import Message

from ..ai import AIUnavailable, IntentParser
from ..keyboards import ANY_MASTER, main_menu
from ..service import BookingService
from ..timeutil import hm
from .booking import Flow, start_flow
from .client import show_my_bookings

log = logging.getLogger(__name__)
router = Router(name="ai_chat")


@router.message(StateFilter(None, Flow.choosing), F.text, ~F.text.startswith("/"))
async def free_text(message: Message, state: FSMContext, svc: BookingService, ai: IntentParser | None):
    is_admin = message.from_user.id in svc.owner_ids
    if ai is None:
        await message.answer("Я понимаю кнопки ниже 👇 Нажмите «💈 Записаться», чтобы выбрать время.",
                             reply_markup=main_menu(is_admin))
        return
    if not ai.allow(message.from_user.id):
        await message.answer("Слишком много сообщений подряд 🙈 Воспользуйтесь кнопками ниже.",
                             reply_markup=main_menu(is_admin))
        return

    await message.bot.send_chat_action(message.chat.id, ChatAction.TYPING)
    try:
        intent = await ai.parse(message.text, svc.now())
    except AIUnavailable as e:
        log.warning("AI unavailable: %s", e)
        await message.answer("Не получилось разобрать сообщение 🙈 Воспользуйтесь кнопками ниже.",
                             reply_markup=main_menu(is_admin))
        return

    if intent.intent in ("book", "availability"):
        master_id = intent.master_id
        if not master_id and intent.time and len(svc.cfg.masters) > 1:
            master_id = ANY_MASTER  # «есть место на 18:00?» — ищем у любого мастера
        await start_flow(
            message, state, svc,
            master_id=master_id,
            service_id=intent.service_id,
            day=intent.day.isoformat() if intent.day else None,
            want_time=hm(intent.time) if intent.time and intent.day else None,
            source="ai",
        )
        return

    await state.clear()
    if intent.intent in ("my_bookings", "cancel", "reschedule"):
        hint = {
            "cancel": "Вот ваши записи. Нажмите «❌ Отменить» под нужной 👇",
            "reschedule": "Вот ваши записи. Нажмите «🔁 Перенести» под нужной 👇",
        }.get(intent.intent, "")
        await show_my_bookings(message, svc, note=hint)
        return

    await message.answer(escape(intent.reply or "Чем могу помочь? Можно записаться кнопкой ниже 👇"),
                         reply_markup=main_menu(is_admin))
