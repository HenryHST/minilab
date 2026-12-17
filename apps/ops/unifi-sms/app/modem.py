from __future__ import annotations

import asyncio
import time
from dataclasses import dataclass, field

import asyncssh

from app.config import state
from app.logs import ring
from app.util import (
    UbusError,
    normalize_pem_key,
    parse_system_info,
    parse_ubus_output,
    split_sms_parts,
    sim_fields,
    ubus_command,
)

CONNECT_TIMEOUT = 10
COMMAND_TIMEOUT = 60
FACTS_TIMEOUT = 15
KEEPALIVE_INTERVAL = 30
FACTS_TTL = 60.0
_CONN_ERRORS = (asyncssh.Error, OSError, asyncio.TimeoutError)


@dataclass
class ModemStatus:
    configured: bool = False
    connected: bool = False
    last_error: str | None = None
    host: str = ""
    firmware: str = ""
    model: str = ""
    sim: str = ""
    operator: str = ""
    sim_slot: str = ""
    iccid: str = ""
    facts_at: float = 0.0


@dataclass
class ModemClient:
    _conn: asyncssh.SSHClientConnection | None = None
    _lock: asyncio.Lock = field(default_factory=asyncio.Lock)
    status: ModemStatus = field(default_factory=ModemStatus)

    def refresh_config(self) -> None:
        s = state.settings
        self.status.configured = bool(s.u5g_host and s.u5g_user and s.u5g_ssh_private_key)
        self.status.host = s.u5g_host

    def _drop_unlocked(self) -> None:
        if self._conn is not None:
            try:
                self._conn.close()
            except Exception:
                pass
            self._conn = None
        self.status.connected = False

    async def close(self) -> None:
        async with self._lock:
            if self._conn is not None:
                self._conn.close()
                await self._conn.wait_closed()
                self._conn = None
            self.status.connected = False

    async def _open_locked(self) -> asyncssh.SSHClientConnection:
        s = state.settings
        self.refresh_config()
        if not self.status.configured:
            raise RuntimeError("U5G SSH not configured (U5G_HOST/USER/KEY)")
        if self._conn is not None and not self._conn.is_closed():
            return self._conn
        self._conn = None
        self.status.connected = False

        opts: dict = {
            "host": s.u5g_host,
            "port": s.u5g_port,
            "username": s.u5g_user,
            "client_keys": [
                asyncssh.import_private_key(normalize_pem_key(s.u5g_ssh_private_key))
            ],
            "known_hosts": None,
            "connect_timeout": CONNECT_TIMEOUT,
            "keepalive_interval": KEEPALIVE_INTERVAL,
        }
        if s.u5g_host_key.strip():
            # Accept only pinned key material (OpenSSH known_hosts line or raw key).
            kh = asyncssh.import_known_hosts(f"{s.u5g_host} {s.u5g_host_key.strip()}\n")
            opts["known_hosts"] = kh
        else:
            ring.emit("U5G_HOST_KEY unset — accepting host key once (pin ASAP)", "WARN")

        self._conn = await asyncssh.connect(**opts)
        self.status.connected = True
        ring.emit(f"SSH connected to {s.u5g_host}", "INFO")
        return self._conn

    async def _run_locked(
        self,
        command: str,
        *,
        retry: bool,
        timeout: float = COMMAND_TIMEOUT,
    ) -> asyncssh.SSHCompletedProcess:
        """Run one remote command. retry reconnects a dead socket once, before a second run.

        send-sms passes retry=False so a command that already left the client is never repeated.
        """
        attempts = 2 if retry else 1
        last: BaseException | None = None
        for attempt in range(attempts):
            try:
                conn = await self._open_locked()
                return await conn.run(command, check=False, timeout=timeout)
            except _CONN_ERRORS as exc:
                last = exc
                self._drop_unlocked()
                if attempt + 1 >= attempts:
                    raise
                ring.emit(f"SSH reconnect after {type(exc).__name__}", "WARN")
        raise RuntimeError("unreachable") if last is None else last

    async def _log_reason_locked(self) -> str:
        try:
            result = await self._run_locked(
                "logread 2>/dev/null | grep -F uiwwand | tail -n 1",
                retry=True,
                timeout=FACTS_TIMEOUT,
            )
        except _CONN_ERRORS:
            return ""
        line = (result.stdout or "").strip()
        return line[-240:]

    def _remember_error(self, message: str) -> str:
        self.status.last_error = message[:300]
        return self.status.last_error

    async def send_sms(self, to: str, text: str) -> int:
        parts = split_sms_parts(text, max_bytes=64)
        s = state.settings
        self.refresh_config()
        if s.dry_run or not self.status.configured:
            ring.emit(f"DRY-RUN send {len(parts)} part(s) to modem", "INFO")
            return len(parts)

        async with self._lock:
            try:
                for part in parts:
                    params: dict = {"to": to, "text": part}
                    if s.u5g_iccid.strip():
                        params["iccid"] = s.u5g_iccid.strip()
                    # retry=False: a dispatched send-sms must not be sent twice.
                    result = await self._run_locked(
                        ubus_command("send-sms", params),
                        retry=False,
                    )
                    try:
                        body = parse_ubus_output(result.stdout or "", result.exit_status, "send-sms")
                    except UbusError as exc:
                        reason = await self._log_reason_locked()
                        msg = f"send-sms failed ({exc})"
                        if reason:
                            msg = f"{msg}: {reason}"
                        self._remember_error(msg)
                        ring.emit(f"send-sms failed: {self.status.last_error}", "ERROR")
                        raise RuntimeError(self.status.last_error) from exc
                    sent = body.get("send-sms")
                    if sent not in (None, "ok"):
                        self._remember_error(f"send-sms unexpected: {sent}")
                        ring.emit(f"send-sms unexpected: {self.status.last_error}", "ERROR")
                        raise RuntimeError(self.status.last_error)
                self.status.last_error = None
                return len(parts)
            except Exception as exc:
                self._drop_unlocked()
                self._remember_error(str(exc))
                raise

    async def modem_facts(self) -> tuple[str, str, str]:
        """Firmware, board name, and get-sim-state. Cached so status polls do not SSH every time."""
        s = state.settings
        self.refresh_config()
        if s.dry_run or not self.status.configured:
            return "", "", ""
        if self.status.facts_at and (time.monotonic() - self.status.facts_at) < FACTS_TTL:
            return self.status.firmware, self.status.model, self.status.sim
        try:
            async with self._lock:
                info = await self._run_locked(
                    "cat /etc/version; echo; grep '^board.name=' /etc/board.info 2>/dev/null",
                    retry=True,
                    timeout=FACTS_TIMEOUT,
                )
                sim_raw = await self._run_locked(
                    ubus_command("get-sim-state"),
                    retry=True,
                    timeout=FACTS_TIMEOUT,
                )
            firmware, model = parse_system_info(info.stdout or "")
            sim_body = parse_ubus_output(sim_raw.stdout or "", sim_raw.exit_status, "get-sim-state")
            fields = sim_fields(sim_body)
            self.status.firmware = firmware
            self.status.model = model
            self.status.operator = fields["operator"]
            self.status.sim_slot = fields["slot"]
            self.status.iccid = fields["iccid"]
            self.status.sim = ""
        except Exception as exc:
            if not self.status.last_error:
                self._remember_error(str(exc))
                ring.emit(f"modem facts failed: {self.status.last_error}", "WARN")
        finally:
            self.status.facts_at = time.monotonic()
        return self.status.firmware, self.status.model, self.status.sim


modem = ModemClient()
