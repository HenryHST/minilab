---
name: minilab-bifrost
description: Use the MiniLab Bifrost MCP gateway with a Virtual Key, including the cluster MCP clients and their read-only limits.
license: MIT
---

# MiniLab Bifrost

Bifrost is the LLM and MCP gateway on nXk3.

## Endpoint

- LAN MCP: `https://bifrost.stadthagen.dev/mcp`
- Per-client paths: `/mcp/excalidraw`, `/mcp/playwright`, `/mcp/grafana`, `/mcp/searxng`, `/mcp/bookstack`, `/mcp/kubernetes`
- Auth: Bifrost Virtual Key in `Authorization: Bearer` or `x-bf-vk`
- Do not put the dashboard admin password in a client

## Clients

| Client | Role |
|--------|------|
| excalidraw | Draw diagrams. Direct LAN MCP also exists. |
| playwright | Browser tools. Cluster-only. Not a security boundary. |
| grafana | Read Grafana. Write tools are disabled. |
| searxng | Search through the existing SearXNG instance. |
| bookstack | Read, search, and export BookStack content. Create/update/delete tools are not offered through Bifrost. |
| kubernetes | Read cluster objects with ClusterRole `view`. Secrets are not readable. Write tools are disabled. |

## Limits

- Inference `/v1` and MCP `/mcp` both require a Virtual Key.
- Grafana, Kubernetes, and BookStack through Bifrost are read-oriented.
- Playwright can open Internet and LAN pages from the cluster. Treat it as untrusted browsing.
- Skills from this Git source are imported into Bifrost by CronJob `bifrost-skills-sync`. LAN marketplace: `https://bifrost.stadthagen.dev`.
