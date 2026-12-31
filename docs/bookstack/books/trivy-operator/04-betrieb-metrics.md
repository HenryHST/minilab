---
title: Betrieb und Metrics
book_version: "1.5.0"
updated: "2026-12-27"
---

# Betrieb und Metrics

## Policy

- `ignoreUnfixed: true` — Noise ohne Fix reduzieren.
- Exclude nur System-Namespaces; App-Namespaces bleiben im Scope.
- Built-in Trivy-Server in `trivy-system` (Client/Server-Mode).

### RBAC: Kubernetes Bootstrapping überspringen

`trivyOperator.skipResourceByLabels: kubernetes.io/bootstrapping` — ClusterRoles/Roles mit Label `kubernetes.io/bootstrapping` (API-Server-Defaults: `system:controller:*`, `system:aggregate-to-*`, `cluster-admin` / `edit` / `admin`, …) werden nicht gescannt.

Beispiele, die vorher Headlamp-Noise waren: `system:controller:horizontal-pod-autoscaler` (AVD-KSV-0046), `system:aggregate-to-edit` (0041/0048/…). Nicht patchen — `rbac.authorization.kubernetes.io/autoupdate: true`. Chart-/Operator-Rollen ohne dieses Label bleiben im Scope (z. B. Argo CD, Longhorn).

`.trivyignore` greift bei `ClusterRbacAssessmentReport` historisch nicht. Source of Truth sind die Live-Reports `clusterrbacassessmentreports` / `rbacassessmentreports`. Headlamp-CSV-Exports können Namespaces auslassen (Argo CD, Cilium).

### RBAC gehärtet (Lab)

Ungenutzte Secret-Rechte, Chart-Werte im GitOps-Repo `minilab`:

| Komponente | Änderung | Warum |
|------------|----------|--------|
| Grafana Sidecar | `sidecar.dashboards.resource` / `datasources.resource`: `configmap` | 49 Dashboard-ConfigMaps, 1 Datasource-ConfigMap, 0 passende Secrets. ClusterRole `kube-prometheus-stack-grafana-clusterrole` liest nur noch ConfigMaps. |
| Loki Sidecar | `sidecar.rules.resource: configmap`; ClusterRole `loki-clusterrole` über `rbac.useExistingRole` | Ein ConfigMap `loki_rule`, 0 Secrets. Chart 18.17.1 würde Secrets weiter in der ClusterRole führen. |
| kube-state-metrics | `kube-state-metrics.collectorsExclude: [secrets]` | Keine Nutzung von `kube_secret*` in Dashboards/Alerts. |

### RBAC akzeptiert (Operator / Chart)

CRITICAL `AVD-KSV-0041` / `0114` und HIGH Networking/Exec bei diesen Controllern gehören zum Produkt. Upstream-Rollen bleiben unverändert.

| Owner | Recht | Check |
|-------|--------|--------|
| cert-manager inkl. cainjector und `cert-manager-webhook-hetzner` | TLS-Secrets, DNS01-Token | AVD-KSV-0041 |
| CloudNativePG | Secrets, `pods/exec`, Webhooks | 0041 / 0053 / 0114 |
| Longhorn `longhorn-role` / Role `longhorn` | Wildcard-Verben, `roles`/`rolebindings` `*` | 0045 / 0050 |
| Prometheus Operator | Secrets, Ingresses | 0041 |
| Barman Cloud, Longhorn-CSI | `get secrets` | 0041 / 0113 |
| Trivy Operator | Secrets für Scan-Jobs, `nodes/proxy` für Infra-Checks | 0041 / 0047 |
| Cilium Operator | Secrets, NetworkPolicies | 0041 / 0056 |
| Argo CD `application-controller` | `*/*` | 0044 / 0046 |
| Authentik | Outposts legen Ingress/HTTPRoute/Middleware an | 0056 |

MEDIUM `AVD-KSV-0113` bei Gatus/Termix/Paperless-CNPG ist `get/watch` auf benannte Secrets (`resourceNames`) und bleibt.

### Lab-Jobs mit `pods/exec` (HIGH, AVD-KSV-0053)

[ADR-0015](../../../adr/0015-backup-restore-cronjobs.md) sichert per `kubectl exec` (`pg_dump`, tar, Paperless `document_exporter`). RWO-Volumes lassen sich oft nicht parallel mounten. Exec bleibt. Die Roles sind namespace-weit auf `pods` + `pods/exec`.

- ServiceAccount nur am Job, nicht am App-Pod
- `automountServiceAccountToken: false` am App-Pod, wo der Pod die API nicht braucht (Bifrost behält den Token für den License-Check auf Namespace `kube-system`; Authentik behält ihn für Outposts)
- Restore-Jobs `activeDeadlineSeconds: 7200`, Smoke `paperless-gt-smoke` 600s
- BookStack `copy-shelf-permissions`, `theme-modules-sync`, `oidc-relink`, `docs-import` in derselben Prüfung

Umbau weg von Exec (Sidecar, Volume-Snapshot, CNPG-Backup) ist ein eigenes Backup-Projekt.

### App-Findings (akzeptiert / gehärtet)

| App | Kurz | Details |
|-----|------|---------|
| **newt** | ConfigAudit: HIGH/LOW gehärtet; **AVD-KSV-0125** (docker.io) akzeptiert | Buch [Newt → Trivy ConfigAudit](../newt/03-trivy-config-audit.md) · Values `apps/ops/newt/values.yaml` |
| **Grafana / Loki / KSM** | Secret-Watch entfernt | siehe RBAC gehärtet |
| **Backup-Jobs** | `pods/exec` akzeptiert | ADR-0015 |

## Metrics

Operator-Metriken über ServiceMonitor (`service.headless: false`, Port 80). Targets in Prometheus prüfen (`release: kube-prometheus-stack`). Kein zusätzlicher static scrape job.

Beispiel-PromQL:

```promql
sum(trivy_image_vulnerabilities)
sum(trivy_resource_configaudits)
sum(trivy_image_exposedsecrets)
```

## Grafana

Folder **Trivy**, Dashboard gnetId **17813** (Revision 2), provisioniert über kube-prometheus-stack. Siehe [Aqua Grafana Tutorial](https://aquasecurity.github.io/trivy-operator/latest/tutorials/grafana-dashboard/).

## Private Registry

Primär: Workload-`imagePullSecrets` — der Operator erbt sie für Scan-Jobs ([Aqua private registries](https://aquasecurity.github.io/trivy-operator/latest/tutorials/private-registries/), Option 2). Credentials nie in Git.

Fallback ohne Pull-Secret am Workload: Secret out-of-band anlegen (Vorlage `apps/ops/trivy-operator/secret.example.yaml`) und `operator.privateRegistryScanSecretsNames` setzen.

## Pflege

- Versionen bumpen und verifizieren: [Upgrade](06-upgrade.md) (Chart-Pin + ggf. `trivy.image.tag`).
- CRDs bei Deinstall **nicht** blind löschen — löscht alle Reports (siehe Upstream Helm-Docs).
- Alerts sind nicht vordefiniert — bei Bedarf Rules analog `homelab-alerts` ergänzen.
- Nach RBAC-Härtung: Grafana-Dashboards, Loki-Rule, KSM Ready; Reports ohne Grafana-/Loki-/KSM-Secret-Findings.
