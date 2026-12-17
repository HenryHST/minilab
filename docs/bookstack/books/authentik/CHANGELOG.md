# Changelog — Buch Authentik

## [1.6.0] - 2026-12-17

### Changed

- Chart-Pin **2026.11.1**. Server und Worker `2026.11.1-distroless`, Outposts ohne Suffix
- Quelle verweist auf Infra_LAB `09-upgrade-2026.11.1.md`

## [1.5.0] - 2026-12-04

### Changed

- Chart-Pin **2026.11.0**. Server und Worker distroless, Outposts ohne Suffix, DB-IP Lite im Image, MaxMind-Sidecar aus
- Deploy-Check nennt das Image und die Health-Route. Kein Shell-Exec in den Server

## [1.4.0] - 2026-10-26

### Added

- Kapitel **Incident 2026-10-26 Redis→Valkey** (STS CrashLoop RDB v15, Replication-Smoke) mit Archify-Grafiken

## [1.3.4] - 2026-10-26

### Changed

- Dedicated Broker: Redis → **Valkey 9.1.2-alpine** (`authentik-redis` STS); Verify mit `valkey-cli` + Replication-Smoke
