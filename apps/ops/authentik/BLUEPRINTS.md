# Authentik Day-0 blueprints (Plan B)

Mounted via Helm `blueprints.configMaps` → worker `/blueprints/`.
Source of truth for **runtime** Day-0 objects that must exist before Terraform reconcile.

Owner matrix (ADR-0017): Infra_LAB `docs/adr/0017-authentik-day0-blueprints-und-tf-reconcile.md`.
BookStack Übersicht Brand/Flows: Infra_LAB `docs/bookstack/books/authentik/21-brand-flows-customizations.md`.
Diagramme: Infra_LAB `docs/diagrams/authentik/` (Ownership, Reconcile, Brand, Anpassungs-Inventar).

| File / key | Purpose | Owner |
|------------|---------|--------|
| `day0-combined-login.yaml` | Combined login: `password_stage` on stock identification; identification binding order 10; remove separate password binding | **Blueprint (this repo)** |
| `day0-registry-ui.yaml` | Proxy Provider + App + Outpost `ak-outpost-registry-ui` + group bindings (`registry_ui_*` from TF) | **Blueprint (this repo)** |
| `day0-hubble-ui.yaml` | Proxy Provider + App + Outpost `ak-outpost-hubble-ui` + group bindings (`hubble_ui_*` from TF) | **Blueprint (this repo)** |
| `day0-stirling-pdf.yaml` | Proxy Provider + App + Outpost `ak-outpost-stirling-pdf` + group bindings (`stirling_pdf_*` from TF) | **Blueprint (this repo)** |
| `day0-sonarr.yaml` | Proxy Provider + App + Outpost `ak-outpost-sonarr`; no group bindings (any authenticated user) | **Blueprint (this repo)** |
| `day0-radarr.yaml` | Proxy Provider + App + Outpost `ak-outpost-radarr`; no group bindings (any authenticated user) | **Blueprint (this repo)** |
| `day0-lidarr.yaml` | Proxy Provider + App + Outpost `ak-outpost-lidarr`; no group bindings (any authenticated user) | **Blueprint (this repo)** |
| `day0-lidarr-downloader.yaml` | Proxy Provider + App + Outpost `ak-outpost-lidarr-downloader`; no group bindings (any authenticated user) | **Blueprint (this repo)** |
| `day0-prowlarr.yaml` | Proxy Provider + App + Outpost `ak-outpost-prowlarr`; no group bindings (any authenticated user) | **Blueprint (this repo)** |
| `day0-podcraft.yaml` | **DEPRECATED** — `state: absent` Proxy/Outpost; native OIDC via Infra_LAB Terraform `podcraft_oauth` | Blueprint (absent) + TF |
| `day0-vw-restore.yaml` | **DEPRECATED** — `state: absent`; merged into podcraft restore path | Blueprint (absent) + TF |

Do **not** manage the same objects in `Infra_LAB/terraform/authentik` (except identification `enrollment_flow` / `recovery_flow` / passwordless / webauthn, which stay TF with `ignore_changes` on `password_stage`).

After the outpost Service is Ready, re-enable Traefik ForwardAuth on `apps/ops/registry-ui` (main):

```yaml
middlewares:
  - name: registry-ui-authentik
```

Reconcile OAuth/LDAP/Brand via Infra_LAB (`authentik-bootstrap` / `reconcile.sh`). Basis-Login (Username+Password on one page) does **not** require reconcile once this Day-0 blueprint has applied:

```bash
ansible-playbook site.yaml --tags authentik-bootstrap
# or: cd terraform/authentik && ./scripts/reconcile.sh dev
```
