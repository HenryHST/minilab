from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from app.auth import Principal, require_sms
from app import sms_client

router = APIRouter(prefix="/sms")


class SendIn(BaseModel):
    to: str = Field(min_length=8, max_length=20)
    message: str = Field(min_length=1, max_length=480)


class SendOut(BaseModel):
    ok: bool
    parts: int


class StatusOut(BaseModel):
    configured: bool
    connected: bool = False
    dry_run: bool = False
    host: str = ""
    last_error: str | None = None
    sent_today: int = 0
    daily_cap: int = 0
    rate_per_minute: int = 0
    allow_prefixes: str = ""
    ui_enabled: bool = False
    bridge_configured: bool = False
    firmware: str = ""
    model: str = ""
    operator: str = ""


@router.get("/status", response_model=StatusOut)
async def sms_status(_: Principal = Depends(require_sms)) -> StatusOut:
    if not sms_client.configured():
        return StatusOut(configured=False, bridge_configured=False)
    try:
        raw = await sms_client.get_status()
    except sms_client.SmsError as exc:
        raise HTTPException(status_code=exc.status_code, detail=str(exc)) from exc
    return StatusOut(
        configured=bool(raw.get("configured")),
        connected=bool(raw.get("connected")),
        dry_run=bool(raw.get("dry_run")),
        host=str(raw.get("host") or ""),
        last_error=raw.get("last_error"),
        sent_today=int(raw.get("sent_today") or 0),
        daily_cap=int(raw.get("daily_cap") or 0),
        rate_per_minute=int(raw.get("rate_per_minute") or 0),
        allow_prefixes=str(raw.get("allow_prefixes") or ""),
        ui_enabled=bool(raw.get("ui_enabled")),
        bridge_configured=True,
        firmware=str(raw.get("firmware") or ""),
        model=str(raw.get("model") or ""),
        operator=str(raw.get("operator") or ""),
    )


@router.post("/send", response_model=SendOut)
async def sms_send(body: SendIn, _: Principal = Depends(require_sms)) -> SendOut:
    try:
        raw = await sms_client.send_sms(to=body.to, message=body.message)
    except sms_client.SmsError as exc:
        raise HTTPException(status_code=exc.status_code, detail=str(exc)) from exc
    return SendOut(ok=bool(raw.get("ok", True)), parts=int(raw.get("parts") or 1))
