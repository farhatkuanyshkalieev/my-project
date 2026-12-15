"""SQLite-хранилище: клиенты, записи, лист ожидания, предложения, блокировки времени."""

from __future__ import annotations

import time as _time
from dataclasses import dataclass
from pathlib import Path

import aiosqlite

SCHEMA = """
CREATE TABLE IF NOT EXISTS clients (
    tg_id       INTEGER PRIMARY KEY,
    name        TEXT NOT NULL,
    username    TEXT,
    phone       TEXT,
    created_ts  INTEGER NOT NULL,
    blocked     INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS bookings (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    client_tg_id    INTEGER,
    client_name     TEXT NOT NULL,
    client_phone    TEXT,
    master_id       TEXT NOT NULL,
    service_id      TEXT NOT NULL,
    start_ts        INTEGER NOT NULL,
    end_ts          INTEGER NOT NULL,
    price           INTEGER NOT NULL,
    status          TEXT NOT NULL DEFAULT 'booked',   -- booked | done | cancelled
    source          TEXT NOT NULL DEFAULT 'bot',      -- bot | ai | waitlist | return | admin
    confirmed       INTEGER NOT NULL DEFAULT 0,
    reminders_sent  TEXT NOT NULL DEFAULT '',
    return_pinged   INTEGER NOT NULL DEFAULT 0,
    created_ts      INTEGER NOT NULL,
    cancelled_ts    INTEGER
);
CREATE INDEX IF NOT EXISTS ix_bookings_master_start ON bookings(master_id, start_ts);
CREATE INDEX IF NOT EXISTS ix_bookings_client ON bookings(client_tg_id);
CREATE INDEX IF NOT EXISTS ix_bookings_status ON bookings(status, start_ts);
CREATE TABLE IF NOT EXISTS waitlist (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    client_tg_id  INTEGER NOT NULL,
    master_id     TEXT,
    service_id    TEXT NOT NULL,
    day           TEXT NOT NULL,
    booking_id    INTEGER,
    active        INTEGER NOT NULL DEFAULT 1,
    created_ts    INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS ix_waitlist_day ON waitlist(day, active);
CREATE TABLE IF NOT EXISTS offers (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    waitlist_id   INTEGER NOT NULL,
    client_tg_id  INTEGER NOT NULL,
    master_id     TEXT NOT NULL,
    service_id    TEXT NOT NULL,
    start_ts      INTEGER NOT NULL,
    status        TEXT NOT NULL DEFAULT 'pending',  -- pending | accepted | declined | expired
    message_id    INTEGER,
    created_ts    INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS blocks (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    master_id  TEXT NOT NULL,
    start_ts   INTEGER NOT NULL,
    end_ts     INTEGER NOT NULL,
    reason     TEXT
);
CREATE TABLE IF NOT EXISTS meta (
    key    TEXT PRIMARY KEY,
    value  TEXT
);
"""


@dataclass
class Client:
    tg_id: int
    name: str
    username: str | None
    phone: str | None
    created_ts: int
    blocked: int


@dataclass
class Booking:
    id: int
    client_tg_id: int | None
    client_name: str
    client_phone: str | None
    master_id: str
    service_id: str
    start_ts: int
    end_ts: int
    price: int
    status: str
    source: str
    confirmed: int
    reminders_sent: str
    return_pinged: int
    created_ts: int
    cancelled_ts: int | None

    @property
    def sent_hours(self) -> set[int]:
        return {int(x) for x in self.reminders_sent.split(",") if x}


@dataclass
class WaitEntry:
    id: int
    client_tg_id: int
    master_id: str | None
    service_id: str
    day: str
    booking_id: int | None
    active: int
    created_ts: int


@dataclass
class Offer:
    id: int
    waitlist_id: int
    client_tg_id: int
    master_id: str
    service_id: str
    start_ts: int
    status: str
    message_id: int | None
    created_ts: int


def _now() -> int:
    return int(_time.time())


