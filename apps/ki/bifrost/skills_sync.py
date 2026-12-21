#!/usr/bin/env python3
"""Import Bifrost skills from a Git checkout through the admin API."""

from __future__ import annotations

import json
import mimetypes
import os
import ssl
import sys
import urllib.error
import urllib.parse
import urllib.request
from http.cookiejar import CookieJar
from pathlib import Path

SKIP_FILES = {"SKILL.md", "VERSION"}
MAX_DESCRIPTION_BYTES = 1024


def clip_description(text: str) -> str:
    raw = text.encode("utf-8")
    if len(raw) <= MAX_DESCRIPTION_BYTES:
        return text
    return raw[:MAX_DESCRIPTION_BYTES].decode("utf-8", errors="ignore")


def env(name: str) -> str:
    value = os.environ.get(name, "").strip()
    if not value:
        raise SystemExit(f"missing {name}")
    return value


def parse_skill_md(text: str) -> tuple[dict[str, str], str]:
    if not text.startswith("---\n"):
        raise ValueError("SKILL.md needs YAML frontmatter")
    end = text.find("\n---\n", 4)
    if end == -1:
        raise ValueError("SKILL.md frontmatter is not closed")
    meta: dict[str, str] = {}
    key = None
    folded: list[str] = []

    def flush() -> None:
        nonlocal key, folded
        if key is not None:
            meta[key] = " ".join(part for part in folded if part).strip().strip("\"'")
        key = None
        folded = []

    for line in text[4:end].splitlines():
        if key and (line.startswith(" ") or line.startswith("\t")):
            folded.append(line.strip())
            continue
        flush()
        if ":" not in line or line.startswith(" ") or line.startswith("#"):
            continue
        raw_key, raw_val = line.split(":", 1)
        key = raw_key.strip()
        value = raw_val.strip()
        if value in {">", "|", ">-", "|-", ""}:
            folded = []
        else:
            folded = [value]
    flush()
    return meta, text[end + 5 :]


class Client:
    def __init__(self, base: str, username: str, password: str) -> None:
        self.base = base.rstrip("/")
        self.username = username
        self.password = password
        self.cookies = CookieJar()
        ctx = ssl.create_default_context()
        self.opener = urllib.request.build_opener(
            urllib.request.HTTPCookieProcessor(self.cookies),
            urllib.request.HTTPSHandler(context=ctx),
        )

    def request(
        self,
        method: str,
        path: str,
        *,
        data: bytes | None = None,
        headers: dict[str, str] | None = None,
        content_type: str | None = None,
    ) -> tuple[int, bytes]:
        req_headers = dict(headers or {})
        if content_type:
            req_headers["Content-Type"] = content_type
        req = urllib.request.Request(
            self.base + path, data=data, headers=req_headers, method=method
        )
        try:
            with self.opener.open(req, timeout=120) as resp:
                return resp.status, resp.read()
        except urllib.error.HTTPError as exc:
            return exc.code, exc.read()

    def login(self) -> None:
        payload = json.dumps(
            {"username": self.username, "password": self.password}
        ).encode()
        status, body = self.request(
            "POST", "/api/session/login", data=payload, content_type="application/json"
        )
        if status >= 400:
            raise SystemExit(f"login failed: HTTP {status}")
        token = ""
        try:
            parsed = json.loads(body.decode() or "{}")
            if isinstance(parsed, dict):
                token = str(parsed.get("token") or parsed.get("session_token") or "")
        except json.JSONDecodeError:
            token = ""
        if token:
            self.token = token
        else:
            self.token = ""
        basic = urllib.parse.quote(self.username) + ":" + urllib.parse.quote(self.password)
        import base64

        self.basic = base64.b64encode(f"{self.username}:{self.password}".encode()).decode()

    def auth_headers(self) -> dict[str, str]:
        if getattr(self, "token", ""):
            return {"Authorization": f"Bearer {self.token}"}
        return {"Authorization": f"Basic {self.basic}"}

    def json(self, method: str, path: str, payload: dict | None = None) -> dict:
        data = None if payload is None else json.dumps(payload).encode()
        status, body = self.request(
            method,
            path,
            data=data,
            headers=self.auth_headers(),
            content_type="application/json" if payload is not None else None,
        )
        if status >= 400:
            raise RuntimeError(f"{method} {path} -> HTTP {status}: {body[:300]!r}")
        if not body:
            return {}
        parsed = json.loads(body.decode())
        return parsed if isinstance(parsed, dict) else {"data": parsed}

    def upload(self, path: Path, rel: str) -> dict[str, str]:
        boundary = "bifrostskillsync"
        filename = path.name
        mime = mimetypes.guess_type(filename)[0] or "application/octet-stream"
        file_bytes = path.read_bytes()
        parts = [
            f"--{boundary}\r\nContent-Disposition: form-data; name=\"path\"\r\n\r\n{rel}\r\n".encode(),
            (
                f"--{boundary}\r\nContent-Disposition: form-data; name=\"file\"; "
                f'filename="{filename}"\r\nContent-Type: {mime}\r\n\r\n'
            ).encode()
            + file_bytes
            + b"\r\n",
            f"--{boundary}--\r\n".encode(),
        ]
        status, body = self.request(
            "POST",
            "/api/skills/files/upload",
            data=b"".join(parts),
            headers=self.auth_headers(),
            content_type=f"multipart/form-data; boundary={boundary}",
        )
        if status >= 400:
            raise RuntimeError(f"upload {rel} -> HTTP {status}")
        parsed = json.loads(body.decode())
        upload_id = parsed.get("upload_id")
        storage_key = parsed.get("storage_key")
        blob_id = parsed.get("blob_id")
        if not upload_id or not (storage_key or blob_id):
            raise RuntimeError(f"upload {rel} missing storage reference")
        uploaded = {"upload_id": str(upload_id)}
        if storage_key:
            uploaded["storage_key"] = str(storage_key)
        if blob_id:
            uploaded["blob_id"] = str(blob_id)
        return uploaded


