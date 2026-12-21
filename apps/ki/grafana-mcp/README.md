# Grafana MCP

Official [grafana/mcp-grafana](https://github.com/grafana/mcp-grafana) **2.10.0** as a cluster HTTP server (Argo app `grafana-mcp`, ApplicationSet `ki`, sync wave 3). Bifrost is the only intended client.

## Deploy

- Image: `grafana/mcp-grafana:2.10.0@sha256:9386f8f1779b6bdbe25e50b54754348bbea39f1e37894f4e1601c18e2cef983d`
- Args: `-t streamable-http --address 0.0.0.0:8000 --disable-write` plus `--allowed-hosts` for ClusterDNS names
- Grafana URL: `http://kube-prometheus-stack-grafana.monitoring.svc.cluster.local` (Service port 80)
- Token: Secret `grafana-mcp/grafana-mcp-auth` key `token` from SecretSpec `GRAFANA_MCP_TOKEN`
- Grafana Service Account role **Viewer**. Create the token once, store it in SecretSpec, never log it.
- One replica, `Recreate`
- No HTTPRoute, no Pangolin, no Homepage tile
- NetworkPolicy: TCP 8000 from `grafana-mcp`, `bifrost`, and `status` (Gatus)

## Secrets (Infra_LAB)

Apply **before** Argo syncs this app.

```bash
# Grafana UI: Service Account grafana-mcp, role Viewer, create token
cd ansible/playbooks/talos/secrets
secretspec set GRAFANA_MCP_TOKEN --profile cluster --provider cluster_age
cd ..
ansible-playbook site.yaml --tags secrets
```

Same key on k3s standby; do not apply k3s while that cluster is inactive.

## Client

Callers use Bifrost with a Virtual Key:

- `https://bifrost.stadthagen.dev/mcp`
- `https://bifrost.stadthagen.dev/mcp/grafana`

Bifrost upstream: `http://grafana-mcp.grafana-mcp.svc.cluster.local:8000/mcp` with `authType: none`. Write tools stay off (`--disable-write`).

## Verify

Same smoke as [`scripts/ki-mcp-smoke.sh`](../../../scripts/ki-mcp-smoke.sh). No secret in the output.

```bash
kubectl -n grafana-mcp get pods,svc,networkpolicy
# from a debug pod, not from LAN:
# POST initialize and tools/list to http://grafana-mcp.grafana-mcp.svc.cluster.local:8000/mcp
# list_datasources includes Prometheus; write tools such as update_dashboard are absent
```
