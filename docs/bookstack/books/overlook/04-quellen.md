---
title: Quellen
book_version: "1.1.0"
---

# Quellen

> **Buch** v1.1.0 · Stand: 2026-12-09

## Repo

- App: [`apps/monitoring/overlook/`](../../../../apps/monitoring/overlook/)
- README: [`apps/monitoring/overlook/README.md`](../../../../apps/monitoring/overlook/README.md)
- Deployment, Service, ConfigMap, Certificate, HTTPRoute, NetworkPolicy im selben Ordner
- Gateway-Listener `https-overlook`: [`apps/infra/gateway/gateway.yaml`](../../../../apps/infra/gateway/gateway.yaml)
- ApplicationSet: [`apps/argocd-apps/raw/applicationset-monitoring.yaml`](../../../../apps/argocd-apps/raw/applicationset-monitoring.yaml)
- Prometheus-/Alertmanager-Ingress: [`apps/monitoring/kube-prometheus-stack/manifests/networkpolicy.yaml`](../../../../apps/monitoring/kube-prometheus-stack/manifests/networkpolicy.yaml)
- Homepage-Kachel: [`apps/dev/web/config/services.yaml`](../../../../apps/dev/web/config/services.yaml)

## Upstream

- [bnlqn/overlook](https://github.com/bnlqn/overlook) — Image `ghcr.io/bnlqn/overlook:0.8.1`

## Verwandte Bücher

- [Gatus](../gatus/01-uebersicht.md) — Health-Checks; Overlook liest die API und setzt `check:` an den Kacheln
- SecretSpec `PROXMOX_SECRET`, `HOMEASSISTANT_TOKEN`, `FORGEJO_TOKEN`, `PAPERLESS_TOKEN`, `AUDIOBOOKSHELF_KEY` → Secret `overlook/overlook-sources`
- [Kromgo](../kromgo/01-uebersicht.md) — Prometheus-Badges, gleicher Gateway-VIP, nur LAN
