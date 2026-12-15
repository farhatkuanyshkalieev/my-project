"""Запуск: python -m barberbot"""

from __future__ import annotations

import asyncio
import logging
import sys
from typing import Any, Awaitable, Callable

from aiogram import BaseMiddleware, Bot, Dispatcher
from aiogram.client.default import DefaultBotProperties
from aiogram.enums import ParseMode
from aiogram.exceptions import TelegramBadRequest, TelegramForbiddenError, TelegramRetryAfter
from aiogram.fsm.storage.memory import MemoryStorage
from aiogram.types import BotCommand, TelegramObject

from .ai import IntentParser
from .config import ConfigError, Settings, load_config
from .db import Database
from .handlers import admin, ai_chat, booking, client
from .service import BookingService

log = logging.getLogger("barberbot")


class TelegramNotifier:
    """Отправка сообщений из фоновых задач. Не падает, если клиент заблокировал бота."""

    def __init__(self, bot: Bot):
        self.bot = bot

    async def send(self, chat_id: int, text: str, reply_markup=None) -> int | None:
        for attempt in range(2):
            try:
                msg = await self.bot.send_message(chat_id, text, reply_markup=reply_markup)
                return msg.message_id
            except TelegramRetryAfter as e:
                await asyncio.sleep(e.retry_after + 0.5)
            except (TelegramForbiddenError, TelegramBadRequest) as e:
                log.info("Не удалось написать %s: %s", chat_id, e)
                return None
        return None

    async def edit(self, chat_id: int, message_id: int, text: str, reply_markup=None) -> None:
        try:
            await self.bot.edit_message_text(text, chat_id=chat_id, message_id=message_id, reply_markup=reply_markup)
        except (TelegramForbiddenError, TelegramBadRequest) as e:
            log.info("Не удалось изменить сообщение %s/%s: %s", chat_id, message_id, e)


class ClientMiddleware(BaseMiddleware):
    """Запоминает каждого, кто пишет боту: нужно для напоминаний, возврата и рассылок."""

    def __init__(self, svc: BookingService):
        self.svc = svc

    async def __call__(
        self,
        handler: Callable[[TelegramObject, dict[str, Any]], Awaitable[Any]],
        event: TelegramObject,
        data: dict[str, Any],
    ) -> Any:
        user = data.get("event_from_user")
        chat = data.get("event_chat")
        if user and not user.is_bot and (chat is None or chat.type == "private"):
            await self.svc.touch_client(user.id, user.full_name, user.username)
        return await handler(event, data)


ROUTERS = [admin.router, admin.master_router, client.router, booking.router, ai_chat.router]


def build_dispatcher(svc: BookingService, ai: IntentParser | None, owner_code: str = "") -> Dispatcher:
    dp = Dispatcher(storage=MemoryStorage(), svc=svc, ai=ai, owner_code=owner_code)
    dp.message.outer_middleware(ClientMiddleware(svc))
    dp.callback_query.outer_middleware(ClientMiddleware(svc))
    dp.include_routers(*ROUTERS)
    return dp


async def ticker(svc: BookingService, interval: int = 60) -> None:
    while True:
        try:
            await svc.tick()
        except Exception:  # noqa: BLE001
            log.exception("Ошибка в фоновой задаче")
        await asyncio.sleep(interval)


async def main() -> None:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
    try:
        settings = Settings.from_env()
        cfg = load_config(settings.config_path)
    except (ConfigError, FileNotFoundError) as e:
        log.error("Ошибка настройки: %s", e)
        sys.exit(1)
    db = await Database.open(settings.db_path)
    bot = Bot(settings.bot_token, default=DefaultBotProperties(parse_mode=ParseMode.HTML))
    svc = BookingService(db, cfg, TelegramNotifier(bot), settings.owner_ids)
    await svc.load_owners()
    if not svc.owner_ids:
        if settings.owner_code:
            log.warning("Владелец не подключён: отправьте боту /owner %s", settings.owner_code)
        else:
            log.warning("OWNER_IDS не задан: отчёты и панель управления никому не придут")
    ai = IntentParser(cfg, model=settings.ai_model) if settings.ai_enabled else None
    log.info("Барбершоп «%s»: мастеров %d, услуг %d. ИИ-чат: %s",
             cfg.name, len(cfg.masters), len(cfg.services), settings.ai_model if ai else "выключен")

    dp = build_dispatcher(svc, ai, settings.owner_code)
    task: asyncio.Task | None = None
    try:
        await bot.set_my_commands([
            BotCommand(command="start", description="Главное меню"),
            BotCommand(command="book", description="Записаться"),
            BotCommand(command="my", description="Мои записи"),
            BotCommand(command="info", description="Цены и контакты"),
        ])
        task = asyncio.create_task(ticker(svc))
        await dp.start_polling(bot, allowed_updates=dp.resolve_used_update_types())
    finally:
        if task:
            task.cancel()
        await db.close()
        await bot.session.close()

if __name__ == "__main__":
    asyncio.run(main())
