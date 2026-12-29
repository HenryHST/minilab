---
title: Deploy und Verify
book_version: "1.4.0"
---

# Deploy und Verify

## Voraussetzungen

1. ApplicationSet `infra` enthält `longhorn` (Wave 1, `extras: true`, Chart `v1.13.1`).
2. AppProject `infra` erlaubt Destination `longhorn-system`.
3. Proxmox-Worker tragen `node.longhorn.io/create-default-disk=true`. Datenpfad `/var/mnt/longhorn`.
4. Backup-Target ist `s3://longhorn-backups@us-east-1/` auf RustFS `pi7cl` (`192.168.0.107:9000`). NFS bleibt nur Rollback.

## Sync

```bash
kubectl -n argocd get application longhorn
kubectl -n longhorn-system get pods,deploy
kubectl get sc longhorn
kubectl get volumesnapshotclass longhorn
```

## Checks

1. Manager- und UI-Pods in `longhorn-system` sind Ready.
2. `kubectl get sc longhorn` zeigt Provisioner `driver.longhorn.io` und das Annotation-Flag der Default-Klasse.
3. `https://longhorn.stadthagen.dev` lädt die Oberfläche.
4. `kubectl -n longhorn-system get deploy snapshot-controller` ist Ready.
5. `kubectl get volumesnapshotclass longhorn` zeigt Driver `driver.longhorn.io` und `type: snap`.
6. Ein gebundenes PVC, zum Beispiel `termix-1` im Namespace `termix`, nutzt die Klasse `longhorn`.

Ein PVC, das auf `Pending` stehen bleibt, ist kein Sync-Fehler der App. Dann fehlt planbarer Platz. Kapitel **Onboarding**.

## Trivy RBAC (`longhorn-role`)

ClusterRole `longhorn-role` (Chart) bleibt bewusst breit — Abspecken bricht CSI, Volume-Lifecycle und Admission-Webhooks. Findings in Headlamp sind **akzeptiert**:

| Check | Severity | Warum behalten |
|-------|----------|----------------|
| AVD-KSV-0041 | CRITICAL | `secrets` get/list/watch (Backing Images, Backup-Credentials, …) |
| AVD-KSV-0114 | CRITICAL | Mutating/Validating Webhook Configs create/patch/delete |
| AVD-KSV-0045 | CRITICAL | Wildcard-Verbs auf PVs/PVCs/nodes, storage/snapshot, `longhorn.io/*`, CRDs |
| AVD-KSV-0048 | MEDIUM | Pods delete (+ read auf Workloads) für Engine/Replica-Lifecycle |

Kein Bootstrapping-Label → Trivy scannt weiter. Siehe auch [ADR-0009](../../../adr/0009-longhorn-nfs-backups.md).
