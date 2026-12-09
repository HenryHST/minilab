"""podinfo-compatible HTTP echo call-graph (backends via PODCRAFT_BACKEND_URLS)."""

from __future__ import annotations

import asyncio
import json
import os
import socket
import time
from typing import Any
from urllib.parse import urlsplit, urlunsplit

import httpx
from starlette.requests import Request

from app.config import state

MAX_ECHO_BODY = 10 * 1024 * 1024  # 10 MiB
MAX_ECHO_DEPTH = 10
MAX_BACKEND_BODY = 64 * 1024 * 1024  # 64 MiB


def instance_hostname() -> str:
    return (
        os.environ.get("HOSTNAME")
        or os.environ.get("POD_NAME")
        or socket.gethostname()
        or "unknown"
    )


def sanitize_backend_url(url: str) -> str:
    """Strip credentials, query, and fragment for the call-graph payload."""
    parts = urlsplit(url)
    netloc = parts.hostname or ""
    if parts.port:
        netloc = f"{netloc}:{parts.port}"
    return urlunsplit((parts.scheme, netloc, parts.path or "", "", ""))


def decode_body(raw: bytes, content_type: str | None) -> str:
    charset = "utf-8"
    if content_type:
        for part in content_type.split(";"):
            part = part.strip().lower()
            if part.startswith("charset="):
                charset = part.split("=", 1)[1].strip() or "utf-8"
                break
    try:
        return raw.decode(charset)
    except (LookupError, UnicodeDecodeError):
        return raw.decode("utf-8", errors="replace")


def parse_echo_depth(request: Request) -> int:
    raw = request.headers.get("x-echo-depth", "0").strip()
    try:
        depth = int(raw)
    except ValueError:
        return 0
    return max(0, depth)


async def _call_backend(
    client: httpx.AsyncClient,
    url: str,
    body: bytes,
    content_type: str | None,
    next_depth: int,
) -> dict[str, Any]:
    entry: dict[str, Any] = {"url": sanitize_backend_url(url)}
    headers: dict[str, str] = {"X-Echo-Depth": str(next_depth)}
    if content_type:
        headers["Content-Type"] = content_type
    started = time.perf_counter()
    try:
        resp = await client.post(url, content=body, headers=headers, follow_redirects=False)
    except httpx.HTTPError as exc:
        entry["duration"] = f"{time.perf_counter() - started:.6f}s"
        entry["error"] = str(exc)
        return entry

    duration = f"{time.perf_counter() - started:.6f}s"
    entry["duration"] = duration
    entry["status"] = resp.status_code
    peer_host = resp.headers.get("x-hostname")
    if peer_host:
        entry["hostname"] = peer_host

    if resp.status_code >= 300:
        reason = resp.reason_phrase or "request failed"
        text = (resp.text or "")[:200]
        entry["error"] = f"HTTP {resp.status_code} {reason}" + (f": {text}" if text else "")
        return entry

    if len(resp.content) > MAX_BACKEND_BODY:
        entry["error"] = f"backend response over {MAX_BACKEND_BODY} bytes"
        return entry

    if resp.status_code == 200:
        try:
            data = resp.json()
        except (json.JSONDecodeError, ValueError):
            return entry
        if isinstance(data, dict):
            if "hostname" in data and isinstance(data["hostname"], str):
                entry["hostname"] = data["hostname"]
            if isinstance(data.get("backends"), list):
                entry["backends"] = data["backends"]
        return entry

    # 202 leaf (or other 2xx without graph)
    return entry


async def fan_out(
    body: bytes,
    *,
    content_type: str | None,
    depth: int,
) -> list[dict[str, Any]]:
    urls = list(state.settings.backend_urls)
    if not urls:
        return []

    if depth >= MAX_ECHO_DEPTH:
        return [
            {
                "url": sanitize_backend_url(url),
                "error": f"max echo depth of {MAX_ECHO_DEPTH} exceeded",
            }
            for url in urls
        ]

    timeout = httpx.Timeout(
        timeout=state.settings.http_client_timeout or None,
        connect=state.settings.http_client_dial_timeout or None,
    )
    next_depth = depth + 1
    async with httpx.AsyncClient(timeout=timeout) as client:
        results = await asyncio.gather(
            *[
                _call_backend(client, url, body, content_type, next_depth)
                for url in urls
            ]
        )
    return list(results)
