from __future__ import annotations

import json
import re
import shlex


_E164 = re.compile(r"^\+[1-9]\d{6,14}$")
_PEM = re.compile(
    r"^(-----BEGIN [^-]+-----)\s*(.+?)\s*(-----END [^-]+-----)\s*$",
    re.DOTALL,
)


def normalize_pem_key(key: str) -> str:
    """Repair PEM/OpenSSH keys flattened to a single line (common in env/Secret injection)."""
    raw = (key or "").strip()
    if not raw or "\n" in raw:
        return raw
    m = _PEM.match(raw)
    if not m:
        return raw
    header, body, footer = m.group(1), re.sub(r"\s+", "", m.group(2)), m.group(3)
    lines = [header, *[body[i : i + 70] for i in range(0, len(body), 70)], footer]
    return "\n".join(lines) + "\n"


def mask_phone(number: str) -> str:
    n = (number or "").strip()
    if len(n) < 6:
        return "***"
    return f"{n[:4]}***{n[-2:]}"


def mask_otp_message(text: str) -> str:
    """Hide digit sequences that look like OTP codes."""
    return re.sub(r"\b\d{4,8}\b", "******", text or "")


def validate_e164(number: str, allow_prefixes: str) -> str | None:
    n = (number or "").strip().replace(" ", "")
    if not _E164.match(n):
        return "phone must be E.164 (e.g. +491701234567)"
    prefixes = [p.strip() for p in (allow_prefixes or "").split(",") if p.strip()]
    if prefixes and not any(n.startswith(p) for p in prefixes):
        return f"phone prefix not allowed (need one of: {', '.join(prefixes)})"
    return None


def _cut_utf8(word: str, max_bytes: int) -> tuple[str, str]:
    """Split one over-long word so the head is at most max_bytes of UTF-8."""
    cut = len(word)
    while cut > 0 and len(word[:cut].encode("utf-8")) > max_bytes:
        cut -= 1
    if cut == 0:
        raise ValueError("max_bytes must fit at least one UTF-8 character")
    return word[:cut], word[cut:]


def split_sms_parts(text: str, max_bytes: int = 64) -> list[str]:
    """Split into chunks of at most max_bytes UTF-8 bytes, preferring word boundaries."""
    raw = text or ""
    if not raw:
        return [""]
    if max_bytes < 4:
        raise ValueError("max_bytes must fit at least one UTF-8 character")
    parts: list[str] = []
    current = ""
    for word in raw.split():
        candidate = f"{current} {word}" if current else word
        if len(candidate.encode("utf-8")) <= max_bytes:
            current = candidate
            continue
        if current:
            parts.append(current)
            current = ""
        while len(word.encode("utf-8")) > max_bytes:
            head, word = _cut_utf8(word, max_bytes)
            parts.append(head)
        current = word
    if current:
        parts.append(current)
    return parts or [""]


def ubus_command(method: str, params: dict | None = None, timeout: int = 55) -> str:
    """Shell command for one uiwwand ubus call. The JSON payload is quoted for sh."""
    payload = json.dumps({"method": method, "params": params or {}}, ensure_ascii=False)
    return f"ubus -t {int(timeout)} call uiwwand call {shlex.quote(payload)}"


class UbusError(Exception):
    """uiwwand returned {\"error\": ...}. The reason is only in logread."""

    def __init__(self, code: object) -> None:
        self.code = code
        super().__init__(str(code))


def parse_ubus_output(stdout: str, exit_status: int | None, method: str) -> dict:
    """Return the result object. Raise UbusError when the modem reports error."""
    out = (stdout or "").strip()
    if exit_status not in (0, None):
        raise RuntimeError(f"{method}: ubus exited {exit_status}")
    try:
        data = json.loads(out)
    except json.JSONDecodeError as exc:
        raise RuntimeError(f"{method}: unexpected output") from exc
    if not isinstance(data, dict):
        raise RuntimeError(f"{method}: unexpected output")
    if "error" in data:
        raise UbusError(data["error"])
    result = data.get("result", {})
    return result if isinstance(result, dict) else {}


def parse_system_info(stdout: str) -> tuple[str, str]:
    """Firmware from /etc/version and board.name from /etc/board.info."""
    version = ""
    model = ""
    for line in (stdout or "").splitlines():
        line = line.strip()
        if not line:
            continue
        if line.startswith("board.name="):
            model = line.partition("=")[2].strip()
        elif not version:
            version = line
    return version, model


def summarize_sim(result: dict | None) -> str:
    """Compact get-sim-state for the status API (slot, ICCID, operator, PIN)."""
    if not isinstance(result, dict) or not result:
        return ""
    preferred = (
        "active_slot",
        "slot",
        "iccid",
        "spn",
        "operator",
        "carrier",
        "pin_state",
        "pin",
        "state",
        "status",
        "registered",
    )
    bits: list[str] = []

    def take(obj: dict) -> None:
        for key in preferred:
            val = obj.get(key)
            if isinstance(val, (str, int, float, bool)) and val != "":
                bits.append(f"{key}={val}")
        for val in obj.values():
            if isinstance(val, dict):
                take(val)

    take(result)
    if not bits:
        for key, val in result.items():
            if isinstance(val, (str, int, float, bool)) and val != "":
                bits.append(f"{key}={val}")
    seen: list[str] = []
    for bit in bits:
        if bit not in seen:
            seen.append(bit)
    return ", ".join(seen)[:180]
