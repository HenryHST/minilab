---
title: Observability
book_version: "1.0.1"
---

# Observability

- `/metrics` auf Port 8080, nach Dashboard-Auth nur mit Basic Auth (Admin-User/Passwort). ServiceMonitor `bifrost` im Namespace `bifrost`.
- Grafana-Ordner **Bifrost**. Ohne Provider bleiben LLM-Serien leer.
- OTel-Plugin sendet Traces per HTTP an `otel-collector.otel-collector.svc.cluster.local:4318/v1/traces`. Bifrost hängt den Pfad nicht selbst an. Der Collector verwirft Traces (`nop`), bis ein Trace-Backend existiert. Content-Logging ist aus. Plugin-Metriken sind aus; Prometheus scrapt `/metrics`.

LAN-HTTPRoute setzt HSTS, Frame-Options, nosniff, CSP `frame-ancestors 'none'`, Referrer-Policy. Pangolin `-ext` geht am Gateway vorbei; fehlen die Header dort, ist das erwartet.
