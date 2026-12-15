from __future__ import annotations

from datetime import date, time, timedelta

import pytest

from barberbot.config import ConfigError, parse_config
from barberbot.keyboards import ANY_MASTER
from barberbot.timeutil import at

from .conftest import CONFIG

THU = date(2026, 12, 17)
FRI = date(2026, 12, 18)
SUN = date(2026, 12, 20)


def t(cfg, day, hh, mm=0):
    return at(day, time(hh, mm), cfg.tz)


async def book(svc, client, master, service, start, source="bot"):
    c = await svc.db.get_client(client)
    return await svc.create_booking(
        client_tg_id=client, client_name=c.name, client_phone=None,
        master_id=master, service_id=service, start=start, source=source,
    )


async def test_free_slots_respect_now_lead_and_hours(env, cfg):
    svc, _, _ = env
    slots = await svc.free_slots("ahmed", "haircut", THU)
    # сейчас 12:00, запас 30 минут -> первый слот 12:30, последний 20:00 (60 мин до 21:00)
    assert slots[0] == t(cfg, THU, 12, 30)
    assert slots[-1] == t(cfg, THU, 20, 0)
    assert await svc.free_slots("islam", "haircut", SUN) == []  # выходной
    assert await svc.free_slots("islam", "beard", FRI) == []  # не делает бороду


async def test_booking_blocks_overlapping_slots(env, cfg):
    svc, notifier, _ = env
    b = await book(svc, 101, "ahmed", "haircut", t(cfg, FRI, 18))
    assert b and b.price == 5000
    slots = await svc.free_slots("ahmed", "haircut", FRI)
    assert t(cfg, FRI, 18) not in slots
    assert t(cfg, FRI, 17, 30) not in slots  # 17:30-18:30 пересекается
    assert t(cfg, FRI, 17) in slots and t(cfg, FRI, 19) in slots
    # повторная запись на то же время невозможна
    assert await book(svc, 102, "ahmed", "haircut", t(cfg, FRI, 18)) is None
    # владелец (1) и мастер (900) получили уведомление
    assert notifier.to(1) and notifier.to(900)


async def test_any_master_picks_free_one(env, cfg):
    svc, _, _ = env
    await book(svc, 101, "ahmed", "haircut", t(cfg, FRI, 18))
    b = await book(svc, 102, ANY_MASTER, "haircut", t(cfg, FRI, 18))
    assert b.master_id == "islam"
    assert await book(svc, 103, ANY_MASTER, "haircut", t(cfg, FRI, 18)) is None


async def test_cancel_offers_slot_to_waitlist_first_wins(env, cfg):
    svc, notifier, _ = env
    victim = await book(svc, 101, "ahmed", "haircut", t(cfg, FRI, 18))
    later = await book(svc, 102, "ahmed", "haircut", t(cfg, FRI, 20))
    await svc.join_waitlist(102, "ahmed", "haircut", FRI, booking_id=later.id)  # «хочу пораньше»
    await svc.join_waitlist(103, None, "haircut", FRI)  # просто ждёт любое время в пятницу

    await svc.cancel_booking(victim.id)
    offers_marat = [x for x in notifier.to(102) if "освободилось" in x]
    offers_timur = [x for x in notifier.to(103) if "освободилось" in x]
    assert offers_marat and offers_timur

    # Саид (102) жмёт первым: его запись переезжает с 20:00 на 18:00
    offer_102 = await svc.db._one("SELECT id FROM offers WHERE client_tg_id=102")
    status, new = await svc.accept_offer(offer_102["id"], 102)
    assert status == "ok" and new.start_ts == int(t(cfg, FRI, 18).timestamp()) and new.source == "waitlist"
    assert (await svc.db.get_booking(later.id)).status == "cancelled"

    # Тимуру сообщение о 18:00 отредактировано на «уже заняли»
    assert any("уже заняли" in e[2] for e in notifier.edited if e[0] == 103)
    offer_103 = await svc.db._one("SELECT id FROM offers WHERE client_tg_id=103 ORDER BY id LIMIT 1")
    status, _ = await svc.accept_offer(offer_103["id"], 103)
    assert status == "gone"

    # Освободившееся 20:00 Саида каскадом предложено Тимуру
    assert any("20:00" not in x and "освободилось" in x for x in notifier.to(103))
    assert len([x for x in notifier.to(103) if "освободилось" in x]) == 2


async def test_waitlist_does_not_offer_later_time(env, cfg):
    svc, notifier, _ = env
    mine = await book(svc, 102, "ahmed", "haircut", t(cfg, FRI, 11))
    await svc.join_waitlist(102, "ahmed", "haircut", FRI, booking_id=mine.id)
    other = await book(svc, 101, "ahmed", "haircut", t(cfg, FRI, 18))
    await svc.cancel_booking(other.id)
    assert not [x for x in notifier.to(102) if "освободилось" in x]