def list_skills(client: Client) -> dict[str, dict]:
    found: dict[str, dict] = {}
    offset = 0
    while True:
        page = client.json("GET", f"/api/skills?limit=100&offset={offset}")
        skills = page.get("skills") or []
        for item in skills:
            found[item["name"]] = item
        total = int(page.get("total") or 0)
        offset += len(skills)
        if not skills or offset >= total:
            break
    return found


def skill_files(folder: Path) -> list[tuple[Path, str]]:
    files = []
    for path in sorted(folder.rglob("*")):
        if not path.is_file():
            continue
        rel = path.relative_to(folder).as_posix()
        if rel in SKIP_FILES or path.name == ".DS_Store":
            continue
        files.append((path, rel))
    return files


def payload_for(folder: Path, client: Client) -> dict:
    meta, body = parse_skill_md((folder / "SKILL.md").read_text())
    name = folder.name
    description = clip_description(meta.get("description") or name)
    version = (folder / "VERSION").read_text().strip()
    files = []
    for path, rel in skill_files(folder):
        uploaded = client.upload(path, rel)
        mime = mimetypes.guess_type(path.name)[0] or "application/octet-stream"
        files.append(
            {
                "path": rel,
                "source_type": "upload",
                "mime_type": mime,
                **uploaded,
            }
        )
    payload = {
        "name": name,
        "description": description,
        "skill_md_body": body,
        "version": version,
        "files": files,
    }
    if meta.get("license"):
        payload["license"] = meta["license"]
    return payload


def main() -> None:
    root = Path(env("SKILLS_ROOT"))
    client = Client(env("BIFROST_URL"), env("BIFROST_ADMIN_USERNAME"), env("BIFROST_ADMIN_PASSWORD"))
    client.login()
    existing = list_skills(client)
    created = updated = skipped = 0
    for folder in sorted(path for path in root.iterdir() if path.is_dir()):
        version = (folder / "VERSION").read_text().strip()
        current = existing.get(folder.name)
        if current and current.get("latest_version") == version:
            skipped += 1
            print(f"skip {folder.name} {version}")
            continue
        payload = payload_for(folder, client)
        if current:
            update = {k: v for k, v in payload.items() if k != "name"}
            client.json("PUT", f"/api/skills/{current['id']}", update)
            updated += 1
            print(f"update {folder.name} {version}")
        else:
            client.json("POST", "/api/skills", payload)
            created += 1
            print(f"create {folder.name} {version}")
    print(f"done created={created} updated={updated} skipped={skipped}")


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:  # noqa: BLE001
        print(f"sync failed: {exc}", file=sys.stderr)
        raise SystemExit(1) from exc
