# Kubernetes MCP

Official [containers/kubernetes-mcp-server](https://github.com/containers/kubernetes-mcp-server) **v0.2.0** as a cluster HTTP server (Argo app `kubernetes-mcp`, ApplicationSet `ki`, sync wave 3). Bifrost is the only intended client.

## Deploy

- Image: `ghcr.io/containers/kubernetes-mcp-server:v0.2.0@sha256:2435ffc744a763df4df29369b222ff4dac98a23ac10493ecf464b7ececd483e0`
- ConfigMap TOML: `port = "8080"`, `read_only = true`, `toolsets = ["core"]`, `stateless = true`
- ServiceAccount `kubernetes-mcp` bound to ClusterRole `view` (no Secrets)
- One replica, `Recreate`
- No HTTPRoute, no Pangolin, no Homepage tile
- NetworkPolicy: TCP 8080 from `kubernetes-mcp`, `bifrost`, and `status` (Gatus)

`read_only` hides write tools. ClusterRole `view` is the access control. Secret reads fail at RBAC.

## Client

Callers use Bifrost with a Virtual Key:

- `https://bifrost.stadthagen.dev/mcp`
- `https://bifrost.stadthagen.dev/mcp/kubernetes`

Bifrost upstream: `http://kubernetes-mcp.kubernetes-mcp.svc.cluster.local:8080/mcp` with `authType: none`.

## Verify

Same smoke as [`scripts/ki-mcp-smoke.sh`](../../../scripts/ki-mcp-smoke.sh). No secret in the output.

```bash
kubectl -n kubernetes-mcp get pods,svc,networkpolicy,sa
kubectl get clusterrolebinding kubernetes-mcp-view
kubectl get pods -l app.kubernetes.io/name=kubernetes-mcp -n kubernetes-mcp
# from a debug pod, not from LAN:
# POST initialize and tools/list to http://kubernetes-mcp.kubernetes-mcp.svc.cluster.local:8080/mcp
# pods_list_in_namespace namespace=bifrost succeeds; write tools absent; Secret get fails
```
