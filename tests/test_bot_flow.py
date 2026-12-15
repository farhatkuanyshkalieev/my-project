"""Сквозные тесты: настоящие апдейты Telegram через диспетчер aiogram, API Telegram подменён."""

from __future__ import annotations

import itertools
from datetime import date, datetime, time

import pytest_asyncio
from aiogram import Bot
from aiogram.client.default import DefaultBotProperties
from aiogram.client.session.base import BaseSession
from aiogram.enums import ParseMode
from aiogram.methods import EditMessageReplyMarkup, EditMessageText, SendMessage
from aiogram.types import CallbackQuery, Chat, Contact, Message, Update, User

from barberbot.__main__ import ROUTERS, TelegramNotifier, build_dispatcher
from barberbot.ai import Intent
from barberbot.keyboards import BTN_ADMIN, BTN_BOOK, BTN_MY
from barberbot.timeutil import at

FRI = date(2026, 12, 18)
OWNER = 1
USER = 101


class FakeSession(BaseSession):
    def __init__(self):
        super().__init__()
        self.calls: list = []
        self._ids = itertools.count(1000)

    async def make_request(self, bot, method, timeout=None):
        self.calls.append(method)
        if isinstance(method, (SendMessage, EditMessageText, EditMessageReplyMarkup)):
            return Message(
                message_id=next(self._ids),
                date=datetime.now(),
                chat=Chat(id=method.chat_id or USER, type="private"),
                text=getattr(method, "text", None) or "x",
                reply_markup=method.reply_markup if hasattr(method.reply_markup, "inline_keyboard") else None,
            )
        return True

    async def close(self):
        pass

    async def stream_content(self, *a, **kw):  # pragma: no cover
        yield b""


class FakeAI:
    def __init__(self):
        self.next: Intent | None = None

    def allow(self, user_id):
        return True

    async def parse(self, text, now):
        return self.next


class Harness:
    def __init__(self, svc, dp, bot, session, ai):
        self.svc, self.dp, self.bot, self.session, self.ai = svc, dp, bot, session, ai
        self._uid = itertools.count(1)

    def user(self, uid):
        return User(id=uid, is_bot=False, first_name="Марат" if uid == USER else "Админ")

    async def text(self, uid, text):
        msg = Message(message_id=next(self._uid), date=datetime.now(), chat=Chat(id=uid, type="private"),
                      from_user=self.user(uid), text=text)
        await self.dp.feed_update(self.bot, Update(update_id=next(self._uid), message=msg))

    async def contact(self, uid, phone):
        msg = Message(message_id=next(self._uid), date=datetime.now(), chat=Chat(id=uid, type="private"),
                      from_user=self.user(uid), contact=Contact(phone_number=phone, first_name="M", user_id=uid))
        await self.dp.feed_update(self.bot, Update(update_id=next(self._uid), message=msg))

    async def click(self, uid, label):
        """Нажимает кнопку с подписью label в последнем сообщении с клавиатурой."""
        data = self.find_button(label)
        msg = Message(message_id=999, date=datetime.now(), chat=Chat(id=uid, type="private"), text="x")
        cq = CallbackQuery(id=str(next(self._uid)), from_user=self.user(uid), chat_instance="c", message=msg, data=data)
        await self.dp.feed_update(self.bot, Update(update_id=next(self._uid), callback_query=cq))

    def find_button(self, label):
        for call in reversed(self.session.calls):
            kb = getattr(call, "reply_markup", None)
            if kb is None or not hasattr(kb, "inline_keyboard"):
                continue
            for row in kb.inline_keyboard:
                for b in row:
                    if label in b.text:
                        return b.callback_data
            raise AssertionError(f"Нет кнопки '{label}' в {[b.text for r in kb.inline_keyboard for b in r]}")
        raise AssertionError("Нет клавиатуры")

    def last_text(self):
        for call in reversed(self.session.calls):
            if isinstance(call, (SendMessage, EditMessageText)):
                return call.text
        return ""

    def texts_to(self, uid):
        return [c.text for c in self.session.calls if isinstance(c, SendMessage) and c.chat_id == uid]


@pytest_asyncio.fixture
async def h(env):
    svc, _, clock = env
    session = FakeSession()
    bot = Bot("42:TEST", session=session, default=DefaultBotProperties(parse_mode=ParseMode.HTML))
    svc.notifier = TelegramNotifier(bot)  # уведомления тоже идут через «Telegram»
    ai = FakeAI()
    dp = build_dispatcher(svc, ai, owner_code="c0de1234")
    yield Harness(svc, dp, bot, session, ai)
    for r in ROUTERS:  # роутеры модульные: отцепляем, чтобы следующий тест мог подключить их снова
        r._parent_router = None


async def test_full_booking_by_buttons(h):
    await h.text(USER, "/start")
    assert "Привет" in h.last_text()
    await h.text(USER, BTN_BOOK)
    assert "Выберите мастера" in h.last_text()
    await h.click(USER, "Ахмед")
    assert "Выберите услугу" in h.last_text()
    await h.click(USER, "Стрижка + борода")
    assert "Выберите день" in h.last_text()
    await h.click(USER, "Завтра")
    assert "Выберите время" in h.last_text()
    await h.click(USER, "18:00")
    assert "Проверьте запись" in h.last_text()
    await h.click(USER, "Подтвердить")
    assert "номер телефона" in h.last_text()
    await h.contact(USER, "+77011234567")
    assert "Вы записаны" in h.last_text()

    bookings = await h.svc.upcoming(USER)
    assert len(bookings) == 1 and bookings[0].client_phone == "+77011234567"
    assert any("Новая запись" in t for t in h.texts_to(OWNER))

    # повторная запись: телефон уже известен, не спрашиваем
    await h.text(USER, BTN_BOOK)
    await h.click(USER, "Ислам")
    await h.click(USER, "Завтра")
    await h.click(USER, "12:00")
    await h.click(USER, "Подтвердить")
    assert "Вы записаны" in h.last_text()


