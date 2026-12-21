# SearXNG MCP

[88plug/searxng-mcp](https://github.com/88plug/searxng-mcp) **0.2.0** as a cluster HTTP server (Argo app `searxng-mcp`, ApplicationSet `ki`, sync wave 3). The existing app `searxng` stays the search engine. Bifrost is the only intended client.

## Deploy

- Image: `git.stadthagen.dev/dev/searxng-mcp:0.2.1` (mirror `registry.stadthagen.dev/dev/searxng-mcp`); upstream `88plug/searxng-mcp` v0.2.0, `mcp` pinned `<2`
- Forgejo repo: https://git.stadthagen.dev/dev/searxng-mcp
- Transport streamable-http on port 8811, path `/mcp`
- `SEARXNG_MCP_BASE_URL=http://searxng.searxng.svc.cluster.local:8080`
- `SEARXNG_MCP_PORT=8811` and `enableServiceLinks: false`, otherwise the Service injects `SEARXNG_MCP_PORT=tcp://…`
- Existing SearXNG must allow `search.formats` `json` as well as `html`
- `fetch_*` stays enabled. Egress is open for SearXNG and the Internet. No LAN HTTPRoute.
- One replica, `Recreate`
- Pull secret: `registry-pull` in namespace `searxng-mcp`
- NetworkPolicy: TCP 8811 from `searxng-mcp`, `bifrost`, and `status` (Gatus)

Auto-sync of the image tree runs on Forgejo (`sync-from-minilab`). LAN fallback: [`scripts/forgejo-sync-image-repos.sh`](../../../scripts/forgejo-sync-image-repos.sh) `searxng-mcp`.

## Client

Callers use Bifrost with a Virtual Key:

- `https://bifrost.stadthagen.dev/mcp`
- `https://bifrost.stadthagen.dev/mcp/searxng`

Bifrost upstream: `http://searxng-mcp.searxng-mcp.svc.cluster.local:8811/mcp` with `authType: none`.

## Verify

Same smoke as [`scripts/ki-mcp-smoke.sh`](../../../scripts/ki-mcp-smoke.sh). No secret in the output.

```bash
kubectl -n searxng-mcp get pods,svc,networkpolicy
# from a debug pod, not from LAN:
# POST initialize and tools/list to http://searxng-mcp.searxng-mcp.svc.cluster.local:8811/mcp
# search against the existing SearXNG instance returns hits
```
