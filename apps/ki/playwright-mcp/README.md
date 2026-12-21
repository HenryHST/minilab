# Playwright MCP

Official [microsoft/playwright-mcp](https://github.com/microsoft/playwright-mcp) **0.0.88** as a cluster HTTP server (Argo app `playwright-mcp`, sync wave 3). Bifrost is the only intended client.

This is not the laptop stdio setup from [Getting Started MCP](https://playwright.dev/docs/getting-started-mcp). The Bifrost pod has neither Node nor Chromium.

## Deploy

- Image: `mcr.microsoft.com/playwright/mcp:v0.0.88@sha256:e2b408bd18452f9fcdbdda0d00c8377c430aaa6525cdc647e06557e4ec240fd3`
- Public pull, no Forgejo build, no `registry-pull`
- Image entrypoint already runs headless Chromium with `--no-sandbox`
- Extra args: `--port 8931 --host 0.0.0.0 --isolated --shared-browser-context` and `--allowed-hosts` for the ClusterDNS names plus `localhost:8931` and `127.0.0.1:8931` for smoke port-forward
- One replica, `Recreate`, memory limit 2Gi, `/dev/shm` Memory emptyDir
- No HTTPRoute, no Pangolin, no Homepage tile
- NetworkPolicy: TCP 8931 from `playwright-mcp`, `bifrost`, and `status` (Gatus)

Playwright MCP is not a security boundary. Extra caps (`network`, `storage`, `devtools`, `vision`, `pdf`) stay off. `browser_run_code_unsafe` remains in the default tool set and is RCE-equivalent.

## Client

Callers use Bifrost with a Virtual Key:

- `https://bifrost.stadthagen.dev/mcp`
- `https://bifrost.stadthagen.dev/mcp/playwright`

Bifrost upstream: `http://playwright-mcp.playwright-mcp.svc.cluster.local:8931/mcp` with `needsSessionStickiness: true`. Direct Cursor use stays the local stdio server.

## Verify

```bash
kubectl -n playwright-mcp get pods,svc,networkpolicy
# from a bifrost debug pod, not from LAN:
# POST initialize to http://playwright-mcp.playwright-mcp.svc.cluster.local:8931/mcp
```
