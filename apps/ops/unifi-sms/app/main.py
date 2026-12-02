from __future__ import annotations

import time
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException, Response
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from prometheus_client import CONTENT_TYPE_LATEST, Counter, Histogram, generate_latest
from starlette.requests import Request

from app.api.v1 import api_router
from app.config import APP_VERSION, state
from app.logs import ring
from app.modem import modem
from app.oidc import router as oidc_router
from app.webhooks import router as webhook_router

_STATIC = Path(__file__).resolve().parent / "static"

REQUESTS = Counter(
    "unifi_sms_http_requests_total",
    "Total HTTP requests",
    ["method", "handler", "status"],
)
LATENCY = Histogram(
    "unifi_sms_http_request_duration_seconds",
    "HTTP request latency in seconds",
    ["method", "handler"],
)


@asynccontextmanager
async def lifespan(_: FastAPI):
    modem.refresh_config()
    ring.emit(
        f"unifi-sms {APP_VERSION} starting ui={state.settings.ui_enabled} "
        f"auth={state.settings.auth_mode} modem={'yes' if modem.status.configured else 'no'}",
        "INFO",
    )
    yield
    await modem.close()


app = FastAPI(
    title="unifi-sms",
    version=APP_VERSION,
    description="UniFi U5G SMS bridge for Authentik",
    lifespan=lifespan,
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    openapi_url="/openapi.json",
)
app.include_router(webhook_router)
app.include_router(api_router)
app.include_router(oidc_router)


@app.middleware("http")
async def metrics_middleware(request: Request, call_next):
    start = time.perf_counter()
    response = await call_next(request)
    handler = request.scope.get("route")
    path_template = getattr(handler, "path", request.url.path) if handler else request.url.path
    if path_template != "/metrics":
        REQUESTS.labels(request.method, path_template, str(response.status_code)).inc()
        LATENCY.labels(request.method, path_template).observe(time.perf_counter() - start)
    return response


@app.get("/healthz")
def healthz() -> dict:
    return {"status": "ok", "version": APP_VERSION}


@app.get("/readyz")
def readyz() -> JSONResponse:
    modem.refresh_config()
    if state.settings.dry_run or not modem.status.configured:
        return JSONResponse({"status": "ready", "mode": "dry-run"})
    return JSONResponse({"status": "ready", "connected": modem.status.connected})


@app.get("/metrics")
def metrics() -> Response:
    return Response(content=generate_latest(), media_type=CONTENT_TYPE_LATEST)


if _STATIC.is_dir():
    app.mount("/static", StaticFiles(directory=str(_STATIC)), name="static")


def _spa() -> FileResponse:
    if not state.settings.ui_enabled:
        raise HTTPException(status_code=404, detail="UI disabled")
    return FileResponse(_STATIC / "index.html")


@app.get("/")
@app.get("/login")
@app.get("/logs")
def spa_routes() -> FileResponse:
    return _spa()
