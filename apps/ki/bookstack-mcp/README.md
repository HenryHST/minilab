# BookStack MCP

[pnocera/bookstack-mcp-server](https://github.com/pnocera/bookstack-mcp-server) **v2.1.1** as a cluster HTTP server (Argo app `bookstack-mcp`, ApplicationSet `ki`, sync wave 3). Bifrost is the only intended client.

## Deploy

- Image: `git.stadthagen.dev/dev/bookstack-mcp:2.1.1` (mirror `registry.stadthagen.dev/dev/bookstack-mcp`)
- Forgejo repo: https://git.stadthagen.dev/dev/bookstack-mcp
- Endpoint `POST /message`, health `GET /health`, port 3000
- `BOOKSTACK_BASE_URL=http://bookstack.bookstack.svc.cluster.local/api`
- Dedicated API token for BookStack user `mcp-read@localhost` in role `MCP Read` (view + `access-api` + `content-export`, no page-create). Content ACL on shelf Familie includes `MCP Read` as view-only. Not the import token `docs-import`. `/health` calls BookStack `/api/system`, so probes use `timeoutSeconds: 8`.
- Secret `bookstack-mcp/bookstack-mcp-auth`: `token-id`, `token-secret`, `mcp-auth-token`, `mcp-auth-header`
- Inbound `MCP_AUTH_TOKEN` is required. Bifrost sends `Authorization: Bearer …`
- One replica, `Recreate`
- Pull secret: `registry-pull` in namespace `bookstack-mcp`
- NetworkPolicy: TCP 3000 from `bookstack-mcp`, `bifrost`, and `status` (Gatus)
- BookStack NetworkPolicy allows TCP 80 from namespace `bookstack-mcp`

Auto-sync of the image tree runs on Forgejo (`sync-from-minilab`). LAN fallback: [`scripts/forgejo-sync-image-repos.sh`](../../../scripts/forgejo-sync-image-repos.sh) `bookstack-mcp`.

## Secrets (Infra_LAB)

Apply **before** Argo syncs this app.

```bash
# BookStack: user with View rights, API token. Do not reuse docs-import.
# MCP_AUTH_TOKEN: openssl rand -hex 32
# BOOKSTACK_MCP_AUTH: the same token prefixed with "Bearer "
cd ansible/playbooks/talos/secrets
secretspec set BOOKSTACK_MCP_TOKEN_ID --profile cluster --provider cluster_age
secretspec set BOOKSTACK_MCP_TOKEN_SECRET --profile cluster --provider cluster_age
secretspec set BOOKSTACK_MCP_AUTH_TOKEN --profile cluster --provider cluster_age
secretspec set BOOKSTACK_MCP_AUTH --profile cluster --provider cluster_age
cd ..
ansible-playbook site.yaml --tags secrets
```

Same keys on k3s standby; do not apply k3s while that cluster is inactive.

## Client

Callers use Bifrost with a Virtual Key:

- `https://bifrost.stadthagen.dev/mcp`
- `https://bifrost.stadthagen.dev/mcp/bookstack`

Bifrost upstream: `http://bookstack-mcp.bookstack-mcp.svc.cluster.local:3000/message` with `authType: headers`. `toolsToExecute` is the read/search/export allowlist. Write, user, role, and recycle-bin tools stay off.

## Verify

Same smoke as [`scripts/ki-mcp-smoke.sh`](../../../scripts/ki-mcp-smoke.sh). No secret in the output.

```bash
kubectl -n bookstack-mcp get pods,svc,networkpolicy
# from a debug pod, not from LAN:
# GET http://bookstack-mcp.bookstack-mcp.svc.cluster.local:3000/health
# POST /message initialize with Authorization Bearer from the Secret
# bookstack_search finds a known book; bookstack_pages_create is not executable through Bifrost
```