async def test_ai_availability_question(h):
    await h.text(USER, "/start")
    h.ai.next = Intent("availability", None, None, FRI, time(18, 0), "Сейчас посмотрю")
    await h.text(USER, "Есть место на 18:00 завтра?")
    # Услуга не названа: бот спрашивает, потом сразу подтверждает 18:00
    assert "Выберите услугу" in h.last_text()
    await h.click(USER, "Стрижка + борода")
    assert "Да, есть!" in h.last_text() and "18:00" in h.last_text()


async def test_ai_busy_time_suggests_nearest(h):
    svc = h.svc
    for master in ("ahmed", "islam"):
        await svc.create_booking(client_tg_id=None, client_name="X", client_phone=None, master_id=master,
                                 service_id="haircut", start=at(FRI, time(18), svc.cfg.tz))
    h.ai.next = Intent("book", None, "haircut", FRI, time(18, 0), "")
    await h.text(USER, "Запиши завтра на 18:00 на стрижку")
    assert "уже занято" in h.last_text()
    assert h.find_button("17:00") and h.find_button("19:00")


async def test_ai_question_answer(h):
    h.ai.next = Intent("question", None, None, None, None, "Мы на Абая 10 <b>")
    await h.text(USER, "Где вы находитесь?")
    assert h.last_text() == "Мы на Абая 10 &lt;b&gt;"


async def test_cancel_and_waitlist_via_buttons(h):
    svc = h.svc
    tz = svc.cfg.tz
    # Саид записан на 20:00 и хочет пораньше; Марат отменяет 18:00
    b_marat = await svc.create_booking(client_tg_id=USER, client_name="Марат", client_phone=None, master_id="ahmed",
                                       service_id="haircut", start=at(FRI, time(18), tz))
    b_said = await svc.create_booking(client_tg_id=102, client_name="Саид", client_phone=None, master_id="ahmed",
                                      service_id="haircut", start=at(FRI, time(20), tz))
    await h.text(102, BTN_MY)
    await h.click(102, "Хочу пораньше")
    await h.text(USER, BTN_MY)
    await h.click(USER, "Отменить")
    await h.click(USER, "Да, отменить")
    assert "Запись отменена" in h.last_text()
    assert any("освободилось" in t for t in h.texts_to(102))
    await h.click(102, "Да, хочу")
    assert "Вы записаны" in h.last_text()
    moved = await svc.upcoming(102)
    assert [b.start_ts for b in moved] == [int(at(FRI, time(18), tz).timestamp())]
    assert (await svc.db.get_booking(b_said.id)).status == "cancelled"
    assert b_marat.id


async def test_reminder_confirm_button(h, env):
    svc, _, clock = env
    await svc.create_booking(client_tg_id=USER, client_name="Марат", client_phone=None, master_id="ahmed",
                             service_id="haircut", start=at(FRI, time(18), svc.cfg.tz))
    clock.value = at(FRI, time(16, 0), svc.cfg.tz)
    await svc.send_reminders()
    assert "Напоминание" in h.last_text()
    await h.click(USER, "Приду")
    assert (await svc.upcoming(USER))[0].confirmed == 1


async def test_admin_panel_and_manual_booking(h):
    h.ai.next = Intent("other", None, None, None, None, "Чем могу помочь?")
    await h.text(USER, BTN_ADMIN)
    assert "Управление" not in h.last_text()  # обычному клиенту панель недоступна
    await h.text(OWNER, BTN_ADMIN)
    assert "Управление" in h.last_text()
    await h.click(OWNER, "Записать клиента вручную")
    await h.click(OWNER, "Ахмед")
    await h.click(OWNER, "Стрижка ·")
    await h.click(OWNER, "Завтра")
    await h.click(OWNER, "15:00")
    await h.click(OWNER, "Подтвердить")
    await h.text(OWNER, "Ерлан +7 701 555 44 33")
    assert "Записал" in h.last_text()
    text, buttons = await h.svc.day_schedule(FRI)
    assert "Ерлан" in text and "+7 701 555 44 33" in text

    await h.text(OWNER, BTN_ADMIN)
    await h.click(OWNER, "Отчёт")
    assert "Отчёт за день" in h.last_text()


async def test_id_command(h):
    await h.text(USER, "/id")
    assert f"<code>{USER}</code>" in h.last_text()


async def test_owner_claim_by_code(h):
    await h.text(555, "/owner wrong")
    assert "Неверный код" in h.last_text() and 555 not in h.svc.owner_ids
    await h.text(555, "/owner c0de1234")
    assert "владелец" in h.last_text() and 555 in h.svc.owner_ids
    # сохраняется в базе и переживает перезапуск
    h.svc.owner_ids = {1}
    await h.svc.load_owners()
    assert 555 in h.svc.owner_ids
