# Excalidraw MCP

Official [excalidraw/excalidraw-mcp](https://github.com/excalidraw/excalidraw-mcp) **0.3.2** on `https://excalidraw-mcp.stadthagen.dev/mcp` (Argo app `excalidraw-mcp`, sync wave 3).

This is the MCP App server (streamable HTTP, drawing UI in the client). It is not ExcaliDash.

## Deploy

- Image: `git.stadthagen.dev/dev/excalidraw-mcp:0.3.2` (mirror `registry.stadthagen.dev/dev/excalidraw-mcp`)
- Forgejo repo: https://git.stadthagen.dev/dev/excalidraw-mcp
- One replica, `Recreate`, PVC `excalidraw-mcp-checkpoints` mounted at `/data` (`TMPDIR`)
- TLS: cert-manager → `excalidraw-mcp-tls`, listener `https-excalidraw-mcp` on Gateway `nxk3`
- No Authentik. MCP clients do not follow a login redirect. LAN DNS only, no Pangolin.
- Pull secret: `registry-pull` in namespace `excalidraw-mcp` (existing `REGISTRY_DOCKERCONFIG`)

Auto-sync of the image tree runs on Forgejo (`sync-from-minilab`). LAN fallback: [`scripts/forgejo-sync-image-repos.sh`](../../../scripts/forgejo-sync-image-repos.sh) `excalidraw-mcp`.

## Client

```json
{
  "mcpServers": {
    "excalidraw": {
      "url": "https://excalidraw-mcp.stadthagen.dev/mcp"
    }
  }
}
```

The drawing surface shows up only in a client that supports MCP Apps.

Bifrost also connects as MCP client `excalidraw` to `http://excalidraw-mcp.excalidraw-mcp.svc.cluster.local:3001/mcp`. Callers then use `https://bifrost.stadthagen.dev/mcp` or `/mcp/excalidraw` with a Bifrost Virtual Key. Direct LAN access above stays unchanged.

## Verify

```bash
kubectl -n excalidraw-mcp get pods,certificate,httproute,pvc
curl -sk --resolve excalidraw-mcp.stadthagen.dev:443:192.168.0.215 \
  -H 'Accept: application/json, text/event-stream' \
  -H 'Content-Type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-03-26","capabilities":{},"clientInfo":{"name":"verify","version":"0"}}}' \
  https://excalidraw-mcp.stadthagen.dev/mcp
```
