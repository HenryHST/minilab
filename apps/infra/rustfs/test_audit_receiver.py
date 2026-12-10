"""Unit tests for the RustFS audit webhook receiver."""

from __future__ import annotations

import json
import threading
import unittest
import urllib.error
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

import audit_receiver as receiver


class ClassifyTests(unittest.TestCase):
    def test_put_is_ok_with_bounded_labels(self) -> None:
        labels = receiver.classify(
            {
                "api": {"name": "PutObject", "bucket": "longhorn-backups", "statusCode": 200},
                "accessKey": "secret-looking",
                "requestPath": "/longhorn-backups/obj",
            }
        )
        self.assertEqual(
            labels,
            {
                "job": "rustfs-audit",
                "api": "PutObject",
                "status": "200",
                "bucket": "longhorn-backups",
                "class": "ok",
            },
        )
        self.assertNotIn("accessKey", labels)

    def test_auth_and_delete_classes(self) -> None:
        self.assertEqual(receiver.classify({"api": {"name": "GetObject", "statusCode": 403}})["class"], "auth")
        self.assertEqual(receiver.classify({"api": {"name": "DeleteBucket", "statusCode": 200}})["class"], "delete")
        self.assertEqual(receiver.classify({"api": {"name": "PutObject", "statusCode": 500}})["class"], "error")

    def test_timestamp_milliseconds_become_nanoseconds(self) -> None:
        self.assertEqual(receiver.event_timestamp_ns({"time": 1719331200000}), "1719331200000000000")

    def test_payload_keeps_the_raw_record(self) -> None:
        record = {"version": "1", "requestID": "abc", "api": {"name": "PutObject", "statusCode": 200}}
        payload = json.loads(receiver.loki_payload(record))
        stream = payload["streams"][0]
        self.assertEqual(stream["stream"]["api"], "PutObject")
        self.assertEqual(json.loads(stream["values"][0][1])["requestID"], "abc")


class DedupTests(unittest.TestCase):
    def test_second_request_id_is_remembered(self) -> None:
        config = receiver.Config("token", "http://loki/push", "/rustfs", 2)
        self.assertFalse(config.already_seen("a"))
        config.remember("a")
        self.assertTrue(config.already_seen("a"))
        self.assertFalse(config.already_seen(""))

    def test_dedup_cap_forgets_the_oldest(self) -> None:
        config = receiver.Config("token", "http://loki/push", "/rustfs", 2)
        config.remember("a")
        config.remember("b")
        config.remember("c")
        self.assertFalse(config.already_seen("a"))


class HttpTests(unittest.TestCase):
    def setUp(self) -> None:
        self.pushed: list[bytes] = []
        self.loki_status = 204

        pushed = self.pushed

        class Loki(BaseHTTPRequestHandler):
            def do_POST(self) -> None:  # noqa: N802
                length = int(self.headers.get("Content-Length", "0"))
                pushed.append(self.rfile.read(length))
                self.send_response(outer.loki_status)
                self.send_header("Content-Length", "0")
                self.end_headers()

            def log_message(self, fmt: str, *args) -> None:
                return

        outer = self
        self.loki = ThreadingHTTPServer(("127.0.0.1", 0), Loki)
        self.loki_thread = threading.Thread(target=self.loki.serve_forever, daemon=True)
        self.loki_thread.start()
        loki_port = self.loki.server_address[1]
        config = receiver.Config("s3cret", f"http://127.0.0.1:{loki_port}/loki/api/v1/push", "/rustfs", 8)
        self.server = ThreadingHTTPServer(("127.0.0.1", 0), receiver.make_handler(config))
        self.thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        self.thread.start()
        self.base = f"http://127.0.0.1:{self.server.server_address[1]}"

    def tearDown(self) -> None:
        self.server.shutdown()
        self.loki.shutdown()

    def _request(self, method: str, path: str, body: bytes | None = None, token: str | None = None):
        headers = {}
        if token is not None:
            headers["Authorization"] = f"Bearer {token}"
        request = urllib.request.Request(self.base + path, data=body, headers=headers, method=method)
        try:
            with urllib.request.urlopen(request, timeout=5) as response:
                return response.status, response.read()
        except urllib.error.HTTPError as exc:
            try:
                return exc.code, exc.read()
            finally:
                exc.close()

    def test_head_root_has_no_auth(self) -> None:
        status, body = self._request("HEAD", "/")
        self.assertEqual(status, 200)
        self.assertEqual(body, b"")

    def test_post_requires_bearer_and_reaches_loki(self) -> None:
        denied, _ = self._request("POST", "/rustfs", b"{}", token="nope")
        self.assertEqual(denied, 401)
        record = {"requestID": "req-1", "time": 1719331200000, "api": {"name": "PutObject", "bucket": "b", "statusCode": 200}}
        status, _ = self._request("POST", "/rustfs", json.dumps(record).encode(), token="s3cret")
        self.assertEqual(status, 204)
        self.assertEqual(len(self.pushed), 1)
        again, _ = self._request("POST", "/rustfs", json.dumps(record).encode(), token="s3cret")
        self.assertEqual(again, 204)
        self.assertEqual(len(self.pushed), 1)

    def test_loki_failure_is_retryable(self) -> None:
        self.loki_status = 500
        # The fake Loki still returns 500 via send_response, and push_loki treats >= 300 as failure
        # only when urlopen raises. urllib raises for 500. Good.
        record = {"requestID": "req-err", "api": {"name": "PutObject", "statusCode": 200}}
        status, _ = self._request("POST", "/rustfs", json.dumps(record).encode(), token="s3cret")
        self.assertEqual(status, 503)
        self.loki_status = 204
        status, _ = self._request("POST", "/rustfs", json.dumps(record).encode(), token="s3cret")
        self.assertEqual(status, 204)


class ManifestSyncTests(unittest.TestCase):
    def test_configmap_embeds_the_receiver_source(self) -> None:
        source = Path(__file__).with_name("audit_receiver.py").read_text()
        if not source.endswith("\n"):
            source += "\n"
        manifest = Path(__file__).with_name("audit-receiver.yaml").read_text()
        marker = "  audit_receiver.py: |\n"
        start = manifest.index(marker) + len(marker)
        lines: list[str] = []
        for line in manifest[start:].splitlines():
            if line.startswith("---") or (line and not line.startswith(" ")):
                break
            if line.strip() == "":
                lines.append("")
                continue
            self.assertTrue(line.startswith("    "), line)
            lines.append(line[4:])
        embedded = "\n".join(lines).rstrip("\n") + "\n"
        self.assertEqual(embedded, source)


if __name__ == "__main__":
    unittest.main()
