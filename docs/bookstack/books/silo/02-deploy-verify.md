---
title: Deploy & Verify
book_version: "1.0.0"
---

# Deploy & Verify

> **Buch** v1.0.0 · Stand: 2026-12-05

## Voraussetzungen

1. SecretSpec `SILO_SECRET_KEY` (Backup getrennt vom DB-Dump) → Secret `silo-app` / `SECRET_KEY`.
2. SecretSpec `SILO_OAUTH_CLIENT_SECRET` = Terraform `silo_oauth_client_secret` → Secret `silo-oidc` / `oidc_client_secret`.
3. `AUTHENTIK_EMAIL_PASSWORD` → Secret `silo-smtp` / `password`.
4. Authentik tofu: `silo_install_provider = true` (App slug `silo`, Redirect stable callback).
5. NFS UniFi `192.168.0.25`: `/Medien`, `/infra01/audiobookshelf/{audiobooks,podcasts}` (NFSv4.1).
6. Gateway-Listener `https-silo` / `https-silo-abs` + UniFi DNS.

```bash
# from ansible/playbooks/talos (or k3s_cluster):
ansible-playbook site.yaml --tags secrets
```

## Manifest erzeugen

```bash
cd apps/dev/silo
helm lint ./chart -f values.yaml
helm template silo ./chart -f values.yaml -n silo > helm-manifest.yaml
```

Argo synct das Verzeichnis als plain YAML (wie `kubeconfig-user`).

## Sync / Checks

```bash
export KUBECONFIG=…/ansible/playbooks/talos/kubeconfig
kubectl -n silo get pods,pvc,secret,cm
kubectl -n silo get secret silo-app silo-smtp silo-oidc
curl -fsS https://silo.stadthagen.dev/api/v1/ready
```

Smoke:

1. Pod Ready; `/api/v1/ready` → 200
2. HTTPS silo + silo-abs TLS
3. ConfigMap `silo-deployment` als `SILO_CONFIG_FILE`; Secret `silo-oidc` gemountet
4. PVCs Bound; Libraries-Pfade lesbar (siehe Storage-Kapitel)
5. Admin → Integrations → Plugins: `silo.auth.oidc`, `silo.audiobook-metadata`
6. `/api/v2/auth/providers` enthält OIDC (nicht nur `local`)
