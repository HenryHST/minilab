---
title: RustFS Backup Store
book_version: "1.3.0"
---


# RustFS Backup Store (pi7cl)

> **Buch** v1.3.0 · Stand: 2026-12-10

Longhorn speichert Volume-Backups in einem **S3-kompatiblen** Store auf dem Raspberry Pi **pi7cl** (Debian 13, feste IP `192.168.0.107`).

| | |
|--|--|
| Host | `pi7cl` / `192.168.0.107` |
| Inventory | Gruppen `agent`, `raspberrypi`, `storage` |
| Ansible | Role `henryhst.k3s.rustfs` (`--tags rustfs`) |
| Image | `rustfs/rustfs:1.0.1` (Docker auf Host-Disk) |
| Daten | `/var/lib/rustfs/data` — **kein** Longhorn-PVC |
| S3 API | `http://192.168.0.107:9000` |
| Console | `http://192.168.0.107:9001` |
| Bucket | `longhorn-backups` |
| Gatus | `rustfs` (`/health`), `rustfs-console-oidc`, `rustfs-audit` |
| Audit | Webhook → `https://rustfs-audit.stadthagen.dev/rustfs` → Loki |

Diagramm: Infra_LAB [`longhorn-rustfs-backup`](https://github.com/HenryHST/Infra_LAB/blob/main/docs/diagrams/archify/longhorn-rustfs-backup.html).

## Ownership

- **Replicas** bleiben auf Proxmox-Workern (`worker=true`, Longhorn Disk-Label).
- **pi7cl** hat `node-role.kubernetes.io/worker` + `storage`, **kein** `worker=true`, **kein** `create-default-disk`. CronJob `longhorn-pi-nosched` setzt `allowScheduling=false`.
- Credentials: SecretSpec `RUSTFS_ACCESS_KEY` / `RUSTFS_SECRET_KEY` → Host `/etc/rustfs/rustfs.env` und K8s Secret `longhorn-system/longhorn-backup-s3`.

## BackupTarget

```yaml
defaultBackupStore:
  backupTarget: s3://longhorn-backups@us-east-1/
  backupTargetCredentialSecret: longhorn-backup-s3
```

Secret-Keys: `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_ENDPOINTS=http://192.168.0.107:9000`, `AWS_REGION=us-east-1`, `AWS_FORCE_PATH_STYLE=true`.

## Verify

```bash
curl -sf http://192.168.0.107:9000/health
kubectl get node pi7cl -o wide
kubectl -n longhorn-system get secret longhorn-backup-s3
kubectl -n longhorn-system get settings.longhorn.io backup-target -o jsonpath='{.value}{"\n"}'
# Longhorn UI / BackupTarget CR: Available
```

## Rollback (NFS)

```yaml
backupTarget: nfs://192.168.0.25:/infra01/longhorn-backups?nfsOptions=vers=4.1
# backupTargetCredentialSecret entfernen
```

### NFS → RustFS Migration (2026-10-16)

Einmaliger Check: NFS `192.168.0.25:/infra01/longhorn-backups` war **leer** (0 Byte) — kein `rclone sync` nötig. Neue Backups liegen nur noch auf RustFS (`s3://longhorn-backups@us-east-1/`). NFS bleibt Rollback-Pfad in `values.yaml`.


## Monitoring

- **Gatus:** HTTP `/health` → 200, dazu Console-OIDC und der Audit-Empfänger.
- **Prometheus:** RustFS hat kein natives `/metrics`. OTLP HTTP → otel-collector LoadBalancer `http://192.168.0.219:4318` (`RUSTFS_OBS_ENDPOINT`); Collector exportiert Prometheus auf `:8889` (ServiceMonitor).
- **Audit-Log:** jede API-Anfrage, siehe unten. Das ist kein Bucket-Event.

## Audit → Loki

RustFS auf pi7cl schickt jeden API-Aufruf an den Empfänger im Talos-Cluster. Der Empfänger schreibt nach Loki. Es gibt keinen Filter in RustFS: List und Get landen mit im Strom.

| | |
|--|--|
| Zielname | `primary` (Env-Suffix `_PRIMARY`) |
| Endpoint | `https://rustfs-audit.stadthagen.dev/rustfs` |
| Health-Check | `HEAD /` auf dem Empfänger, **ohne** Bearer |
| Auth | `Authorization: Bearer`, Secret `rustfs/rustfs-audit`, Key `token` |
| SecretSpec | `RUSTFS_AUDIT_WEBHOOK_TOKEN` — derselbe Wert in `ansible/playbooks/talos/secrets` und `ansible/playbooks/k3s_cluster/secrets` (getrennte Age-Dateien) |
| Queue | `/var/lib/rustfs/audit` auf der Host-Disk (uid 10001), nicht auf einem Longhorn-PVC |
| Allowlist | `RUSTFS_OUTBOUND_ALLOW_ORIGINS=https://idp.stadthagen.dev,https://rustfs-audit.stadthagen.dev` |
| Loki | `{job="rustfs-audit"}` — Labels `api`, `status`, `bucket`, `class`. Pfad und Access Key nur in der Zeile |
| Alerts | `RustFSAuditAuthFailures` (viele 401/403), `RustFSAuditBucketDelete` |

Leeres Token: Ansible schreibt kein Audit-Env und bricht das Play nicht ab. Zustellung ist at-least-once; der Empfänger erkennt eine wiederholte `requestID` in diesem Prozess.

Reihenfolge, sonst restartet RustFS gegen einen Namen, den es nicht erreicht:

1. minilab pushen (Argo: Deployment `rustfs-audit`, Gateway-Listener `https-rustfs-audit`, Zertifikat, Gatus, Loki-Regel).
2. UniFi-DNS: `rustfs-audit.stadthagen.dev` → Traefik-VIP `192.168.0.215` (`terraform/unifi`).
3. Talos-Playbook: `ansible-playbook site.yaml --tags secrets` (Secret `rustfs/rustfs-audit`).
4. k3s-Playbook: `ansible-playbook site.yaml --tags rustfs --limit pi7cl` (Host-Env und Neustart).

```bash
curl -fsSI https://rustfs-audit.stadthagen.dev/
# Grafana / Loki:
# {job="rustfs-audit"}
# {job="rustfs-audit", class="auth"}
# {job="rustfs-audit", api="DeleteBucket"}
```

Manifeste: minilab `apps/infra/rustfs/audit-receiver.yaml`. Rolle: Infra_LAB `roles/rustfs`.

## ADR

Siehe minilab [ADR-0036](../../../adr/0036-longhorn-rustfs-backup-pi7cl.md).
