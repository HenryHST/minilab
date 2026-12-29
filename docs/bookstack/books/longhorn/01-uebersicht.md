---
title: Übersicht
book_version: "1.4.0"
---

# Übersicht

Longhorn ist die Default-StorageClass auf nXk3. Stateful Apps bekommen damit ein Volume mit drei Replikaten. Die Oberfläche ist `https://longhorn.stadthagen.dev`.

![Longhorn Architektur](https://raw.githubusercontent.com/HenryHST/minilab/main/docs/diagrams/archify/exports/longhorn-architektur.png)

Explorer: [longhorn-architektur.html](https://github.com/HenryHST/minilab/blob/main/docs/diagrams/archify/longhorn-architektur.html)

Die feste Viewer-Oberfläche bleibt Englisch. Der Diagramminhalt ist Deutsch.

```mermaid
flowchart LR
  App --> PVC
  PVC --> Longhorn
  Longhorn --> Disks[Worker-Disks]
  Longhorn --> RustFS[RustFS S3]
  CNPG[Termix] -->|Snapshot| Longhorn
```

| | |
|--|--|
| Argo App | `longhorn` (ApplicationSet `infra`, Wave 1) |
| Namespace | `longhorn-system` |
| Chart | longhorn `v1.13.1` |
| StorageClass | `longhorn`, Default, 3 Replikate |
| Datenpfad | `/var/mnt/longhorn` |
| UI | `longhorn.stadthagen.dev` |

ADR: [0009-longhorn-nfs-backups](../../../adr/0009-longhorn-nfs-backups.md) bleibt der Rollback-Pfad. Aktuelles Backup: [0036-longhorn-rustfs-backup-pi7cl](../../../adr/0036-longhorn-rustfs-backup-pi7cl.md). Nächstes Volume: Kapitel **Onboarding**. Snapshot und Backup: Kapitel **Snapshots und Backup**.

Backup-Store: **RustFS** auf `pi7cl` (S3). Details: Kapitel **RustFS Backup Store**.
