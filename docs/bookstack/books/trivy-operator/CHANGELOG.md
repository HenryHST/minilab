# trivy-operator — Changelog

## 1.5.0 — 2026-12-27

- Betrieb: RBAC-Härtung Grafana/Loki-Sidecar (nur ConfigMaps), kube-state-metrics ohne Secret-Collector
- Betrieb: Operator-RBAC (cert-manager, CNPG, Longhorn, Argo CD, Cilium, Trivy) als akzeptiert dokumentiert
- Betrieb: Lab-Jobs mit `pods/exec` laut ADR-0015 behalten; App-Pod Token-Mount und Restore-Deadlines

## 1.4.0 — 2026-12-11

- Pins: Helm-Chart **0.39.0** (Operator **0.37.0**), Trivy-Server-Image **0.77.0**
- Vorheriger Git-Pin war Chart **0.38.1** (Operator **0.36.1**); die Kapitel nannten noch Chart **0.37.0** / Operator **0.35.0**

## 1.3.0 — 2026-10-28

- Betrieb: Querverweis App-Findings **newt** (ConfigAudit gehärtet; `AVD-KSV-0125` akzeptiert) → Buch Newt

## 1.2.0 — 2026-10-20

- Pins: Helm-Chart **0.37.0** (Operator **0.35.0**), Trivy-Server-Image **0.76.0**
- Neues Kapitel **Upgrade** — wiederverwendbare Anleitung (Chart≠Operator-Mapping, Values-Pin, Verify, Rollback)
- Architektur / Betrieb: Versions-Tabelle und Pflege-Verweis aktualisiert

## 1.1.0 — 2026-10-03

- built-in Trivy-Server, ClusterIP ServiceMonitor, Grafana 17813, private registry Notes
