"""Бизнес-логика: слоты, запись, отмена, лист ожидания, напоминания, возврат клиентов, отчёт."""

from __future__ import annotations

import asyncio
import logging
from collections import defaultdict
from datetime import date, datetime, time, timedelta
from html import escape
from typing import Callable, Protocol

from . import texts
from .config import Master, ShopConfig
from .db import Booking, Database, WaitEntry
from .keyboards import ANY_MASTER, offer_kb, reminder_kb, return_kb
from .timeutil import at, from_ts, hm, money, to_ts

log = logging.getLogger(__name__)


class Notifier(Protocol):
    async def send(self, chat_id: int, text: str, reply_markup=None) -> int | None: ...

    async def edit(self, chat_id: int, message_id: int, text: str, reply_markup=None) -> None: ...


class BookingService:
    def __init__(
        self,
        db: Database,
        cfg: ShopConfig,
        notifier: Notifier,
        owner_ids: set[int],
        clock: Callable[[], datetime] | None = None,
    ):
        self.db = db
        self.cfg = cfg
        self.notifier = notifier
        self.owner_ids = set(owner_ids)
        self._clock = clock or (lambda: datetime.now(cfg.tz))
        self._lock = asyncio.Lock()

    # ---------- время ----------
    def now(self) -> datetime:
        return self._clock().astimezone(self.cfg.tz)

    def today(self) -> date:
        return self.now().date()

    def day_bounds(self, day: date) -> tuple[int, int]:
        start = at(day, time(0, 0), self.cfg.tz)
        return to_ts(start), to_ts(start + timedelta(days=1))

    def work_hours(self, master: Master, day: date) -> tuple[datetime, datetime] | None:
        h = master.hours.get(day.weekday())
        if not h:
            return None
        return at(day, h[0], self.cfg.tz), at(day, h[1], self.cfg.tz)

    # ---------- владельцы ----------
    async def load_owners(self) -> None:
        """Владельцы из .env плюс те, кто подключился командой /owner (хранятся в базе)."""
        saved = await self.db.get_meta("owner_ids") or ""
        self.owner_ids |= {int(x) for x in saved.split(",") if x}

    async def add_owner(self, tg_id: int) -> None:
        saved = {int(x) for x in (await self.db.get_meta("owner_ids") or "").split(",") if x}
        saved.add(tg_id)
        await self.db.set_meta("owner_ids", ",".join(str(x) for x in sorted(saved)))
        self.owner_ids.add(tg_id)

    # ---------- клиенты ----------
    async def touch_client(self, tg_id: int, name: str, username: str | None):
        return await self.db.upsert_client(tg_id, name or "Клиент", username)

    # ---------- свободные слоты ----------
    async def _busy(self, master_id: str, start_ts: int, end_ts: int, ignore_booking_id: int | None):
        busy = [
            (b.start_ts, b.end_ts)
            for b in await self.db.busy_bookings(master_id, start_ts, end_ts)
            if b.id != ignore_booking_id
        ]
        busy += await self.db.blocks_between(master_id, start_ts, end_ts)
        return busy

    async def free_slots(
        self, master_id: str, service_id: str, day: date, ignore_booking_id: int | None = None
    ) -> list[datetime]:
        master, service = self.cfg.master(master_id), self.cfg.service(service_id)
        if not master or not service or not master.does(service_id):
            return []
        hours = self.work_hours(master, day)
        if not hours:
            return []
        open_dt, close_dt = hours
        busy = await self._busy(master_id, to_ts(open_dt), to_ts(close_dt), ignore_booking_id)
        earliest = self.now() + timedelta(minutes=self.cfg.min_lead_minutes)
        dur, step = timedelta(minutes=service.duration), timedelta(minutes=self.cfg.slot_step)
        out, t = [], open_dt
        while t + dur <= close_dt:
            s, e = to_ts(t), to_ts(t + dur)
            if t >= earliest and all(e <= bs or s >= be for bs, be in busy):
                out.append(t)
            t += step
        return out

    async def free_slots_any(self, service_id: str, day: date) -> dict[datetime, list[str]]:
        """Слоты, где свободен хоть один мастер: время -> [id мастеров по порядку]."""
        res: dict[datetime, list[str]] = defaultdict(list)
        for m in self.cfg.masters_for(service_id):
            for t in await self.free_slots(m.id, service_id, day):
                res[t].append(m.id)
        return dict(sorted(res.items()))

    async def slots(self, master_id: str, service_id: str, day: date) -> list[datetime]:
        if master_id == ANY_MASTER:
            return list((await self.free_slots_any(service_id, day)).keys())
        return await self.free_slots(master_id, service_id, day)

    async def available_days(self, master_id: str, service_id: str) -> list[date]:
        today = self.today()
        days = []
        for i in range(self.cfg.days_ahead + 1):
            d = today + timedelta(days=i)
            if await self.slots(master_id, service_id, d):
                days.append(d)
        return days

    async def nearest_slot(self, master_id: str, service_id: str, days: int = 7) -> datetime | None:
        today = self.today()
        for i in range(days + 1):
            s = await self.slots(master_id, service_id, today + timedelta(days=i))
            if s:
                return s[0]
        return None

    async def pick_master(self, service_id: str, start: datetime) -> str | None:
        for m in self.cfg.masters_for(service_id):
            if start in await self.free_slots(m.id, service_id, start.date()):
                return m.id
        return None

    # ---------- запись ----------
    async def create_booking(
        self,
        *,
        client_tg_id: int | None,
        client_name: str,
        client_phone: str | None,
        master_id: str,
        service_id: str,
        start: datetime,
        source: str = "bot",
        ignore_booking_id: int | None = None,
        notify_staff: bool = True,
    ) -> Booking | None:
        """Создаёт запись, если время всё ещё свободно. Иначе None."""
        service = self.cfg.service(service_id)
        if not service:
            return None
        async with self._lock:
            if master_id == ANY_MASTER:
                master_id = await self.pick_master(service_id, start) or ""
            if not self.cfg.master(master_id):
                return None
            if start not in await self.free_slots(master_id, service_id, start.date(), ignore_booking_id):
                return None
            b = await self.db.add_booking(
                client_tg_id=client_tg_id,
                client_name=client_name,
                client_phone=client_phone,
                master_id=master_id,
                service_id=service_id,
                start_ts=to_ts(start),
                end_ts=to_ts(start + timedelta(minutes=service.duration)),
                price=service.price,
                source=source,
            )
        await self._expire_conflicting_offers(b)
        if notify_staff:
            await self.notify_staff(b.master_id, texts.staff_new(self.cfg, b, self.today()))
        return b

    async def cancel_booking(self, booking_id: int, notify: bool = True) -> Booking | None:
        b = await self.db.get_booking(booking_id)
        if not b or b.status != "booked":
            return None
        if not await self.db.set_status(booking_id, "cancelled", only_if="booked"):
            return None
        await self.db.deactivate_waits_for_booking(booking_id)
        if notify:
            await self.notify_staff(b.master_id, texts.staff_cancel(self.cfg, b, self.today()))
        await self.offer_freed_slot(b.master_id, b.start_ts, exclude_client=b.client_tg_id)
        return b

    async def reschedule(
        self, old_id: int, *, master_id: str, service_id: str, start: datetime, source: str
    ) -> Booking | None:
        old = await self.db.get_booking(old_id)
        if not old or old.status != "booked":
            return None
        new = await self.create_booking(
            client_tg_id=old.client_tg_id,
            client_name=old.client_name,
            client_phone=old.client_phone,
            master_id=master_id,
            service_id=service_id,
            start=start,
            source=source,
            ignore_booking_id=old.id,
            notify_staff=False,
        )
        if not new:
            return None
        await self.cancel_booking(old.id, notify=False)
        await self.notify_staff(new.master_id, texts.staff_move(self.cfg, old, new, self.today()))
        if old.master_id != new.master_id:
            await self.notify_staff(old.master_id, texts.staff_move(self.cfg, old, new, self.today()), owners=False)
        return new

    async def upcoming(self, tg_id: int) -> list[Booking]:
        return await self.db.client_upcoming(tg_id, to_ts(self.now()))

    # ---------- лист ожидания ----------
    async def join_waitlist(
        self, client_tg_id: int, master_id: str | None, service_id: str, day: date, booking_id: int | None = None
    ) -> WaitEntry:
        m = None if master_id in (None, ANY_MASTER) else master_id
        return await self.db.add_wait(client_tg_id, m, service_id, day.isoformat(), booking_id)

    async def offer_freed_slot(self, master_id: str, start_ts: int, exclude_client: int | None = None) -> int:
        """Освободилось время: предлагаем его всем подходящим из листа ожидания. Кто первый, того и слот."""
        master = self.cfg.master(master_id)
        start = from_ts(start_ts, self.cfg.tz)
        if not master or start <= self.now():
            return 0
        day = start.date()
        sent, seen = 0, set()
        for w in await self.db.waits_for(day.isoformat(), master_id):
            if w.client_tg_id in (exclude_client, *seen) or not master.does(w.service_id):
                continue
            own = None
            if w.booking_id:
                own = await self.db.get_booking(w.booking_id)
                if not own or own.status != "booked":
                    await self.db.deactivate_wait(w.id)
                    continue
                if own.start_ts <= start_ts:
                    continue  # предлагаем только время раньше уже имеющейся записи
            if start not in await self.free_slots(master_id, w.service_id, day, own.id if own else None):
                continue
            if await self.db.has_pending_offer(w.client_tg_id, master_id, start_ts):
                continue
            client = await self.db.get_client(w.client_tg_id)
            offer = await self.db.add_offer(w.id, w.client_tg_id, master_id, w.service_id, start_ts)
            mid = await self.notifier.send(
                w.client_tg_id,
                texts.offer(self.cfg, client.name if client else "Привет", master_id, start, self.today(), own is not None),
                offer_kb(offer.id),
            )
            await self.db.set_offer_message(offer.id, mid)
            seen.add(w.client_tg_id)
            sent += 1
        return sent

    async def accept_offer(self, offer_id: int, tg_id: int) -> tuple[str, Booking | None]:
        """Возвращает ('ok', запись) | ('gone', None) | ('not_found', None)."""
        offer = await self.db.get_offer(offer_id)
        if not offer or offer.client_tg_id != tg_id:
            return "not_found", None
        if offer.start_ts <= to_ts(self.now()):
            await self.db.claim_offer(offer_id, "expired")
            return "gone", None
        if not await self.db.claim_offer(offer_id, "accepted"):
            return "gone", None
        w = await self.db.get_wait(offer.waitlist_id)
        start = from_ts(offer.start_ts, self.cfg.tz)
        if w and w.booking_id:
            new = await self.reschedule(
                w.booking_id, master_id=offer.master_id, service_id=offer.service_id, start=start, source="waitlist"
            )
        else:
            client = await self.db.get_client(tg_id)
            new = await self.create_booking(
                client_tg_id=tg_id,
                client_name=client.name if client else "Клиент",
                client_phone=client.phone if client else None,
                master_id=offer.master_id,
                service_id=offer.service_id,
                start=start,
                source="waitlist",
            )
        if not new:
            await self.db.claim_offer(offer_id, "expired")  # no-op: статус уже не pending
            return "gone", None
        if w:
            await self.db.deactivate_wait(w.id)
        return "ok", new

    async def decline_offer(self, offer_id: int, tg_id: int) -> bool:
        offer = await self.db.get_offer(offer_id)
        if not offer or offer.client_tg_id != tg_id:
            return False
        return await self.db.claim_offer(offer_id, "declined")

    async def _expire_conflicting_offers(self, b: Booking) -> None:
        for o in await self.db.pending_offers_overlapping(b.master_id, b.start_ts, b.end_ts):
            svc = self.cfg.service(o.service_id)
            o_end = o.start_ts + (svc.duration if svc else 30) * 60
            if o.start_ts < b.end_ts and o_end > b.start_ts and await self.db.claim_offer(o.id, "expired"):
                if o.message_id:
                    await self.notifier.edit(o.client_tg_id, o.message_id, texts.offer_gone())

    # ---------- уведомления персоналу ----------
    async def notify_staff(self, master_id: str, text: str, owners: bool = True) -> None:
        targets = set(self.owner_ids) if owners else set()
        m = self.cfg.master(master_id)
        if m and m.telegram_id:
            targets.add(m.telegram_id)
        for chat_id in targets:
            await self.notifier.send(chat_id, text)

    # ---------- фоновые задачи ----------
    async def tick(self) -> None:
        """Вызывается раз в минуту: закрывает прошедшие визиты, шлёт напоминания, возвраты и отчёт."""
        now_ts = to_ts(self.now())
        await self.db.finish_past(now_ts)
        await self.db.expire_old_waits(self.today().isoformat())
        await self.expire_stale_offers()
        await self.send_reminders()
        await self.send_returns()
        await self.maybe_send_report()

    async def expire_stale_offers(self) -> None:
        for o in await self.db.stale_offers(to_ts(self.now())):
            if await self.db.claim_offer(o.id, "expired") and o.message_id:
                await self.notifier.edit(o.client_tg_id, o.message_id, texts.offer_stale())

    async def send_reminders(self) -> int:
        now = self.now()
        now_ts = to_ts(now)
        sent = 0
        for b in await self.db.future_booked(now_ts):
            if not b.client_tg_id:
                continue
            due = {h for h in self.cfg.reminders_hours if now_ts >= b.start_ts - h * 3600} - b.sent_hours
            if not due:
                continue
            await self.db.mark_reminders(b.id, b.sent_hours | due)
            h = min(due)
            # Не шлём «напоминание за сутки», если клиент записался за 3 часа до визита.
            if b.created_ts <= b.start_ts - h * 3600 - 600:
                await self.notifier.send(b.client_tg_id, texts.reminder(self.cfg, b, now), reminder_kb(b.id))
                sent += 1
        return sent

    async def send_returns(self) -> int:
        now = self.now()
        h_from, h_to = self.cfg.return_send_hours
        if not h_from <= now.hour < h_to:
            return 0
        sent = 0
        for b in await self.db.due_returns(to_ts(now) - self.cfg.return_after_days * 86400):
            await self.db.set_return_pinged(b.id)
            master = self.cfg.master(b.master_id)
            if not master or not self.cfg.service(b.service_id):
                continue
            client = await self.db.get_client(b.client_tg_id)
            nearest = await self.nearest_slot(master.id, b.service_id)
            mid = await self.notifier.send(
                b.client_tg_id,
                texts.return_ping(self.cfg, client.name if client else "Привет", master.id, nearest, self.today()),
                return_kb(master.id, master.name, b.service_id),
            )
            if mid is None:
                await self.db.set_client_blocked(b.client_tg_id, True)
            sent += 1
        return sent

    async def maybe_send_report(self) -> bool:
        now = self.now()
        if now.time() < self.cfg.report_time or not self.owner_ids:
            return False
        today = now.date().isoformat()
        if await self.db.get_meta("last_report") == today:
            return False
        await self.db.set_meta("last_report", today)
        text = await self.build_report(now.date())
        for oid in self.owner_ids:
            await self.notifier.send(oid, text)
        return True

    async def build_report(self, day: date) -> str:
        cfg = self.cfg
        start_ts, end_ts = self.day_bounds(day)
        all_b = await self.db.bookings_between(start_ts, end_ts, include_cancelled=True)
        active = [b for b in all_b if b.status != "cancelled"]
        cancelled = [b for b in all_b if b.status == "cancelled"]
        revenue = sum(b.price for b in active)

        lines = [f"📊 <b>Отчёт за день · {day:%d.%m}</b>", ""]
        lines.append(f"Записей: <b>{len(active)}</b>   Выручка: <b>{money(revenue, cfg.currency)}</b>")
        lines.append("")
        per_master: dict[str, list[Booking]] = defaultdict(list)
        for b in active:
            per_master[b.master_id].append(b)
        for m in cfg.masters:
            bs = per_master.get(m.id, [])
            lines.append(
                f"✂️ {escape(m.name)}: {money(sum(b.price for b in bs), cfg.currency)} ({len(bs)} "
                f"{texts.plural(len(bs), 'клиент', 'клиента', 'клиентов')})"
            )

        saved = [b for b in active if b.source == "waitlist"]
        returned = [b for b in active if b.source == "return"]
        confirmed = [b for b in active if b.confirmed]
        lines.append("")
        lines.append("<b>Что сделал бот</b>")
        lines.append(f"🔥 Лист ожидания закрыл окон: {len(saved)} (+{money(sum(b.price for b in saved), cfg.currency)})")
        lines.append(f"🔄 Вернул старых клиентов: {len(returned)} (+{money(sum(b.price for b in returned), cfg.currency)})")
        lines.append(f"✅ Подтвердили визит по напоминанию: {len(confirmed)}")
        lines.append(f"❌ Отмен: {len(cancelled)}")
        lines.append(f"🆕 Новых клиентов в боте: {await self.db.count_new_clients(start_ts, end_ts)}")

        t_start, t_end = self.day_bounds(day + timedelta(days=1))
        tomorrow = await self.db.bookings_between(t_start, t_end)
        lines.append("")
        lines.append(f"📅 На завтра записано: <b>{len(tomorrow)}</b>")

        lapsed = await self.db.lapsed_clients(to_ts(self.now()) - cfg.return_after_days * 2 * 86400)
        if lapsed:
            names = ", ".join(escape(r["name"]) for r in lapsed[:5])
            more = f" и ещё {len(lapsed) - 5}" if len(lapsed) > 5 else ""
            lines.append(f"😴 Давно не были ({cfg.return_after_days * 2}+ дн.): {names}{more}")
        return "\n".join(lines)

    # ---------- для администратора ----------
    async def day_schedule(self, day: date) -> tuple[str, list[tuple[str, int]]]:
        start_ts, end_ts = self.day_bounds(day)
        bookings = await self.db.bookings_between(start_ts, end_ts)
        lines = [texts.day_header(day, self.today()), ""]
        buttons: list[tuple[str, int]] = []
        if not bookings:
            lines.append("Записей пока нет.")
        for m in self.cfg.masters:
            bs = [b for b in bookings if b.master_id == m.id]
            if not bs:
                continue
            lines.append(f"✂️ <b>{escape(m.name)}</b>")
            for b in bs:
                svc = self.cfg.service(b.service_id)
                st = from_ts(b.start_ts, self.cfg.tz)
                mark = "✅" if b.confirmed else ("✔️" if b.status == "done" else "•")
                phone = f" · {escape(b.client_phone)}" if b.client_phone else ""
                lines.append(f"{mark} {hm(st)} {escape(b.client_name)} — {escape(svc.name if svc else b.service_id)}{phone}")
                if b.status == "booked":
                    buttons.append((f"{hm(st)} {m.name} · {b.client_name}"[:60], b.id))
            lines.append("")
        lines.append("✅ подтвердил визит · ✔️ уже был")
        return "\n".join(lines), buttons

    async def block_time(self, master_id: str, start: datetime, end: datetime, reason: str = "") -> int:
        return await self.db.add_block(master_id, to_ts(start), to_ts(end), reason)

    async def broadcast(self, text: str) -> tuple[int, int]:
        ok = fail = 0
        for tg_id in await self.db.active_client_ids():
            if await self.notifier.send(tg_id, text) is None:
                await self.db.set_client_blocked(tg_id, True)
                fail += 1
            else:
                ok += 1
            await asyncio.sleep(0.05)  # лимиты Telegram: ~30 сообщений в секунду
        return ok, fail
