---
title: OIDC mit Authentik
book_version: "1.0.0"
---

# OIDC mit Authentik

> **Buch** v1.0.0 · Stand: 2026-12-05

Silo nutzt das Catalog-Plugin **`silo.auth.oidc`** und eine Deployment-Declaration (`SILO_CONFIG_FILE`). Kein Authentik-Outpost, kein Gateway-ExternalAuth.

Kurzform IdP-Seite: Infra_LAB BookStack [Integrate Silo (native OIDC)](https://github.com/HenryHST/Infra_LAB/blob/main/docs/bookstack/books/authentik/20-silo-native-oidc.md). Upstream: [Configure Silo from a deployment document](https://siloserver.org/docs/provision-plugins).

## Authentik

| Einstellung | Wert |
|--|--|
| App / slug | Silo / `silo` |
| Client-ID | `silo` |
| Client-Secret | gepinnt (`silo_oauth_client_secret` ↔ SecretSpec `SILO_OAUTH_CLIENT_SECRET`) |
| Issuer | `https://idp.stadthagen.dev/application/o/silo/` |
| Redirect (strict) | `https://silo.stadthagen.dev/api/v2/auth/oauth/callback` |
| Scopes | openid, email, profile (`request_groups_scope: true`) |
| Zugriff | Policy-Bindings `silo_admins`, `silo_users` |

Terraform: Infra_LAB `terraform/authentik/modules/dev/authentik_silo.tf` (`silo_install_provider = true`).

## Secrets

| K8s Secret | Key | SecretSpec / TF |
|------------|-----|-----------------|
| `silo-oidc` | `oidc_client_secret` | `SILO_OAUTH_CLIENT_SECRET` / `silo_oauth_client_secret` |

Ansible: Talos/k3s `secrets` Role Mapping `silo-oidc`.

## Provisioning-Dokument

`auth_binding` ist **Sibling von `config`** (nicht darunter). Sonst installiert Silo das Plugin, aktiviert aber keinen OIDC-Login (`/api/v2/auth/providers` bleibt nur `local`).

```yaml
apiVersion: 1
plugins:
  silo.auth.oidc:
    catalog: silo
    config:
      connection:
        issuer_url: https://idp.stadthagen.dev/application/o/silo/
        client_id: silo
        client_secret:
          fromFile: /run/secrets/oidc_client_secret
        request_groups_scope: true
      access:
        allowed_groups: silo_users
        admin_groups: silo_admins
    auth_binding:
      capability_id: oidc
      enabled: true
      auto_provision: true
      callback: stable
```

Lab: `apps/dev/silo/values.yaml` → ConfigMap `silo-deployment`.

## Gruppen

| Authentik-Gruppe | Silo |
|--|--|
| `silo_users` | Login + Auto-Provision |
| `silo_admins` | Admin |

Mitgliedschaft: Infra_LAB `access_control_users.tf`.

## Cutover

1. Secret + tofu apply (`silo_install_provider`).
2. Argo sync Silo (Secret muss vor dem Pod existieren).
3. Local **Owner** in der UI anlegen (Break-Glass).
4. Pod neu starten, wenn die Declaration geändert wurde (`rollout restart deploy/silo`).
5. Login-Seite: Authentik-Button; Provider-API zeigt OIDC.

## Troubleshooting

| Symptom | Check |
|--|--|
| Nur Local-Login | `auth_binding` Sibling? ConfigMap + Restart |
| CreateContainerConfigError | Secret `silo-oidc` fehlt |
| OIDC callback Fehler | Redirect URI + `SILO_PUBLIC_URL` |
| 403 / keine Gruppe | User in `silo_users` / `silo_admins` |
