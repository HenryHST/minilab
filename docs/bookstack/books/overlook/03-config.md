---
title: Config
book_version: "1.1.0"
---

# Config

> **Buch** v1.1.0 · Stand: 2026-12-09

Die gesamte Laufzeitkonfiguration steht in ConfigMap `overlook-config`, Schlüssel `overlook.yaml`, gemountet read-only nach `/etc/overlook/overlook.yaml`. Image-Default-Pfad, kein Extra-Flag. Änderungen an der ConfigMap wirken erst nach `kubectl -n overlook rollout restart deploy/overlook`.

`${VAR}` kommt aus Secret `overlook/overlook-sources` (Pod-Env). Fehlt das Secret oder ein Schlüssel, startet der Pod nicht. Werte liegen in SecretSpec, nicht im Git. Konten legt ein Mensch an; Ansible schreibt nur das Secret.

## Gatus

| Feld | Wert |
|------|------|
| `url` | `http://gatus.status.svc.cluster.local` (Service-Port 80, Pod-Port 8080) |
| `link` | `https://status.stadthagen.dev` |
| `threshold` | `4` (gleich `failure-threshold` der Gatus-Alerts) |

`areas`: Gruppen `homelab`, `apps`, `plattform` und `sso` landen im Bereich apps, `storage` im Bereich storage. `extern` hat keinen Bereich; Probleme daraus bleiben auf der Übersicht.

Jede Kachel mit einem gleichnamigen Gatus-Check trägt `check:` (zum Beispiel `paperless`, `forgejo`). Gatus und Proxmox haben keinen solchen Check.

## Proxmox

| Feld | Wert |
|------|------|
| `url` | `https://pve01.stadthagen.dev:8006` |
| `token` | `overlook@pve!overlook` |
| `secret` | `${PROXMOX_SECRET}` |

Öffentliches Zertifikat, kein `ca`. User `overlook@pve`, Rolle `PVEAuditor`, Token `overlook` mit `privsep 0`. Today: Gäste an.

## Home Assistant

| Feld | Wert |
|------|------|
| `url` | `http://192.168.0.106:8123` |
| `token` | `${HOMEASSISTANT_TOKEN}` |
| `link` | `https://ha02.stadthagen.dev` |

Long-Lived Token eines Benutzers ohne Administrator. Aufgaben: wartende Updates und Batterien unter 20 Prozent.

## Forgejo

| Feld | Wert |
|------|------|
| `url` | `http://forgejo-http.forgejo.svc.cluster.local:3000` |
| `token` | `${FORGEJO_TOKEN}` |
| `link` | `https://git.stadthagen.dev` |

Repos: `dev/podcraft`, `dev/paperless-erechnung`, `dev/vw-restore`, `ops/k8s-toolbox`, `ops/unifi-sms`. Nur `git.stadthagen.dev`, nicht GitHub. Admin-Token nur mit `read:repository` und `read:admin`. Aufgaben: offene Renovate-PRs, Runner, fehlgeschlagene Actions der Woche.

## Paperless

| Feld | Wert |
|------|------|
| `url` | `http://paperless-web.paperless.svc.cluster.local:8000` |
| `token` | `${PAPERLESS_TOKEN}` |
| `link` | `https://paperless.stadthagen.dev` |

Benutzer mit Admin, ohne Superuser, nur `view_paperlesstask` und `view_global_statistics`. `PAPERLESS_ALLOWED_HOSTS` enthält den Cluster-Namen, sonst lehnt Django den Host ab. Today: Dokumente und Inbox.

## Audiobookshelf

| Feld | Wert |
|------|------|
| `url` | `http://audiobookshelf.audiobookshelf.svc.cluster.local` |
| `key` | `${AUDIOBOOKSHELF_KEY}` |
| `link` | `https://audiobookshelf.stadthagen.dev` |

API-Key eines Admin-Benutzers ohne Ablauf. Today: gehörte Minuten seit Mitternacht.

## Prometheus

Eine Quelle:

| Feld | Wert |
|------|------|
| `url` | `http://kube-prometheus-stack-prometheus.monitoring.svc.cluster.local:9090` |
| `alertmanager` | `http://kube-prometheus-stack-alertmanager.monitoring.svc.cluster.local:9093` |
| `link` | `https://prometheus.stadthagen.dev` |

`areas` ordnet bestehende Gruppennamen den UI-Bereichen zu:

| Bereich | Gruppen |
|---------|---------|
| servers | `baseline.proxmox`, `nxk3.node.stability`, `nxk3.kube-vip`, `baseline.platform`, `baseline.prometheus` |
| network | `baseline.cilium`, `gateway.edge` |
| storage | `longhorn.share`, `cnpg.availability`, `cnpg.backup`, `cnpg.wal` |
| apps | `baseline.workload`, `authentik.availability`, `gatus`, `wud` |

Der Schlüssel `gatus` in dieser Tabelle ist ein Prometheus-Bereich im UI-Abschnitt **apps**. Die Gatus-API ist die eigene Quelle oben.

## Bewusst nicht konfiguriert

- Watchdog bleibt ein dauerndes Problem
- Pangolin, OIDC, SMTP
