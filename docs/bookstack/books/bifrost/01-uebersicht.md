---
title: Übersicht
book_version: "1.2.0"
---

# Übersicht

Bifrost ist der LLM-/MCP-Gateway auf nXk3. Clients sprechen eine OpenAI-kompatible API. In v1 gibt es keine Cloud-Provider-Keys. Nach dem Start einmal ein OpenAI-Provider ohne Keys per API, damit anonyme Inference `401` liefert. Excalidraw MCP und Playwright MCP sind als HTTP-Clients angebunden; `/mcp` verlangt weiter einen Virtual Key.

| | |
|--|--|
| Argo App | `bifrost` (ApplicationSet `dev`, Wave 3) |
| Namespace | `bifrost` |
| LAN | https://bifrost.stadthagen.dev |
| Internet | https://bifrost-ext.stadthagen.dev (Pangolin `sso: false`) |
| Chart / Image | Helm `bifrost` 2.1.53 / `maximhq/bifrost:v2.4.0` |
| Store | SQLite PVC `data-bifrost-0` unter `/app/data` |
| Auth | Dashboard-Passwort (OSS). Kein Authentik. Inference und `/mcp` nur mit Virtual Key |
| MCP | Client `excalidraw` → `http://excalidraw-mcp.excalidraw-mcp.svc.cluster.local:3001/mcp`; Client `playwright` → `http://playwright-mcp.playwright-mcp.svc.cluster.local:8931/mcp` |

Pangolin bleibt `sso: false`, damit SDKs Virtual Keys schicken können. ExternalAuth auf derselben HTTPRoute würde `/v1/*` brechen.

MCP-Gateway LAN: `https://bifrost.stadthagen.dev/mcp`, `/mcp/excalidraw` und `/mcp/playwright`. Jeder Virtual Key darf die Tools nutzen (`allowByDefault`). Direkter LAN-Zugang zu Excalidraw MCP bleibt. Playwright MCP ist nur über Bifrost erreichbar.

Später: Ollama oder vLLM als Provider, dann Budgets pro Virtual Key.
