# Bifrost

LLM/MCP gateway on `https://bifrost.stadthagen.dev` (LAN) and later `https://bifrost-ext.stadthagen.dev` (Pangolin). Argo app `bifrost`, ApplicationSet `ki`, sync wave 3, namespace `bifrost`.

Upstream: [maximhq/bifrost](https://github.com/maximhq/bifrost) · Chart **2.1.53** · Image `git.stadthagen.dev/dev/bifrost:v2.9.2-git` (upstream `maximhq/bifrost:v2.9.2` plus `git`)

v1 has no cloud provider keys. Helm cannot declare a provider without a key (`keys` minItems 1). After first start, add a keyless provider once via API (`POST /api/providers` `{"provider":"openai"}`) so anonymous `/v1` returns 401 `virtual_key_required` instead of 400 provider-not-found. Inference requires a virtual key. Dashboard uses OSS password auth (no Authentik).

## Deploy

- Helm: vendored `charts/bifrost/` → committed `helm-manifest.yaml` (ADR-0014). No `helm install`.
- Regenerieren:

```bash
helm template bifrost ./charts/bifrost -f values.yaml --namespace bifrost --skip-tests > helm-manifest.yaml
```

- SQLite PVC Longhorn `data-bifrost-0` (10Gi) → `/app/data`
- TLS: cert-manager → `bifrost-tls`, Gateway listener `https-bifrost`
- DNS LAN: UniFi A `bifrost` → `192.168.0.215`
- DNS public: `bifrost-ext` via `apps/ops/pangolin-publish` — **first `enabled: false`** until dashboard auth is verified on LAN/ClusterIP
- Chart Ingress stays off. Security headers sit on the LAN HTTPRoute. Pangolin talks ClusterIP and does not inherit those headers.
- LAN HTTPRoute does not forward `/metrics`. Prometheus scrapes ClusterIP from namespace `monitoring`.
- Chart 2.1.53 StatefulSet rendert kein `startupProbe`. `livenessProbe.initialDelaySeconds` steht deshalb auf 90, damit der erste Katalog-Download den Pod nicht killt.

## Secrets (Infra_LAB)

Apply **before** Argo syncs this app.

```bash
cd ansible/playbooks/talos/secrets
secretspec set BIFROST_ENCRYPTION_KEY --profile cluster --provider cluster_age   # openssl rand -hex 32
secretspec set BIFROST_SETUP_TOKEN --profile cluster --provider cluster_age      # openssl rand -hex 32
secretspec set BIFROST_ADMIN_USERNAME --profile cluster --provider cluster_age
secretspec set BIFROST_ADMIN_PASSWORD --profile cluster --provider cluster_age   # ≥12, mixed case, number, symbol
cd ..
ansible-playbook site.yaml --tags secrets
```

K8s: `bifrost/bifrost-auth` (`encryption-key`, `setup-token`, `admin-username`, `admin-password`), `bifrost/registry-pull`, and `bifrost/bifrost-skills-git` (`token` from `BIFROST_SKILLS_FORGEJO_TOKEN`). Same key names on k3s standby; do not apply k3s while that cluster is inactive.

Losing `BIFROST_ENCRYPTION_KEY` makes the SQLite store unreadable.

## Setup token and first admin

`BIFROST_SETUP_TOKEN` must be on the server before first start (`setup_token: env.BIFROST_SETUP_TOKEN` plus env from Secret). Helm seeds admin from `bifrost-auth`. Do not open `bifrost-ext` until `GET /api/session/is-auth-enabled` shows auth on and `setup_required` false.

If setup is still required, only LAN/ClusterIP:

```bash
curl -sk https://bifrost.stadthagen.dev/api/session/is-auth-enabled
# PUT /api/config with header X-Bifrost-Setup-Token — see BookStack book bifrost
```

Then create a virtual key `sk-bf-*` for clients. Do not put the admin password in SDKs.

After login, add a keyless provider once (Helm cannot render a provider without a key):

```bash
# session cookie from POST /api/session/login
curl -sk -X POST https://bifrost.stadthagen.dev/api/providers \
  -H "Content-Type: application/json" \
  -d '{"provider":"openai"}'
```

Pangolin publish (`enabled: true`) is a second Git commit after that check. `PANGOLIN_API_KEY` only publishes the resource; it is not the Bifrost setup token.

## Clients

- Base URL LAN: `https://bifrost.stadthagen.dev/v1`
- Base URL ext: `https://bifrost-ext.stadthagen.dev/v1`
- Header: `Authorization: Bearer sk-bf-*` (or `x-bf-vk`)

## MCP

Bifrost is the MCP gateway. MCP clients are declared in `values.yaml` and rendered into `config.json` (`sourceOfTruth: split` merges the file entries on startup). Chart 2.1.53 needs `httpConfig.url` for `connectionType: http`.

- Excalidraw upstream: `http://excalidraw-mcp.excalidraw-mcp.svc.cluster.local:3001/mcp`
- Playwright upstream: `http://playwright-mcp.playwright-mcp.svc.cluster.local:8931/mcp` (`needsSessionStickiness: true`)
- Grafana upstream: `http://grafana-mcp.grafana-mcp.svc.cluster.local:8000/mcp` (read-only)
- SearXNG upstream: `http://searxng-mcp.searxng-mcp.svc.cluster.local:8811/mcp`
- BookStack upstream: `http://bookstack-mcp.bookstack-mcp.svc.cluster.local:3000/message` (`authType: headers`, read allowlist)
- Kubernetes upstream: `http://kubernetes-mcp.kubernetes-mcp.svc.cluster.local:8080/mcp` (read-only, ClusterRole `view`)
- Gateway LAN: `https://bifrost.stadthagen.dev/mcp` plus `/mcp/excalidraw`, `/mcp/playwright`, `/mcp/grafana`, `/mcp/searxng`, `/mcp/bookstack`, `/mcp/kubernetes`
- Virtual Key required (`x-bf-vk` or `Authorization: Bearer sk-bf-*`). `allowByDefault: true` so every Virtual Key may use the tools.
- Direct LAN access `https://excalidraw-mcp.stadthagen.dev/mcp` stays available. The other MCP servers have no LAN route.
- Skills Git source: [`apps/ki/bifrost-skills`](../bifrost-skills/README.md). CronJob `bifrost-skills-sync` imports them. Marketplace LAN URL `https://bifrost.stadthagen.dev`. After rollout: Dashboard **Register as Marketplace**.

## Observability

- ServiceMonitor scrapes `/metrics` with Basic Auth from `bifrost-auth`. `/metrics` is not on `whitelistedRoutes`.
- Grafana folder **Bifrost**. MCP panels use `bifrost_mcp_client_operation_duration_seconds_*`. LLM series stay empty until a provider exists.
- LAN `https://bifrost.stadthagen.dev/metrics` is not routed. Direct ClusterIP `/metrics` without Basic Auth stays 401.
- OTel plugin → `http://otel-collector.otel-collector.svc.cluster.local:4318/v1/traces` (HTTP). Bifrost POSTs to `collector_url` as given. Traces currently go to `nop`. Content logging off.

## Backup / Restore

- NAS: `mkdir -p /var/nfs/shared/infra01/bifrost-backups`
- CronJob `bifrost-backup-cron` (08:00 UTC) tar’t `/app/data` → NFS (Retention 7)
- Manuell: `kubectl -n bifrost create job --from=cronjob/bifrost-backup-cron bifrost-backup-manual`
- Bootstrap-Restore: ConfigMap `bifrost-restore` → `enabled=true` (bei vorhandenen Daten zusätzlich `force=true`), Argo Sync; danach sofort `enabled=false` committen
- Restore braucht denselben `BIFROST_ENCRYPTION_KEY` wie zum Backup-Zeitpunkt

## Verify

```bash
kubectl -n bifrost get pods,certificate,httproute,pvc
curl -sk --resolve bifrost.stadthagen.dev:443:192.168.0.215 https://bifrost.stadthagen.dev/health
curl -sk https://bifrost.stadthagen.dev/api/session/is-auth-enabled
# LAN /metrics → 404 at the Gateway
# ClusterIP /metrics without Basic Auth → 401
# POST /v1/chat/completions without virtual key → 401 virtual_key_required
# POST /mcp without virtual key → 401
# After admin login: GET /api/mcp/clients shows the six MCP clients connected
# Live MCP smoke: scripts/ki-mcp-smoke.sh
# Prometheus: up{job="bifrost"} == 1; Grafana folder Bifrost shows MCP panels
# Skills: kubectl -n bifrost create job --from=cronjob/bifrost-skills-sync bifrost-skills-sync-manual
# After admin login: GET /api/skills lists imported names
# Marketplace: GET /api/skills/serve/claude-code/.claude-plugin/marketplace.json
```

ADR: [`docs/adr/0043-bifrost.md`](../../docs/adr/0043-bifrost.md), [`docs/adr/0045-bifrost-skill-marketplace.md`](../../docs/adr/0045-bifrost-skill-marketplace.md), [`docs/adr/0015-backup-restore-cronjobs.md`](../../docs/adr/0015-backup-restore-cronjobs.md).
