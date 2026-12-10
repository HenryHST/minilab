#!/usr/bin/env python3
"""Accept RustFS audit webhooks and push each record to Loki.

RustFS health-checks the origin with HEAD / and does not send the bearer token.
Delivery is POST {WEBHOOK_PATH} with Authorization: Bearer. This process returns
success only after Loki has accepted the push. Duplicate requestIDs within this
process are acknowledged without a second push.
"""

from __future__ import annotations

import json
import os
import re
import threading
import time
import urllib.error
import urllib.request
from collections import OrderedDict
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

_LABEL_UNSAFE = re.compile(r"[^A-Za-z0-9_.:-]")
_DELETE_APIS = frozenset(
    {
        "AbortMultipartUpload",
        "DeleteBucket",
        "DeleteObject",
        "DeleteObjects",
    }
)


class Config:
    def __init__(self, token: str, loki_url: str, webhook_path: str, dedup_max: int) -> None:
        self.token = token
        self.loki_url = loki_url
        self.webhook_path = webhook_path if webhook_path.startswith("/") else f"/{webhook_path}"
        self.dedup_max = dedup_max
        self._seen: OrderedDict[str, None] = OrderedDict()
        self._lock = threading.Lock()

    def already_seen(self, request_id: str) -> bool:
        if not request_id:
            return False
        with self._lock:
            if request_id not in self._seen:
                return False
            self._seen.move_to_end(request_id)
            return True

    def remember(self, request_id: str) -> None:
        """Record a requestID only after Loki has accepted it."""
        if not request_id:
            return
        with self._lock:
            self._seen[request_id] = None
            self._seen.move_to_end(request_id)
            while len(self._seen) > self.dedup_max:
                self._seen.popitem(last=False)


def label_value(value: object, fallback: str = "_") -> str:
    text = _LABEL_UNSAFE.sub("_", str(value).strip())[:63]
    return text or fallback


def classify(record: dict) -> dict[str, str]:
    api = record.get("api") if isinstance(record.get("api"), dict) else {}
    name = label_value(api.get("name") or "unknown", "unknown")
    status_raw = api.get("statusCode")
    try:
        status_code = int(status_raw) if status_raw is not None and str(status_raw) != "" else 0
    except (TypeError, ValueError):
        status_code = 0
    if name in _DELETE_APIS or name.startswith("Delete"):
        kind = "delete"
    elif status_code in (401, 403):
        kind = "auth"
    elif status_code >= 400:
        kind = "error"
    else:
        kind = "ok"
    return {
        "job": "rustfs-audit",
        "api": name,
        "status": label_value(status_code, "0"),
        "bucket": label_value(api.get("bucket") or "_"),
        "class": kind,
    }


def event_timestamp_ns(record: dict) -> str:
    raw = record.get("time")
    try:
        value = int(raw)
    except (TypeError, ValueError):
        return str(time.time_ns())
    if value < 10**12:
        return str(value * 1_000_000_000)
    if value < 10**15:
        return str(value * 1_000_000)
    return str(value)


def loki_payload(record: dict) -> bytes:
    line = json.dumps(record, separators=(",", ":"), ensure_ascii=False)
    body = {
        "streams": [
            {
                "stream": classify(record),
                "values": [[event_timestamp_ns(record), line]],
            }
        ]
    }
    return json.dumps(body, separators=(",", ":")).encode()


def push_loki(url: str, payload: bytes, timeout: float = 10) -> None:
    request = urllib.request.Request(
        url,
        data=payload,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:
            response.read()
            if response.status >= 300:
                raise urllib.error.HTTPError(url, response.status, "loki push failed", response.headers, None)
    except urllib.error.HTTPError as exc:
        exc.close()
        raise


def parse_record(body: bytes) -> dict | None:
    if not body:
        return None
    try:
        parsed = json.loads(body)
    except json.JSONDecodeError:
        return None
    if not isinstance(parsed, dict):
        return None
    return parsed


def bearer_ok(header: str | None, token: str) -> bool:
    if not header or not token:
        return False
    scheme, _, presented = header.partition(" ")
    if scheme.lower() != "bearer" or not presented or " " in presented:
        return False
    return hmac_compare(presented, token)


def hmac_compare(presented: str, token: str) -> bool:
    import hmac

    return hmac.compare_digest(presented.encode(), token.encode())


def make_handler(config: Config):
    class Handler(BaseHTTPRequestHandler):
        protocol_version = "HTTP/1.1"

        def log_message(self, fmt: str, *args) -> None:
            print(f"audit-receiver {self.address_string()} {fmt % args}", flush=True)

        def do_HEAD(self) -> None:  # noqa: N802
            self._text(200, "")

        def do_GET(self) -> None:  # noqa: N802
            if self.path.split("?", 1)[0] in ("/", "/healthz"):
                self._text(200, "ok\n")
                return
            self._text(404, "not found\n")

        def do_POST(self) -> None:  # noqa: N802
            path = self.path.split("?", 1)[0]
            if path != config.webhook_path:
                self._text(404, "not found\n")
                return
            if not bearer_ok(self.headers.get("Authorization"), config.token):
                self._text(401, "unauthorized\n")
                return
            length = int(self.headers.get("Content-Length", "0") or "0")
            raw = self.rfile.read(length) if length else b""
            record = parse_record(raw)
            if record is None:
                # Ack poison payloads so one bad body cannot stall the RustFS queue.
                self.log_message("dropped non-object audit body (%d bytes)", len(raw))
                self._text(204, "")
                return
            request_id = str(record.get("requestID") or "")
            if config.already_seen(request_id):
                self._text(204, "")
                return
            try:
                push_loki(config.loki_url, loki_payload(record))
            except Exception as exc:  # noqa: BLE001 — delivery failure must stay visible to RustFS
                self.log_message("loki push failed: %s", exc)
                self._text(503, "loki unavailable\n")
                return
            config.remember(request_id)
            self._text(204, "")

        def _text(self, status: int, body: str) -> None:
            data = body.encode()
            self.send_response(status)
            self.send_header("Content-Type", "text/plain; charset=utf-8")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            if self.command != "HEAD":
                self.wfile.write(data)

    return Handler


def config_from_env() -> Config:
    token = os.environ.get("AUDIT_TOKEN", "")
    if not token:
        raise SystemExit("AUDIT_TOKEN is required")
    return Config(
        token=token,
        loki_url=os.environ.get(
            "LOKI_PUSH_URL",
            "http://loki-gateway.monitoring.svc.cluster.local/loki/api/v1/push",
        ),
        webhook_path=os.environ.get("WEBHOOK_PATH", "/rustfs"),
        dedup_max=int(os.environ.get("DEDUP_MAX", "8192")),
    )


def main() -> None:
    config = config_from_env()
    host, _, port = os.environ.get("LISTEN", "0.0.0.0:8080").rpartition(":")
    server = ThreadingHTTPServer((host or "0.0.0.0", int(port)), make_handler(config))
    print(f"audit-receiver listening on {host or '0.0.0.0'}:{port} path {config.webhook_path}", flush=True)
    server.serve_forever()


if __name__ == "__main__":
    main()