async def test_offer_cannot_be_accepted_by_someone_else(env, cfg):
    svc, _, _ = env
    b = await book(svc, 101, "ahmed", "haircut", t(cfg, FRI, 18))
    await svc.join_waitlist(103, "ahmed", "haircut", FRI)
    await svc.cancel_booking(b.id)
    offer = await svc.db._one("SELECT id FROM offers WHERE client_tg_id=103")
    assert (await svc.accept_offer(offer["id"], 999))[0] == "not_found"


async def test_reminders_sent_once_and_skip_late_bookings(env, cfg):
    svc, notifier, clock = env
    b = await book(svc, 101, "ahmed", "haircut", t(cfg, FRI, 18))  # создана в чт 12:00
    clock.value = t(cfg, THU, 18, 5)  # за сутки
    assert await svc.send_reminders() == 1
    assert await svc.send_reminders() == 0
    clock.value = t(cfg, FRI, 16, 1)  # за 2 часа
    assert await svc.send_reminders() == 1
    assert "Через 2 часа — Стрижка, мастер Ахмед · 18:00" in notifier.to(101)[-1]

    # Запись за 3 часа до визита: напоминание «за сутки» не шлём, «за 2 часа» шлём
    clock.value = t(cfg, FRI, 15)
    late = await book(svc, 102, "islam", "haircut", t(cfg, FRI, 18))
    assert await svc.send_reminders() == 0
    clock.value = t(cfg, FRI, 16, 1)
    assert await svc.send_reminders() == 1
    assert (await svc.db.get_booking(late.id)).sent_hours == {2, 24}
    assert b.id != late.id


async def test_return_ping_after_three_weeks(env, cfg):
    svc, notifier, clock = env
    b = await book(svc, 101, "ahmed", "haircut", t(cfg, FRI, 12))
    clock.value = t(cfg, FRI, 14)
    await svc.tick()
    assert (await svc.db.get_booking(b.id)).status == "done"
    clock.value = t(cfg, FRI, 14) + timedelta(days=20)
    assert await svc.send_returns() == 0
    clock.value = t(cfg, FRI, 14) + timedelta(days=21, hours=1)
    assert await svc.send_returns() == 1
    assert "освежить" in notifier.to(101)[-1]
    assert await svc.send_returns() == 0  # только один раз


async def test_return_ping_skipped_if_client_has_future_booking(env, cfg):
    svc, _, clock = env
    await book(svc, 101, "ahmed", "haircut", t(cfg, FRI, 12))
    clock.value = t(cfg, FRI, 14)
    await svc.tick()
    await book(svc, 101, "ahmed", "haircut", at(FRI + timedelta(days=25), time(12), cfg.tz))
    clock.value = t(cfg, FRI, 14) + timedelta(days=22)
    assert await svc.send_returns() == 0


async def test_daily_report(env, cfg):
    svc, notifier, clock = env
    await book(svc, 101, "ahmed", "combo", t(cfg, THU, 15))
    await book(svc, 102, "islam", "haircut", t(cfg, THU, 16))
    x = await book(svc, 103, "ahmed", "haircut", t(cfg, THU, 17))
    await svc.cancel_booking(x.id)
    clock.value = t(cfg, THU, 20, 59)
    assert not await svc.maybe_send_report()
    clock.value = t(cfg, THU, 21, 0)
    assert await svc.maybe_send_report()
    assert not await svc.maybe_send_report()  # раз в день
    report = notifier.to(1)[-1]
    assert "Записей: <b>2</b>" in report
    assert "12 000 ₸" in report
    assert "Ахмед: 7 000 ₸" in report
    assert "Отмен: 1" in report


async def test_blocked_time_not_bookable(env, cfg):
    svc, _, _ = env
    await svc.block_time("ahmed", t(cfg, FRI, 10), t(cfg, FRI, 14), "обучение")
    slots = await svc.free_slots("ahmed", "haircut", FRI)
    assert slots[0] == t(cfg, FRI, 14)


async def test_reschedule_moves_booking(env, cfg):
    svc, _, _ = env
    b = await book(svc, 101, "ahmed", "haircut", t(cfg, FRI, 18))
    # перенос на 18:30 пересекается со старой записью, но это та же запись — разрешено
    new = await svc.reschedule(b.id, master_id="ahmed", service_id="haircut", start=t(cfg, FRI, 18, 30), source="bot")
    assert new and (await svc.db.get_booking(b.id)).status == "cancelled"


def test_config_validation():
    bad = {**CONFIG, "masters": [{"id": "x", "name": "X", "services": ["nope"]}]}
    with pytest.raises(ConfigError):
        parse_config(bad)
    bad = {**CONFIG, "working_hours": {"mon": "21:00-10:00"}}
    with pytest.raises(ConfigError):
        parse_config(bad)


async def test_reminder_survives_removed_master(env, cfg):
    """Мастера убрали из config.yaml, а запись к нему осталась: напоминание всё равно уходит."""
    svc, notifier, clock = env
    await book(svc, 101, "islam", "haircut", t(cfg, FRI, 18))
    svc.cfg = parse_config({**CONFIG, "masters": [m for m in CONFIG["masters"] if m["id"] != "islam"]})
    clock.value = t(cfg, FRI, 16, 1)
    assert await svc.send_reminders() == 1
    assert "мастер islam" in notifier.to(101)[-1]
