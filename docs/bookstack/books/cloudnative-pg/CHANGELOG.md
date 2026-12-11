# cloudnative-pg — Changelog

## 1.7.0 — 2026-12-11

- Pin: Helm-Chart **0.30.0** (Operator **1.31.0**). Vorheriger Git-Pin war Chart **0.29.2** (Operator **1.30.2**); README und Values nannten noch Chart **0.29.1** / Operator **1.30.1**
- Der Sprung rollt jeden Cluster einmal neu. Eine Instanz, kurzer Ausfall: `authentik-pg`, `paperless-pg`, `termix`. Zwei Instanzen: `gatus`
- `CONNECT` von `PUBLIC` gilt nur für Datenbanken, die der Operator nach dem Upgrade anlegt. Bestehende Cluster behalten ihre Rechte
- Postgres-Images und `plugin-barman-cloud` (Chart **0.9.0**) bleiben
