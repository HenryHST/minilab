# apps/ki

Bifrost and cluster MCP servers. ApplicationSet `ki` / AppProject `ki`. See [ADR-0044](../../docs/adr/0044-applicationset-ki.md).

All seven apps are Lab-Apps on the same contract as the other buckets. The four new MCP servers have no LAN host; Bifrost is the client.

| App | Sync wave | Namespace | Host / Hinweis |
|-----|-----------|-----------|----------------|
| bifrost | 3 | bifrost | `bifrost.stadthagen.dev` |
| excalidraw-mcp | 3 | excalidraw-mcp | `excalidraw-mcp.stadthagen.dev` |
| playwright-mcp | 3 | playwright-mcp | kein LAN-Host |
| grafana-mcp | 3 | grafana-mcp | kein LAN-Host, read-only |
| searxng-mcp | 3 | searxng-mcp | kein LAN-Host |
| bookstack-mcp | 3 | bookstack-mcp | kein LAN-Host, Read-Allowlist |
| kubernetes-mcp | 3 | kubernetes-mcp | kein LAN-Host, ClusterRole `view` |

`bifrost-skills/` is the Git source for Bifrost skills. It is not an ApplicationSet entry and has no workload. CronJob `bifrost-skills-sync` imports the Forgejo mirror into Bifrost. Marketplace serving is on for `https://bifrost.stadthagen.dev` ([ADR-0045](../../docs/adr/0045-bifrost-skill-marketplace.md)).

Managed by ApplicationSet `ki` / AppProject `ki`.
