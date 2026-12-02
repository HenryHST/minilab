from __future__ import annotations

from typing import Any

import httpx

from app.config import state


class SmsError(Exception):
    def __init__(self, message: str, *, status_code: int = 502) -> None:
        super().__init__(message)
        self.status_code = status_code


def _base_url() -> str:
    return (state.settings.unifi_sms_base_url or "").rstrip("/")


def _token() -> str:
    return (state.settings.unifi_sms_api_token or "").strip()


def configured() -> bool:
    return bool(_base_url() and _token())


async def _request(method: str, path: str, *, json: dict[str, Any] | None = None) -> Any:
    if not configured():
        raise SmsError("UniFi SMS bridge is not configured", status_code=503)
    headers = {
        "Authorization": f"Bearer {_token()}",
        "Accept": "application/json",
    }
    url = f"{_base_url()}{path}"
    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            resp = await client.request(method, url, headers=headers, json=json)
    except httpx.HTTPError as exc:
        raise SmsError(f"UniFi SMS unreachable: {exc}", status_code=502) from exc

    if resp.status_code >= 400:
        detail = (resp.text or resp.reason_phrase or "request failed")[:300]
        raise SmsError(detail, status_code=resp.status_code)
    if resp.status_code == 204 or not resp.content:
        return None
    return resp.json()


async def send_sms(*, to: str, message: str) -> dict[str, Any]:
    data = await _request("POST", "/api/v1/send", json={"to": to, "message": message})
    if not isinstance(data, dict):
        raise SmsError("Unexpected send response", status_code=502)
    return data


async def get_status() -> dict[str, Any]:
    data = await _request("GET", "/api/v1/status")
    if not isinstance(data, dict):
        raise SmsError("Unexpected status response", status_code=502)
    return data
