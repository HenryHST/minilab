# ADR-0044: ApplicationSet `ki` für Bifrost und MCP-Server

- **Status:** Accepted
- **Datum:** 2026-12-21
- **Kontext:** `apps/ki/`, AppProject `ki`, Bifrost und Cluster-MCP

## Kontext

Bifrost und die MCP-Server lagen im Bucket `dev` neben User-Apps. Mit Grafana-, SearXNG-, BookStack- und Kubernetes-MCP wächst der Satz. Ein eigener Bucket hält Gateway und MCP-Clients zusammen, analog zu [ADR-0022](0022-apps-bucket-applicationsets.md).

Die drei bestehenden Applications `bifrost`, `excalidraw-mcp` und `playwright-mcp` tragen live `resources-finalizer.argocd.argoproj.io`. Nimmt ApplicationSet `dev` sie aus dem Generator, löscht Argo die Application-CRs und damit Pods, Services und die Bifrost-PVC.

## Entscheidung

- Neuer Bucket `apps/ki/` mit AppProject `ki` (Wave `-2`) und ApplicationSet `ki`.
- Sieben Apps, Wave 3, Application-Namen unverändert: `bifrost`, `excalidraw-mcp`, `playwright-mcp`, `grafana-mcp`, `searxng-mcp`, `bookstack-mcp`, `kubernetes-mcp`.
- `searxng` und `bookstack` bleiben in `dev`. Die MCP-Server sprechen deren Cluster-Services.
- Die vier neuen MCP-Apps sind Cluster-HTTP wie Playwright: kein LAN-HTTPRoute, kein Pangolin, kein Homepage-Tile. Bifrost ist der Client.
- Grafana MCP läuft mit Viewer-Token und `--disable-write`. Kubernetes MCP mit `read_only = true` und ClusterRole `view` (keine Secrets). BookStack MCP nur mit Lese-/Such-/Export-Allowlist in Bifrost.
- Skill-Repo `apps/ki/bifrost-skills` ist Git-Quelle, kein ApplicationSet-Eintrag. Marketplace-Serving bleibt aus (`git` fehlt in `maximhq/bifrost:v2.9.2`).
- Lab-Labels Phase 1 dual-write auf den MCP-Apps. Bifrost behält die Chart-Labels.

## Migration ohne Finalizer-Kaskade

Vor dem Sync, der die drei Apps aus `dev` nimmt:

1. Finalizer der drei Applications entfernen.
2. Git-Stand mit Set `ki` und verschobenen Pfaden syncen.
3. ApplicationSet `ki` legt Applications gleichen Namens neu an und adoptiert die bestehenden Ressourcen.
4. Prüfen: Pods, PVCs, HTTPRoutes unverändert; Owner wird `ki`; Project wird `ki`.

Die vier neuen Apps entstehen erst nach diesem Schritt. Kein `kubectl apply` der Workloads.

## Konsequenzen

- Neue MCP-App = Ordner unter `apps/ki/` plus Listeneintrag in `applicationset-ki.yaml`.
- Secrets `GRAFANA_MCP_TOKEN`, `BOOKSTACK_MCP_*` und `registry-pull` in den neuen Namespaces vor dem ersten Sync der neuen Apps.
- Docs, Homepage-Versionsquelle und Forgejo-Sync nutzen `apps/ki/…`.
- Live-Sync erst nach Commit auf `main`. Bis dahin bleiben die drei Apps in Project `dev`.
