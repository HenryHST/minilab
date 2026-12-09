"""HTTP echo call-graph tests (podinfo-compatible)."""

from __future__ import annotations

import os

import httpx
import pytest
import pytest_asyncio
from httpx import ASGITransport

# Auth none + dry-run so app boots without cluster secrets.
os.environ.setdefault("PODCRAFT_AUTH_MODE", "none")
os.environ.setdefault("PODCRAFT_DRY_RUN", "true")
os.environ.setdefault("PODCRAFT_SMS_ENABLED", "false")
os.environ.setdefault("PODCRAFT_SCHEDULE_ENABLED", "false")


@pytest.fixture()
def app_module(monkeypatch):
    from app import config as config_mod
    from app.config import Settings

    settings = Settings(
        auth_mode="none",
        dry_run=True,
        sms_enabled=False,
        schedule_enabled=False,
        backend_urls=[],
        http_client_timeout=5.0,
        http_client_dial_timeout=1.0,
    )
    config_mod.state.settings = settings
    monkeypatch.setenv("HOSTNAME", "test-pod")
    from app import main as main_mod

    return main_mod, settings


@pytest_asyncio.fixture()
async def client(app_module):
    main_mod, _ = app_module
    transport = ASGITransport(app=main_mod.app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac


@pytest.mark.asyncio
async def test_echo_leaf_202(client, app_module):
    _, settings = app_module
    settings.backend_urls = []
    resp = await client.post("/echo", content=b"hello", headers={"Content-Type": "text/plain"})
    assert resp.status_code == 202
    assert resp.content == b"hello"
    assert resp.headers.get("x-hostname") == "test-pod"
    assert "app;dur=" in (resp.headers.get("server-timing") or "")


@pytest.mark.asyncio
async def test_api_echo_alias(client, app_module):
    _, settings = app_module
    settings.backend_urls = []
    resp = await client.post("/api/echo", content=b"ping")
    assert resp.status_code == 202
    assert resp.content == b"ping"


@pytest.mark.asyncio
async def test_echo_fan_out_200(client, app_module, monkeypatch):
    main_mod, settings = app_module
    settings.backend_urls = ["http://orders:8080/echo", "http://catalog:8080/echo"]

    async def fake_fan_out(body, *, content_type, depth):
        assert body == b"hello"
        assert depth == 0
        return [
            {
                "url": "http://orders:8080/echo",
                "status": 200,
                "duration": "0.001000s",
                "hostname": "orders-1",
                "backends": [
                    {
                        "url": "http://payments:8080/echo",
                        "status": 202,
                        "duration": "0.000500s",
                        "hostname": "payments-1",
                    }
                ],
            },
            {
                "url": "http://catalog:8080/echo",
                "status": 202,
                "duration": "0.000700s",
                "hostname": "catalog-1",
            },
        ]

    monkeypatch.setattr(main_mod, "fan_out", fake_fan_out)
    resp = await client.post("/echo", content=b"hello")
    assert resp.status_code == 200
    data = resp.json()
    assert data["hostname"] == "test-pod"
    assert data["body"] == "hello"
    assert len(data["backends"]) == 2
    assert data["backends"][0]["hostname"] == "orders-1"
    assert data["backends"][0]["backends"][0]["url"] == "http://payments:8080/echo"


@pytest.mark.asyncio
async def test_echo_depth_cap(monkeypatch):
    from app import echo as echo_mod
    from app.config import Settings, state

    state.settings = Settings(
        auth_mode="none",
        dry_run=True,
        backend_urls=["http://leaf:8080/echo"],
    )
    results = await echo_mod.fan_out(b"x", content_type="text/plain", depth=10)
    assert len(results) == 1
    assert results[0]["error"] == "max echo depth of 10 exceeded"
    assert "duration" not in results[0]


@pytest.mark.asyncio
async def test_echo_backend_error_in_graph(monkeypatch):
    from app import echo as echo_mod
    from app.config import Settings, state

    state.settings = Settings(
        auth_mode="none",
        dry_run=True,
        backend_urls=["http://down:8080/echo"],
        http_client_timeout=2.0,
        http_client_dial_timeout=0.5,
    )

    def handler(request: httpx.Request) -> httpx.Response:
        raise httpx.ConnectError("connection refused", request=request)

    transport = httpx.MockTransport(handler)
    real_client = httpx.AsyncClient

    class PatchedAsyncClient(real_client):
        def __init__(self, *args, **kwargs):
            kwargs["transport"] = transport
            super().__init__(*args, **kwargs)

    monkeypatch.setattr(echo_mod.httpx, "AsyncClient", PatchedAsyncClient)
    results = await echo_mod.fan_out(b"hi", content_type=None, depth=0)
    assert len(results) == 1
    assert results[0]["url"] == "http://down:8080/echo"
    assert "error" in results[0]
    assert "duration" in results[0]
    assert "status" not in results[0]


@pytest.mark.asyncio
async def test_echo_backend_http_error(monkeypatch):
    from app import echo as echo_mod
    from app.config import Settings, state

    state.settings = Settings(
        auth_mode="none",
        dry_run=True,
        backend_urls=["http://bad:8080/echo"],
    )

    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(503, text="unavailable", headers={"X-Hostname": "bad-1"})

    transport = httpx.MockTransport(handler)

    class PatchedAsyncClient(httpx.AsyncClient):
        def __init__(self, *args, **kwargs):
            kwargs["transport"] = transport
            super().__init__(*args, **kwargs)

    monkeypatch.setattr(echo_mod.httpx, "AsyncClient", PatchedAsyncClient)
    results = await echo_mod.fan_out(b"hi", content_type=None, depth=0)
    assert results[0]["status"] == 503
    assert results[0]["hostname"] == "bad-1"
    assert "error" in results[0]


@pytest.mark.asyncio
async def test_echo_propagates_depth_header(monkeypatch):
    from app import echo as echo_mod
    from app.config import Settings, state

    state.settings = Settings(
        auth_mode="none",
        dry_run=True,
        backend_urls=["http://mid:8080/echo"],
    )
    seen: dict[str, str] = {}

    def handler(request: httpx.Request) -> httpx.Response:
        seen["depth"] = request.headers.get("x-echo-depth", "")
        return httpx.Response(
            202,
            content=b"ok",
            headers={"X-Hostname": "mid-1"},
        )

    transport = httpx.MockTransport(handler)

    class PatchedAsyncClient(httpx.AsyncClient):
        def __init__(self, *args, **kwargs):
            kwargs["transport"] = transport
            super().__init__(*args, **kwargs)

    monkeypatch.setattr(echo_mod.httpx, "AsyncClient", PatchedAsyncClient)
    results = await echo_mod.fan_out(b"hi", content_type=None, depth=2)
    assert seen["depth"] == "3"
    assert results[0]["status"] == 202
    assert results[0]["hostname"] == "mid-1"


@pytest.mark.asyncio
async def test_sanitize_backend_url():
    from app.echo import sanitize_backend_url

    assert (
        sanitize_backend_url("http://user:pass@orders:8080/echo?x=1#frag")
        == "http://orders:8080/echo"
    )


@pytest.mark.asyncio
async def test_echo_root_still_200_when_backend_fails(client, app_module, monkeypatch):
    main_mod, settings = app_module
    settings.backend_urls = ["http://down:8080/echo"]

    async def fake_fan_out(body, *, content_type, depth):
        return [
            {
                "url": "http://down:8080/echo",
                "duration": "0.010000s",
                "error": 'Post "http://down:8080/echo": connection refused',
            }
        ]

    monkeypatch.setattr(main_mod, "fan_out", fake_fan_out)
    resp = await client.post("/echo", content=b"hello")
    assert resp.status_code == 200
    data = resp.json()
    assert "error" in data["backends"][0]
