# ADR-0009: Longhorn als Default-Storage und NFS-Backups

- **Status:** Accepted
- **Datum:** 2026-09-11
- **Kontext:** `apps/infra/longhorn/`

## Kontext

Der Cluster braucht eine Default-StorageClass für stateful Workloads. Lokale Disks der Worker sollen genutzt werden; Offsite-/NAS-Backups sollen möglich sein.

## Entscheidung

- **Longhorn** als Default-StorageClass (Replicas 3, Data Path `/var/lib/longhorn`).
- Disks nur auf Nodes mit Label `node.longhorn.io/create-default-disk=true` (nxk3-w01–w03).
- App-/Datei-NFS auf UniFi NAS `192.168.0.25` mit **NFSv4.1** (`vers=4.1`, Client-Pfad relativ zum Export-Root: `/infra01/...` statt `/var/nfs/shared/infra01/...`). Longhorn-Volume-Backups: **RustFS S3** ([ADR-0036](0036-longhorn-rustfs-backup-pi7cl.md)); NFS nur noch Rollback.
- Ausnahmen bleiben möglich. Uptime Kuma auf Local PV ([ADR-0012](0012-uptime-kuma-sqlite-local-pv.md)) ist abgelöst; Gatus liegt auf Longhorn über CloudNativePG ([ADR-0034](0034-gatus-cnpg.md)).

## Konsequenzen

- Stateful Apps defaulten auf Longhorn-PVCs.
- NAS-Export und NFSv4.1-Mount-Optionen (`vers=4.1`, Pfad `/infra01/...`) sind Teil der Betriebsvoraussetzung; `nfs.path` am PV ist immutable → bei Versionswechsel PV/PVC neu anlegen.
- App-spezifische Datei-Backups zusätzlich über CronJobs ([ADR-0015](0015-backup-restore-cronjobs.md)).
- **Trivy RBAC:** ClusterRole `longhorn-role` Findings (AVD-KSV-0041/0114/0045/0048) sind accepted operator rights — do not strip secrets/webhooks/wildcard verbs. Details: [Longhorn Deploy/Verify](../bookstack/books/longhorn/03-deploy-verify.md).


## Update 2026-11-28

NFSv4.1 ist auf UniFi freigeschaltet (UI-Mount-Äquivalent: `sudo mount -t nfs -o vers=4.1 192.168.0.25:/…`). Cluster-PVs nutzen `mountOptions: [vers=4.1]` und Client-`path: /infra01/<share>` relativ zum Export-Root. Absolute `/var/nfs/shared/...`-Pfade schlagen unter v4 mit *No such file or directory* fehl. NAS-Host (`mkdir`) bleibt `/var/nfs/shared/infra01/...`.
