---
title: Config
book_version: "1.0.0"
---

# Config

> **Buch** v1.0.0 · Stand: 2026-12-08

Die gesamte Laufzeitkonfiguration steht in ConfigMap `overlook-config`, Schlüssel `overlook.yaml`, gemountet read-only nach `/etc/overlook/overlook.yaml`. Image-Default-Pfad, kein Extra-Flag. Änderungen an der ConfigMap wirken erst nach `kubectl -n overlook rollout restart deploy/overlook`.

Weitere Quellen bleiben draußen, bis sie ein Secret brauchen. Dafür ist in der Config kein Platzhalter gesetzt.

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

Der Schlüssel `gatus` ist ein Prometheus-Bereich im UI-Abschnitt **apps**, keine Gatus-API. Gatus selbst ist keine Overlook-Quelle.

## Tools

Statische Links, keine Abfrage:

| Name | URL |
|------|-----|
| Argo CD | https://argocd.stadthagen.dev |
| Grafana | https://grafana.stadthagen.dev |
| Prometheus | https://prometheus.stadthagen.dev |
| Alertmanager | https://alert-manager.stadthagen.dev |
| Headlamp | https://headlamp.stadthagen.dev |
| Hubble | https://hubble.stadthagen.dev |
| Longhorn | https://longhorn.stadthagen.dev |
| Loki | https://loki.stadthagen.dev |
| Kromgo | https://kromgo.stadthagen.dev |

## Bewusst nicht konfiguriert

- Gatus als Datenquelle (Egress `status:8080` bleibt in der NetworkPolicy)
- Weitere Quellen, die ein Secret brauchen (`${VAR}` ist im Kommentar vorgesehen, nicht in der Datei)
- Pangolin, OIDC, SMTP
