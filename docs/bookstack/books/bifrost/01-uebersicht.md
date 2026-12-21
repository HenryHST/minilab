---
title: Übersicht
book_version: "1.5.0"
---

# Übersicht

Bifrost ist der LLM-/MCP-Gateway auf nXk3. Clients sprechen eine OpenAI-kompatible API. In v1 gibt es keine Cloud-Provider-Keys. Nach dem Start einmal ein OpenAI-Provider ohne Keys per API, damit anonyme Inference `401` liefert. MCP-Clients: Excalidraw, Playwright, Grafana, SearXNG, BookStack, Kubernetes. `/mcp` verlangt weiter einen Virtual Key.

| | |
|--|--|
| Argo App | `bifrost` (ApplicationSet `ki`, Wave 3) |
| Namespace | `bifrost` |
| LAN | https://bifrost.stadthagen.dev |
| Internet | https://bifrost-ext.stadthagen.dev (Pangolin `sso: false`) |
| Chart / Image | Helm `bifrost` 2.1.53 / `git.stadthagen.dev/dev/bifrost:v2.9.2-git` |
| Skills | Git `apps/ki/bifrost-skills`, Sync Cron Minute 50, LAN-Marketplace |
| Store | SQLite PVC `data-bifrost-0` unter `/app/data` |
| Auth | Dashboard-Passwort (OSS). Kein Authentik. Inference und `/mcp` nur mit Virtual Key |
| MCP | Cluster-Clients unter `apps/ki/`; siehe Tabelle unten |

| Client | Upstream |
|--------|----------|
| excalidraw | `http://excalidraw-mcp.excalidraw-mcp.svc.cluster.local:3001/mcp` |
| playwright | `http://playwright-mcp.playwright-mcp.svc.cluster.local:8931/mcp` |
| grafana | `http://grafana-mcp.grafana-mcp.svc.cluster.local:8000/mcp` |
| searxng | `http://searxng-mcp.searxng-mcp.svc.cluster.local:8811/mcp` |
| bookstack | `http://bookstack-mcp.bookstack-mcp.svc.cluster.local:3000/message` |
| kubernetes | `http://kubernetes-mcp.kubernetes-mcp.svc.cluster.local:8080/mcp` |

Pangolin bleibt `sso: false`, damit SDKs Virtual Keys schicken können. ExternalAuth auf derselben HTTPRoute würde `/v1/*` brechen.

MCP-Gateway LAN: `https://bifrost.stadthagen.dev/mcp` plus `/mcp/<client>`. Jeder Virtual Key darf die Tools nutzen (`allowByDefault`). Direkter LAN-Zugang zu Excalidraw MCP bleibt. Die übrigen MCP-Server sind nur über Bifrost erreichbar. Grafana, Kubernetes und BookStack sind read-only bzw. allowlisted.

Skills: private Forgejo-Quelle `dev/bifrost-skills`. CronJob `bifrost-skills-sync` importiert per Admin-API. Marketplace nur LAN: Claude Code `https://bifrost.stadthagen.dev/api/skills/serve/claude-code/.claude-plugin/marketplace.json`. Nach dem Rollout im Dashboard **Register as Marketplace**. `bifrost-ext` hat keine eigene Marketplace-URL.

Später: Ollama oder vLLM als Provider, dann Budgets pro Virtual Key.
