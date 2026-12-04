---
title: Storage & Libraries
book_version: "1.0.0"
---

# Storage & Libraries

> **Buch** v1.0.0 · Stand: 2026-12-05

| Mount | Backend | Pfad / Claim |
|-------|---------|--------------|
| `/config` | Longhorn RWO 20Gi | `silo-config` |
| `/mnt/media` | NFS RO | `192.168.0.25:/Medien` → `silo-media` |
| `/mnt/audiobooks` | NFS RO | `…:/infra01/audiobookshelf/audiobooks` → `silo-audiobooks` |
| `/mnt/podcast` | NFS RO | `…:/infra01/audiobookshelf/podcasts` → `silo-podcasts` |
| `/tmp/silo-transcode` | emptyDir 20Gi | Scratch |
| `/tmp/silo-download-artifacts` | emptyDir 5Gi | Ephemeral |

## Libraries in der UI

1. **Audiobooks** → `/mnt/audiobooks` (gleiche NFS-Tree wie Abs; Silo RO).
2. **Podcasts** → `/mnt/podcast` (Pfad Plural `podcasts` auf dem NAS).
3. **Filme** → `/mnt/media/Movie` (Unterordner des Medien-Mounts).

Kein zweiter NFS-PV für `/Medien/Movie`: nested Export-Pfad ist unzuverlässig; RO-`subPath` bricht mit CreateContainerConfigError.

## Medien NFS ACL

UniFi-Export `/Medien` erlaubt derzeit u. a. `.41–.43`, `.45–.46`, `.48–.49`, **nicht** `.44` (`talos-w01`) und `.47` (`talos-w04`). Auf diesen Nodes mountet `/Medien` leer. Lab-`affinity` hält Silo von diesen Hostnames fern, bis die NAS-Client-Liste alle Worker enthält.
