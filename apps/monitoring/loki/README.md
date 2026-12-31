# Grafana Loki (minilab)

Monolithic Loki with filesystem storage (PVC `loki-data`, `nodeSelector: worker=true` — no hostname pin).

## Alerting (Ruler)

`values.yaml` enables the ruler and rules sidecar (`resource: configmap`).
ConfigMaps labeled `loki_rule: "true"` with annotation `loki_ruler_tenant: fake`
are mounted under `/rules/fake` and evaluated against Alertmanager:

`http://kube-prometheus-stack-alertmanager.monitoring.svc.cluster.local:9093`

ClusterRole `loki-clusterrole` is GitOps-owned (`rbac.useExistingRole`) and
grants ConfigMaps only. Chart 18.17.1 would otherwise also grant Secrets.

Baseline syslog rules: [`manifests/loki-alerting-rules.yaml`](manifests/loki-alerting-rules.yaml).

Full design: [`../kube-prometheus-stack/ALERTING.md`](../kube-prometheus-stack/ALERTING.md).
