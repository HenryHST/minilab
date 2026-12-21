---
title: Backup und Restore
book_version: "1.5.0"
---

# Backup und Restore

CronJob `bifrost-backup-cron` um 08:00 UTC tar’t `/app/data` nach NFS `192.168.0.25:/infra01/bifrost-backups`. Retention 7.

```bash
kubectl -n bifrost create job --from=cronjob/bifrost-backup-cron bifrost-backup-manual
```

Restore: ConfigMap `bifrost-restore` `enabled=true` (bei vorhandenen Daten `force=true`), Argo Sync, danach `enabled=false`. `BIFROST_ENCRYPTION_KEY` muss zum Archiv passen.

NAS vorher: `mkdir -p /var/nfs/shared/infra01/bifrost-backups`.
