---
title: Deploy & Verify
book_version: "1.1.0"
---

# Deploy & Verify

> **Buch** v1.1.0 · Stand: 2026-12-09

## Sync

Argo Application `overlook` (ApplicationSet [`applicationset-monitoring.yaml`](../../../../apps/argocd-apps/raw/applicationset-monitoring.yaml)): Pfad `apps/monitoring/overlook`, Namespace `overlook`, Wave 3, Project `monitoring`. Plain YAML, kein Helm. `CreateNamespace` legt den Namespace an.

Secret `overlook-sources` muss vor dem Sync mit den fünf Token-Schlüsseln existieren. Sonst bleibt der Pod auf `CreateContainerConfigError`. Werte setzt SecretSpec, danach `ansible-playbook site.yaml --tags secrets`.

## Gateway und TLS

Listener `https-overlook` auf Gateway `gateway-system/nxk3` ([`apps/infra/gateway/gateway.yaml`](../../../../apps/infra/gateway/gateway.yaml)): HTTPS, Hostname `overlook.stadthagen.dev`, TLS Terminate auf Secret `overlook-tls` im Namespace `overlook`.

Im App-Pfad:

- Certificate `overlook-stadthagen-dev`, ClusterIssuer `letsencrypt-prod`, dnsName `overlook.stadthagen.dev`, Secret `overlook-tls`
- ReferenceGrant `gateway-tls-overlook-tls` (Gateway darf das Secret lesen)
- HTTPRoute `overlook` → Service `overlook` Port 8080, `sectionName: https-overlook`

## DNS

Manueller A-Record `overlook` → Gateway-VIP `192.168.0.215`, gleicher Pfad wie Silo. Nicht in Terraform `dns_records` und nicht in `pangolin-publish`.

## Netzwerk

NetworkPolicy `overlook`:

| Richtung | Ziel |
|----------|------|
| Ingress | TCP 8080 (Gateway; zusätzlich Namespace `overlook`) |
| Egress | Namespace `monitoring` TCP 9090 und 9093 |
| Egress | Namespace `status` TCP 80 und 8080 (Gatus) |
| Egress | Namespace `paperless` TCP 8000, `audiobookshelf` TCP 80, `forgejo` TCP 3000 |
| Egress | `192.168.0.0/24` TCP 8006 (Proxmox) und 8123 (Home Assistant) |
| Egress | Namespace `kube-system` TCP/UDP 53 |

Prometheus- und Alertmanager-Ingress im Stack [`networkpolicy.yaml`](../../../../apps/monitoring/kube-prometheus-stack/manifests/networkpolicy.yaml) lässt die Ports 9090 und 9093 heute auch ohne Namespace-`from` zu. Kromgo hat zusätzlich einen expliziten Selector `kromgo`. Overlook hat keinen eigenen Selector und nutzt die portweite Regel. Diese Policy wird hier nicht geändert.

## Homepage

Kachel unter Monitoring in [`apps/dev/web/config/services.yaml`](../../../../apps/dev/web/config/services.yaml): `id: overlook`, `https://overlook.stadthagen.dev`.

## Checks

```bash
kubectl -n overlook get pods,svc,httproute,certificate
dig +short A overlook.stadthagen.dev
curl -kI https://overlook.stadthagen.dev/
```

Erwartung: Pod Ready, Certificate Ready, A-Record `192.168.0.215`, HTTPS-Antwort der UI.

Nach einer ConfigMap-Änderung den Pod neu starten (subPath lädt die Datei nicht neu):

```bash
kubectl -n overlook rollout restart deploy/overlook
```
