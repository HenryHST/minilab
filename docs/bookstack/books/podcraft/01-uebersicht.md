---
title: podcraft
chapter: uebersicht
---

# podcraft

Control plane für k3s-Workloads im minilab (Issue [#146](https://github.com/HenryHST/minilab/issues/146)).

| | |
|---|---|
| Host | `https://podcraft.stadthagen.dev` |
| Namespace | `podcraft` |
| Image | `ghcr.io/henryhst/podcraft` → `git.stadthagen.dev/dev/podcraft` |
| UI | Pulse (Schedule-Band, Hell/Dunkel, DE/EN, Log-Widget, animierter Herzschlag) |
| Auth | Authentik ForwardAuth (UI) + HTTP Basic für HA (`PODCRAFT_AUTH_MODE=both`), Gruppe `podcraft_admins` |

Gesteuerte Apps (MVP): `drawio`, `it-tools` — Day/Night 06:30–23:45 Europe/Berlin.

**UI:** Settings → Anzeige und Podinfo Controls nutzen Liquid-Toggles; SMS-Formular (An/Nachricht) floating Labels — siehe auch Infra_LAB K3s Kap. 25/33.

**Home Assistant:** Credentials unter Systemeinstellungen → „HA-Passwort rotieren“; Anleitung → [Home Assistant](02-home-assistant.md).

**Incident 2026-10-26** (Argo Missing / Traefik DEFAULT CERT / Registry 401 / amd64): → [Incident Missing / HA SSL](03-incident-2026-10-26-missing-ha-ssl.md).

**Trivy 2026-11-09** (msgpack/setuptools/urllib3/zlib1g): → [Fix-Report](04-trivy-fix-report-2026-11-09.md) · Image-Ziel `0.4.1`.

Code: minilab `apps/dev/podcraft/`. Pull-Secret: Infra_LAB `registry-pull` in NS `podcraft`.