class Database:
    def __init__(self, conn: aiosqlite.Connection):
        self.conn = conn

    @classmethod
    async def open(cls, path: str) -> "Database":
        if path != ":memory:":
            Path(path).parent.mkdir(parents=True, exist_ok=True)
        conn = await aiosqlite.connect(path)
        conn.row_factory = aiosqlite.Row
        await conn.execute("PRAGMA journal_mode=WAL")
        await conn.executescript(SCHEMA)
        await conn.commit()
        return cls(conn)

    async def close(self) -> None:
        await self.conn.close()

    async def _all(self, sql: str, *args) -> list[aiosqlite.Row]:
        async with self.conn.execute(sql, args) as cur:
            return list(await cur.fetchall())

    async def _one(self, sql: str, *args) -> aiosqlite.Row | None:
        async with self.conn.execute(sql, args) as cur:
            return await cur.fetchone()

    async def _exec(self, sql: str, *args) -> int:
        cur = await self.conn.execute(sql, args)
        await self.conn.commit()
        return cur.lastrowid if cur.lastrowid else cur.rowcount

    async def _update(self, sql: str, *args) -> int:
        """Возвращает число изменённых строк."""
        cur = await self.conn.execute(sql, args)
        await self.conn.commit()
        return cur.rowcount

    # ---------- клиенты ----------
    async def upsert_client(self, tg_id: int, name: str, username: str | None) -> Client:
        await self.conn.execute(
            """INSERT INTO clients(tg_id, name, username, created_ts) VALUES (?,?,?,?)
               ON CONFLICT(tg_id) DO UPDATE SET name=excluded.name, username=excluded.username, blocked=0""",
            (tg_id, name, username, _now()),
        )
        await self.conn.commit()
        return await self.get_client(tg_id)  # type: ignore[return-value]

    async def get_client(self, tg_id: int) -> Client | None:
        row = await self._one("SELECT * FROM clients WHERE tg_id=?", tg_id)
        return Client(**dict(row)) if row else None

    async def set_client_phone(self, tg_id: int, phone: str) -> None:
        await self._exec("UPDATE clients SET phone=? WHERE tg_id=?", phone, tg_id)

    async def set_client_blocked(self, tg_id: int, blocked: bool) -> None:
        await self._exec("UPDATE clients SET blocked=? WHERE tg_id=?", int(blocked), tg_id)

    async def active_client_ids(self) -> list[int]:
        rows = await self._all("SELECT tg_id FROM clients WHERE blocked=0")
        return [r["tg_id"] for r in rows]

    async def count_new_clients(self, start_ts: int, end_ts: int) -> int:
        row = await self._one(
            "SELECT COUNT(*) c FROM clients WHERE created_ts>=? AND created_ts<?", start_ts, end_ts
        )
        return row["c"] if row else 0

    # ---------- записи ----------
    async def add_booking(self, **kw) -> Booking:
        kw.setdefault("created_ts", _now())
        cols = ",".join(kw)
        qs = ",".join("?" for _ in kw)
        bid = await self._exec(f"INSERT INTO bookings({cols}) VALUES ({qs})", *kw.values())
        return await self.get_booking(bid)  # type: ignore[return-value]

    async def get_booking(self, booking_id: int) -> Booking | None:
        row = await self._one("SELECT * FROM bookings WHERE id=?", booking_id)
        return Booking(**dict(row)) if row else None

    async def busy_bookings(self, master_id: str, start_ts: int, end_ts: int) -> list[Booking]:
        rows = await self._all(
            """SELECT * FROM bookings WHERE master_id=? AND status!='cancelled'
               AND start_ts<? AND end_ts>? ORDER BY start_ts""",
            master_id, end_ts, start_ts,
        )
        return [Booking(**dict(r)) for r in rows]

    async def bookings_between(self, start_ts: int, end_ts: int, include_cancelled=False) -> list[Booking]:
        cond = "" if include_cancelled else "AND status!='cancelled'"
        rows = await self._all(
            f"SELECT * FROM bookings WHERE start_ts>=? AND start_ts<? {cond} ORDER BY start_ts, master_id",
            start_ts, end_ts,
        )
        return [Booking(**dict(r)) for r in rows]

    async def client_upcoming(self, tg_id: int, now_ts: int) -> list[Booking]:
        rows = await self._all(
            """SELECT * FROM bookings WHERE client_tg_id=? AND status='booked' AND start_ts>?
               ORDER BY start_ts""",
            tg_id, now_ts,
        )
        return [Booking(**dict(r)) for r in rows]

    async def set_status(self, booking_id: int, status: str, only_if: str | None = None) -> bool:
        extra, args = "", [status]
        if status == "cancelled":
            extra = ", cancelled_ts=?"
            args.append(_now())
        sql = f"UPDATE bookings SET status=?{extra} WHERE id=?"
        args.append(booking_id)
        if only_if:
            sql += " AND status=?"
            args.append(only_if)
        return await self._update(sql, *args) > 0

    async def set_confirmed(self, booking_id: int) -> None:
        await self._exec("UPDATE bookings SET confirmed=1 WHERE id=?", booking_id)

    async def mark_reminders(self, booking_id: int, hours: set[int]) -> None:
        await self._exec(
            "UPDATE bookings SET reminders_sent=? WHERE id=?", ",".join(str(h) for h in sorted(hours)), booking_id
        )

    async def finish_past(self, now_ts: int) -> int:
        return await self._update("UPDATE bookings SET status='done' WHERE status='booked' AND end_ts<=?", now_ts)

    async def future_booked(self, now_ts: int) -> list[Booking]:
        rows = await self._all("SELECT * FROM bookings WHERE status='booked' AND start_ts>?", now_ts)
        return [Booking(**dict(r)) for r in rows]

    async def due_returns(self, before_ts: int) -> list[Booking]:
        """Последний визит клиента был давно, будущих записей нет, напоминание ещё не слали."""
        rows = await self._all(
            """SELECT b.* FROM bookings b
               JOIN clients c ON c.tg_id=b.client_tg_id AND c.blocked=0
               WHERE b.status='done' AND b.return_pinged=0 AND b.end_ts<=?
                 AND b.id=(SELECT b2.id FROM bookings b2 WHERE b2.client_tg_id=b.client_tg_id
                           AND b2.status='done' ORDER BY b2.start_ts DESC LIMIT 1)
                 AND NOT EXISTS (SELECT 1 FROM bookings b3 WHERE b3.client_tg_id=b.client_tg_id
                                 AND b3.status='booked')""",
            before_ts,
        )
        return [Booking(**dict(r)) for r in rows]

    async def set_return_pinged(self, booking_id: int) -> None:
        await self._exec("UPDATE bookings SET return_pinged=1 WHERE id=?", booking_id)

    async def lapsed_clients(self, before_ts: int) -> list[aiosqlite.Row]:
        """Клиенты, которые не приходили с before_ts и ни на что не записаны."""
        return await self._all(
            """SELECT c.tg_id, c.name, MAX(b.end_ts) last_ts FROM clients c
               JOIN bookings b ON b.client_tg_id=c.tg_id AND b.status='done'
               WHERE NOT EXISTS (SELECT 1 FROM bookings b3 WHERE b3.client_tg_id=c.tg_id AND b3.status='booked')
               GROUP BY c.tg_id HAVING last_ts<? ORDER BY last_ts""",
            before_ts,
        )

    # ---------- лист ожидания ----------
    async def add_wait(self, client_tg_id: int, master_id: str | None, service_id: str, day: str,
                       booking_id: int | None) -> WaitEntry:
        await self._update(
            """UPDATE waitlist SET active=0 WHERE client_tg_id=? AND day=? AND active=1
               AND IFNULL(booking_id,0)=IFNULL(?,0)""",
            client_tg_id, day, booking_id,
        )
        wid = await self._exec(
            "INSERT INTO waitlist(client_tg_id, master_id, service_id, day, booking_id, created_ts) VALUES (?,?,?,?,?,?)",
            client_tg_id, master_id, service_id, day, booking_id, _now(),
        )
        return await self.get_wait(wid)  # type: ignore[return-value]

    async def get_wait(self, wid: int) -> WaitEntry | None:
        row = await self._one("SELECT * FROM waitlist WHERE id=?", wid)
        return WaitEntry(**dict(row)) if row else None

    async def waits_for(self, day: str, master_id: str) -> list[WaitEntry]:
        rows = await self._all(
            """SELECT * FROM waitlist WHERE day=? AND active=1 AND (master_id IS NULL OR master_id=?)
               ORDER BY created_ts""",
            day, master_id,
        )
        return [WaitEntry(**dict(r)) for r in rows]

    async def deactivate_wait(self, wid: int) -> None:
        await self._exec("UPDATE waitlist SET active=0 WHERE id=?", wid)

    async def deactivate_waits_for_booking(self, booking_id: int) -> None:
        await self._exec("UPDATE waitlist SET active=0 WHERE booking_id=?", booking_id)

    async def expire_old_waits(self, today: str) -> None:
        await self._exec("UPDATE waitlist SET active=0 WHERE day<? AND active=1", today)

    # ---------- предложения освободившегося времени ----------
    async def add_offer(self, waitlist_id: int, client_tg_id: int, master_id: str, service_id: str,
                        start_ts: int) -> Offer:
        oid = await self._exec(
            """INSERT INTO offers(waitlist_id, client_tg_id, master_id, service_id, start_ts, created_ts)
               VALUES (?,?,?,?,?,?)""",
            waitlist_id, client_tg_id, master_id, service_id, start_ts, _now(),
        )
        return await self.get_offer(oid)  # type: ignore[return-value]

    async def get_offer(self, oid: int) -> Offer | None:
        row = await self._one("SELECT * FROM offers WHERE id=?", oid)
        return Offer(**dict(row)) if row else None

    async def set_offer_message(self, oid: int, message_id: int | None) -> None:
        await self._exec("UPDATE offers SET message_id=? WHERE id=?", message_id, oid)

    async def has_pending_offer(self, client_tg_id: int, master_id: str, start_ts: int) -> bool:
        row = await self._one(
            "SELECT 1 FROM offers WHERE client_tg_id=? AND master_id=? AND start_ts=? AND status='pending'",
            client_tg_id, master_id, start_ts,
        )
        return row is not None

    async def claim_offer(self, oid: int, status: str) -> bool:
        """Атомарно переводит pending -> status. True, если получилось."""
        return await self._update("UPDATE offers SET status=? WHERE id=? AND status='pending'", status, oid) > 0

    async def reopen_offer(self, oid: int) -> None:
        await self._exec("UPDATE offers SET status='pending' WHERE id=?", oid)

    async def pending_offers_overlapping(self, master_id: str, start_ts: int, end_ts: int) -> list[Offer]:
        rows = await self._all(
            "SELECT * FROM offers WHERE master_id=? AND status='pending' AND start_ts>=? AND start_ts<?",
            master_id, start_ts - 6 * 3600, end_ts,
        )
        return [Offer(**dict(r)) for r in rows]

    async def stale_offers(self, now_ts: int) -> list[Offer]:
        rows = await self._all("SELECT * FROM offers WHERE status='pending' AND start_ts<=?", now_ts)
        return [Offer(**dict(r)) for r in rows]

    # ---------- блокировки (мастер занят / выходной) ----------
    async def add_block(self, master_id: str, start_ts: int, end_ts: int, reason: str = "") -> int:
        return await self._exec(
            "INSERT INTO blocks(master_id, start_ts, end_ts, reason) VALUES (?,?,?,?)",
            master_id, start_ts, end_ts, reason,
        )

    async def blocks_between(self, master_id: str, start_ts: int, end_ts: int) -> list[tuple[int, int]]:
        rows = await self._all(
            "SELECT start_ts, end_ts FROM blocks WHERE master_id=? AND start_ts<? AND end_ts>?",
            master_id, end_ts, start_ts,
        )
        return [(r["start_ts"], r["end_ts"]) for r in rows]

    # ---------- meta ----------
    async def get_meta(self, key: str) -> str | None:
        row = await self._one("SELECT value FROM meta WHERE key=?", key)
        return row["value"] if row else None

    async def set_meta(self, key: str, value: str) -> None:
        await self._exec(
            "INSERT INTO meta(key, value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",
            key, value,
        )
