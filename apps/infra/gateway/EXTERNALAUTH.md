# ExternalAuth matrix (Cilium Gateway)

Post-cutover: Traefik ForwardAuth Middleware → HTTPRoute filter `ExternalAuth`
against Authentik Envoy outposts (`/outpost.goauthentik.io/auth/envoy`).

| App | Host | HTTPRoute | Outpost Service | Day-0 blueprint |
|-----|------|-----------|-----------------|-----------------|
| hubble-ui | hubble.stadthagen.dev | `apps/ops/hubble-ui/httproute.yaml` | `ak-outpost-hubble-ui` | `day0-hubble-ui` |
| registry-ui | registry-ui.stadthagen.dev | `apps/ops/registry-ui/manifests/httproute.yaml` | `ak-outpost-registry-ui` | `day0-registry-ui` |
| stirling-pdf | stirling-pdf.stadthagen.dev | `apps/dev/stirling-pdf/httproute.yaml` | `ak-outpost-stirling-pdf` | `day0-stirling-pdf` |
| sonarr | sonarr.stadthagen.dev | minilab_b `apps/fun/sonarr/httproute.yaml` | `ak-outpost-sonarr` | `day0-sonarr` |
| radarr | radarr.stadthagen.dev | minilab_b `apps/fun/radarr/httproute.yaml` | `ak-outpost-radarr` | `day0-radarr` |
| lidarr | lidarr.stadthagen.dev | minilab_b `apps/fun/lidarr/helm-manifest.yaml` | `ak-outpost-lidarr` | `day0-lidarr` |
| lidarr-downloader | lidarr-downloader.stadthagen.dev | minilab_b `apps/fun/lidarr/helm-manifest.yaml` | `ak-outpost-lidarr-downloader` | `day0-lidarr-downloader` |
| prowlarr | prowlarr.stadthagen.dev | minilab_b `apps/fun/prowlarr/helm-manifest.yaml` | `ak-outpost-prowlarr` | `day0-prowlarr` |
| vaultwarden restore-ui | vw-restore.stadthagen.dev | *(retired → podcraft)* | — | `day0-vw-restore` absent |

**ReferenceGrant:** `apps/ops/authentik/referencegrant-externalauth.yaml` (HTTPRoute → Outpost Services).

**Soll unauth:** HTTP 302 → `idp.stadthagen.dev` authorize.  
**Soll auth:** 200 UI (Browser session / cookies).

Sonarr/Radarr: Exact `/ping` ohne ExternalAuth (Gatus 200). Jeder authentifizierte Authentik-User (keine Group-Bindings). App-Auth `External`; Trusted Networks `192.168.0.0/24`.

Lidarr/Downloader: Exact `/ping` bzw. `/api/health` ohne ExternalAuth (Gatus 200). Gleiches SSO-Muster, Outposts `ak-outpost-lidarr` / `ak-outpost-lidarr-downloader`.

Prowlarr: Exact `/ping` ohne ExternalAuth (Gatus 200). Gleiches SSO-Muster, Outpost `ak-outpost-prowlarr`.

**Not ExternalAuth (by design):** apps with native OIDC (e.g. vaultwarden main, termix, forgejo, bookstack, **podcraft**).  
**Removed:** n8n ForwardAuth (app retired); **podcraft** ForwardAuth (native OIDC 2026-11-08).

Audit date: 2026-12-27 — sonarr/radarr ExternalAuth; podcraft bleibt Not ExternalAuth.
