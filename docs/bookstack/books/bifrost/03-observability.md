---
title: Observability
book_version: "1.3.0"
---

# Observability

- `/metrics` auf Port 8080, nach Dashboard-Auth nur mit Basic Auth (Admin-User/Passwort). ServiceMonitor `bifrost` im Namespace `bifrost`.
- LAN-HTTPRoute leitet `/metrics` nicht weiter. Prometheus scrapt ClusterIP aus Namespace `monitoring`. Pangolin `bifrost-ext` spricht weiter ClusterIP; ohne Admin-Auth bleibt `/metrics` dort `401`.
- Grafana-Ordner **Bifrost**. MCP-Panels nutzen `bifrost_mcp_client_operation_duration_seconds_*` und HTTP `path=~"/mcp.*"`. Ohne Provider bleiben LLM-Serien leer.
- PrometheusRule `bifrost-alerts` in Namespace `monitoring`: Scrape down, StatefulSet weg, MCP-Tool-Fehler.
- OTel-Plugin sendet Traces per HTTP an `otel-collector.otel-collector.svc.cluster.local:4318/v1/traces`. Bifrost hängt den Pfad nicht selbst an. Der Collector verwirft Traces (`nop`), bis ein Trace-Backend existiert. Content-Logging ist aus. Plugin-Metriken sind aus; Prometheus scrapt `/metrics`.

LAN-HTTPRoute setzt HSTS, Frame-Options, nosniff, CSP `frame-ancestors 'none'`, Referrer-Policy. Pangolin `-ext` geht am Gateway vorbei; fehlen die Header dort, ist das erwartet.
