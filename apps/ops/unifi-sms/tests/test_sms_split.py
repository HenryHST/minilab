"""Unit tests for SMS splitting and ubus reply parsing. No modem required."""

from __future__ import annotations

import shlex
import unittest
from types import SimpleNamespace

import asyncssh

from app.config import state
from app.modem import ModemClient
from app.util import (
    parse_system_info,
    parse_ubus_output,
    split_sms_parts,
    sim_fields,
    ubus_command,
    UbusError,
)


class SplitTests(unittest.TestCase):
    def test_empty(self) -> None:
        self.assertEqual(split_sms_parts(""), [""])

    def test_short_message_stays_one_part(self) -> None:
        self.assertEqual(split_sms_parts("hello"), ["hello"])

    def test_splits_on_word_boundaries(self) -> None:
        self.assertEqual(split_sms_parts("hello world", max_bytes=8), ["hello", "world"])

    def test_long_word_is_cut_on_utf8_bytes(self) -> None:
        parts = split_sms_parts("a" * 100)
        self.assertEqual([len(p.encode()) for p in parts], [64, 36])
        umlauts = split_sms_parts("ü" * 40)
        self.assertTrue(all(len(p.encode()) <= 64 for p in umlauts))
        self.assertEqual("".join(umlauts), "ü" * 40)

    def test_parts_keep_whole_words(self) -> None:
        parts = split_sms_parts(" ".join(["word"] * 30))
        self.assertTrue(all(len(p.encode()) <= 64 for p in parts))
        self.assertTrue(all(p.endswith("word") for p in parts))
        self.assertGreater(len(parts), 1)


class UbusTests(unittest.TestCase):
    def test_payload_is_shell_quoted(self) -> None:
        cmd = ubus_command("send-sms", {"to": "+491701234567", "text": "it's"})
        self.assertTrue(cmd.startswith("ubus -t 55 call uiwwand call "))
        payload = shlex.split(cmd)[-1]
        self.assertIn("it's", payload)
        self.assertIn('"method": "send-sms"', payload)

    def test_error_object_is_not_success(self) -> None:
        with self.assertRaises(UbusError) as caught:
            parse_ubus_output('{"error": -1}', 0, "send-sms")
        self.assertEqual(caught.exception.code, -1)

    def test_ok_result(self) -> None:
        body = parse_ubus_output('{"result":{"send-sms":"ok"}}', 0, "send-sms")
        self.assertEqual(body["send-sms"], "ok")

    def test_nonzero_exit(self) -> None:
        with self.assertRaises(RuntimeError):
            parse_ubus_output("", 1, "send-sms")


class SystemInfoTests(unittest.TestCase):
    def test_version_and_board(self) -> None:
        version, model = parse_system_info(
            "5G-Link.ipq53xx_8.0.4+19980\n\nboard.name=U5G-Max-Outdoor\n"
        )
        self.assertEqual(version, "5G-Link.ipq53xx_8.0.4+19980")
        self.assertEqual(model, "U5G-Max-Outdoor")

    def test_sim_fields_split_operator_and_drop_pin(self) -> None:
        fields = sim_fields(
            {"slot": 1, "iccid": "894921003998222919", "spn": "O2", "pin": "6695", "puk": "12345678"}
        )
        self.assertEqual(fields["operator"], "O2")
        self.assertEqual(fields["slot"], "1")
        self.assertEqual(fields["iccid"], "894921003998222919")
        blob = " ".join(fields.values())
        self.assertNotIn("6695", blob)
        self.assertNotIn("12345678", blob)


class _ScriptedConn:
    def __init__(self, script: list) -> None:
        self.script = script

    def is_closed(self) -> bool:
        return False

    async def run(self, command: str, check: bool = False, timeout: float = 60):
        step = self.script.pop(0)
        if isinstance(step, BaseException):
            raise step
        return SimpleNamespace(stdout=step[0], stderr="", exit_status=step[1])


class ModemSendTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self) -> None:
        self._saved = (
            state.settings.dry_run,
            state.settings.u5g_host,
            state.settings.u5g_user,
            state.settings.u5g_ssh_private_key,
            state.settings.u5g_iccid,
        )
        state.settings.dry_run = False
        state.settings.u5g_host = "10.0.0.8"
        state.settings.u5g_user = "ui"
        state.settings.u5g_ssh_private_key = "test-key"
        state.settings.u5g_iccid = ""

    def tearDown(self) -> None:
        (
            state.settings.dry_run,
            state.settings.u5g_host,
            state.settings.u5g_user,
            state.settings.u5g_ssh_private_key,
            state.settings.u5g_iccid,
        ) = self._saved

    async def test_dropped_send_is_not_retried(self) -> None:
        client = ModemClient()
        calls: list[str] = []

        class Conn(_ScriptedConn):
            async def run(self, command: str, check: bool = False, timeout: float = 60):
                calls.append(command)
                raise asyncssh.ConnectionLost("dropped")

        async def open_locked() -> Conn:
            return Conn([])

        client._open_locked = open_locked  # type: ignore[method-assign]
        with self.assertRaises(asyncssh.ConnectionLost):
            await client.send_sms("+491701234567", "123456")
        self.assertEqual(len(calls), 1)
        self.assertIn("send-sms", calls[0])

    async def test_ubus_error_appends_logread_and_does_not_resend(self) -> None:
        client = ModemClient()
        calls: list[str] = []
        conn = _ScriptedConn(
            [
                ('{"error": -1}\n', 0),
                ("daemon.err uiwwand: ctl: send-sms: text too long (83 > 64)\n", 0),
            ]
        )

        async def run(command: str, check: bool = False, timeout: float = 60):
            calls.append(command)
            return await _ScriptedConn.run(conn, command, check=check, timeout=timeout)

        conn.run = run  # type: ignore[method-assign]

        async def open_locked():
            return conn

        client._open_locked = open_locked  # type: ignore[method-assign]
        with self.assertRaises(RuntimeError) as caught:
            await client.send_sms("+491701234567", "hello")
        self.assertIn("text too long", str(caught.exception))
        self.assertEqual(sum("send-sms" in c and "logread" not in c for c in calls), 1)
        self.assertTrue(any(c.startswith("logread") for c in calls))


if __name__ == "__main__":
    unittest.main()
