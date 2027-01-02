---
title: Homepage
book_version: "1.9.2"
updated: "2027-01-02"
---

# Homepage

> **Buch** v1.9.2 · Stand: 2027-01-02

[web.stadthagen.dev](https://web.stadthagen.dev) ist die gethomepage-Instanz (Argo App `web`, Namespace `homepage`). Custom-Verhalten sitzt in `config/custom.js` / `config/custom.css` und muss in ConfigMap `homepage-config` mitlanden.

## Überblick

| | |
|--|--|
| Host | `https://web.stadthagen.dev` |
| App-Pfad | `apps/dev/web/` |
| Namespace | `homepage` |
| Integration | `config/custom.js` + `config/custom.css` (ConfigMap `homepage-config`) |
| Vendor-Bundle | ConfigMap `homepage-robot-vendor` → `/vendor/nxk3-robot.mjs` |
| Upstream-Mirror | `https://git.stadthagen.dev/ops/robot-heads` (Forgejo Mirror, Intervall **8h**) |
| Image | `ghcr.io/gethomepage/homepage` digest-only **Multi-Arch-Index**; amd64- und Pi-Worker → [Homepage Multi-Arch](12-homepage-multiarch.md) |

## Image-Pin

Homepage läuft als fertiges Upstream-Image. Das Deployment pinnt den **Index-Digest**, damit Kubelet auf amd64 und arm64 das passende Manifest zieht. Digest so auflösen und den Media-Type prüfen:

```bash
crane digest ghcr.io/gethomepage/homepage:v2.11.0
crane manifest ghcr.io/gethomepage/homepage:v2.11.0 | jq -r .mediaType
# application/vnd.oci.image.index.v1+json
```

Aktueller Pin v2.11.0 Index: `sha256:4a82cc6e2cd63d709039a9ea8827274751a1bb04575ef354b8f7295c1d5403b3`. Kein `nodeSelector` auf `kubernetes.io/arch`. Ein Plattform-Digest allein bleibt falsch. Details: [Homepage Multi-Arch](12-homepage-multiarch.md), [ADR-0046](../../../adr/0046-homepage-multiarch.md). Incident mit arm64-Digest auf amd64: [2026-12-31](11-incident-2026-12-31-homepage-arm64-digest.md).

## Services / Kacheln

Quelle: [`apps/dev/web/config/services.yaml`](../../../../apps/dev/web/config/services.yaml). Fünf Gruppen:

| Gruppe | Kacheln |
|--------|---------|
| **Lab** | Argo CD, Proxmox, Headlamp, Forgejo, Authentik, WUPD |
| **Apps** | Paperless, Vaultwarden, BookStack, Silo, Audiobookshelf, Lidarr, Lidarr Downloader, SearXNG |
| **Tools** | Omni Tools, IT Tools, Draw.io, ExcaliDash, pgweb, Termix, ByteStash, Podcraft |
| **KI** | Bifrost, Excalidraw MCP |
| **Monitoring** | Grafana, Prometheus, Alertmanager, Loki, Hubble UI, Longhorn, Overlook, Gatus, Kromgo |

- **Silo** steht unter Apps mit `id: silo` und `https://silo.stadthagen.dev`.
- **Lidarr** und **Lidarr Downloader** stehen unter Apps mit `id: lidarr` / `id: lidarrdownloader` und den Hosts `lidarr.stadthagen.dev` / `lidarr-downloader.stadthagen.dev`.
- **Prowlarr** steht unter Apps mit `id: prowlarr` und Host `prowlarr.stadthagen.dev`.
- Die Traefik-Manager-Kachel (`traefik.stadthagen.dev`) ist entfernt.
- Kacheln, die Auth- oder Versions-Badges bekommen sollen, brauchen ein **`id:`** (wird Element-`id` auf der Service-Card). Ohne `id` greift die Badge-Injection in `custom.js` nicht.

Nach jeder Änderung an `config/services.yaml` oder `custom.js`: `node apps/dev/web/scripts/sync-homepage-versions.mjs` (schreibt die Blöcke in [`configmap.yaml`](../../../../apps/dev/web/configmap.yaml)). `bookmarks.yaml`, `settings.yaml`, `widgets.yaml` und `custom.css` weiter von Hand in die ConfigMap übernehmen (Argo-SoT).

## Bookmarks

Quelle: [`apps/dev/web/config/bookmarks.yaml`](../../../../apps/dev/web/config/bookmarks.yaml).

| Gruppe | Links |
|--------|--------|
| **Repositories** | Devops-labs, Dotfiles, Cheat-Sheets, minilab |
| **Medien** | ZDF (`https://www.zdf.de`, ZDFmediathek), ARD (`https://www.ardmediathek.de`) |

Die Gruppe **Developer** ist entfernt. Layout in [`settings.yaml`](../../../../apps/dev/web/config/settings.yaml): Header, Icons, `style: row`, `columns: 2`. Homepage mischt diese Layout-Gruppen in `#layout-groups`. Ab 900px stehen Repositories links und Medien rechts unter den Service-Flächen. `custom.js` setzt `data-nxk3-bookmark`.

## Duo-Dashboard

Darstellung folgt Vorschlag 3: kompakte Statuszeile, Icon-Raster für alle Service-Gruppen auf dem äußeren Display, Gatus-Aufklappen ab 601px, innen quer zwei Flächen.

Header zeigt CPU, RAM, Uhr und Open-Meteo für Darmstadt. Disk, Kubernetes, Longhorn und UniFi liegen hinter dem Button **Status**. Unter 600px blendet `custom.css` die Wetterlage aus und verkleinert das Icon; `custom.js` zeigt dort nur die Temperatur, damit das äußere Duo die kompakte Statuszeile behält.

Breakpoints in [`custom.css`](../../../../apps/dev/web/config/custom.css) (kein User-Agent-Sniffing):

- `@media (max-width: 600px)` — äußeres Duo / schmale Telefone: Beschreibungen und Service-Widgets aus, Lab / Apps / Tools / KI / Monitoring als 3er-Icon-Raster, Gatus als normale Kachel ohne Aufklapper, Bookmark-Beschreibungen aus
- `@media (max-width: 420px)` — äußeres Hochformat (~382) / Split View (~385)
- `@media (max-height: 400px) and (max-width: 700px)` — äußeres Querformat (~594 × 368)
- Robot bleibt auf Duo und Desktop 100px, gleiche Größe wie im Show-Layout
- `@media (min-width: 601px) and (max-width: 899px)` — inneres Hochformat (~669), eine Gruppenspalte
- `@media (min-width: 900px)` — inneres Querformat (~951) und Desktop: links Lab + Monitoring, rechts Apps + Tools + KI; darunter links Repositories, rechts Medien

`custom.js` setzt `data-nxk3-group` an den Service-Gruppen, `data-nxk3-bookmark` an den Bookmark-Gruppen, den Status-Toggle und den Gatus-Aufklapper. Unter 600px blendet `custom.css` den Gatus-Aufklapper aus; Tippen auf die Kachel öffnet `status.stadthagen.dev`. Ab 601px bleibt das Aufklappen. BookStack nutzt weiter dieselben Verdichtungs-Breakpoints 600 / 420.

## Echo Show 10

Querformat **1280 × 800**. `custom.js` setzt `body.nxk3-show`, wenn das Viewport dazu passt und der Zeiger grob ist (`pointer: coarse` oder `hover: none`). `?display=show` erzwingt dasselbe Layout, `?display=desktop` schaltet es ab. Kein User-Agent-Sniffing; die Duo-Breakpoints 600 / 900 bleiben unverändert.

Im Show-Layout: größere Schrift und Touch-Ziele (mindestens 56px), Beschreibungen, Service-Widgets und Auth-/Versions-Badges aus, Robot 100px. Zwei Flächen ab 900px bleiben. **Medien** steht oben über beide Spalten; Desktop und Duo behalten Repositories/Medien unten. Lesezeichen für Silk: [https://web.stadthagen.dev/?display=show](https://web.stadthagen.dev/?display=show).

## Auth- & Versions-Badges

DOM-Injection nach dem gethomepage-Render (MutationObserver):

| Map | Datei | Wirkung |
|-----|--------|---------|
| `AUTH_BADGES` | `custom.js` | Chip **OIDC** / **SSO** (`.auth-badge--oidc` / `--sso`) |
| `VERSION_BADGES` | `custom.js` | Chip mit Image-/App-Version (`.auth-badge--version`) |

Styles: [`custom.css`](../../../../apps/dev/web/config/custom.css). Versions-Badges kommen aus [`scripts/sync-homepage-versions.mjs`](../../../../apps/dev/web/scripts/sync-homepage-versions.mjs): das Script liest die Pins in [`version-sources.yaml`](../../../../apps/dev/web/scripts/version-sources.yaml) und schreibt `VERSION_BADGES` plus die Blöcke `services.yaml` und `custom.js` in `configmap.yaml`. Prometheus, Alertmanager, Loki und Hubble bleiben manuell (kein Image-Pin im Git).

```bash
node apps/dev/web/scripts/sync-homepage-versions.mjs
```

Neue App mit Badges:

1. `id: <slug>` in `services.yaml`
2. Eintrag in `AUTH_BADGES` (falls Authentik) und Quelle in `version-sources.yaml`
3. Script laufen lassen → Argo sync / Rollout → Browser hard-reload

## Squircle

Service-Cards nutzen Progressive Enhancement:

```css
.service-card {
  border-radius: 1.25rem;
  corner-shape: squircle;
}
```

Browser ohne `corner-shape` behalten den normalen `border-radius`.

## Robot-Heads Mascot

Unten rechts sitzt ein animierter **robot-heads**-Kopf. Der State folgt der Cluster-Gesundheit (Node `Ready`).

Library: [fayazara/robot-heads](https://github.com/fayazara/robot-heads) (npm `robot-heads`, MIT) — React-Canvas, kein WebGL.

| | |
|--|--|
| Platzierung | fixed unten rechts (`.nxk3-robot-mascot`) |
| Props | `shape="circle"`, `antenna: true`, `interactive: true`, `speed: 1`, `size: 100` |

```mermaid
flowchart TB
  GH["github.com/fayazara/robot-heads"] -->|"Forgejo Mirror 8h"| FJ["git.stadthagen.dev/ops/robot-heads"]
  NPM["npm robot-heads@x.y.z"] -->|"Renovate PR"| Vendor["apps/dev/web/vendor/package.json"]
  Vendor -->|"esbuild"| Dist["dist/nxk3-robot.mjs"]
  Dist --> CM["ConfigMap homepage-robot-vendor"]
  CM --> Pub["/app/public/vendor/nxk3-robot.mjs"]
  customJs["custom.js"] -->|"import /vendor/…"| Pub
  FJ -.->|"Referenz / Diff / Audit"| Vendor
```

### State-Mapping

Datenquelle: same-origin Homepage-API **`/api/widgets/kubernetes?lang=de`** (bereits RBAC + Widget; Response enthält pro Node `ready`).

| Cluster-Lage | Robot `state` |
|--------------|---------------|
| Alle Nodes `ready === true` | `happy` |
| Mindestens ein Node not ready | `thinking` |
| Kein Node ready **oder** API-Fehler | `error` |

Poll alle **10 s**; bei Tab `visibilityState === hidden` pausiert der Poll. Tooltip/`title` z. B. `nXk3: 13/13 Ready` bzw. NotReady-Namen.

## Dateien (Git)

| Datei | Rolle |
|-------|--------|
| [`apps/dev/web/config/services.yaml`](../../../../apps/dev/web/config/services.yaml) | Kachel-Liste inkl. `id:` für Badges |
| [`apps/dev/web/config/bookmarks.yaml`](../../../../apps/dev/web/config/bookmarks.yaml) | Bookmark-Gruppen Repositories und Medien |
| [`apps/dev/web/config/custom.js`](../../../../apps/dev/web/config/custom.js) | Auth- + Versions-Badges + Robot-Mount (lokales ESM) |
| [`apps/dev/web/scripts/sync-homepage-versions.mjs`](../../../../apps/dev/web/scripts/sync-homepage-versions.mjs) | Schreibt `VERSION_BADGES` und zieht `services.yaml` / `custom.js` in die ConfigMap |
| [`apps/dev/web/config/custom.css`](../../../../apps/dev/web/config/custom.css) | Badge-Styles, Squircle, `.nxk3-robot-mascot`, Duo-Dashboard |
| [`apps/dev/web/configmap.yaml`](../../../../apps/dev/web/configmap.yaml) | Argo-SoT — **muss** mit `config/*` synchron bleiben |
| [`apps/dev/web/vendor/`](../../../../apps/dev/web/vendor/) | npm pins + esbuild → `dist/nxk3-robot.mjs` |
| [`apps/dev/web/homepage-robot-vendor.configmap.yaml`](../../../../apps/dev/web/homepage-robot-vendor.configmap.yaml) | Dist als ConfigMap (generiert via `npm run sync-configmap`; Argo **ServerSideApply** wegen Größe) |
| [`apps/dev/web/deployment.yaml`](../../../../apps/dev/web/deployment.yaml) | Mount `/app/public/vendor` |

Homepage liefert Custom-Assets unter `/api/config/custom.js` und `/api/config/custom.css`. Das Bundle liegt unter **`/vendor/nxk3-robot.mjs`** (same-origin, kein CDN).

## Lokal statt esm.sh

`custom.js` hängt ein `type="module"`-Script an, das nur noch importiert:

```js
import { React, useEffect, useState, createRoot, RobotHead } from "/vendor/nxk3-robot.mjs";
```

Build (Pin-Quelle = npm; Mirror = Git-Audit):

```bash
cd apps/dev/web/vendor
npm install
npm run build              # → dist/nxk3-robot.mjs
npm run sync-configmap     # → homepage-robot-vendor.configmap.yaml
```

## Forgejo-Mirror

| Feld | Wert |
|------|------|
| Upstream | `https://github.com/fayazara/robot-heads.git` |
| Lab | `https://git.stadthagen.dev/ops/robot-heads` |
| Mirror | ja, Intervall **8h** |
| IaC | OpenTofu [`terraform/forgejo`](https://github.com/HenryHST/Infra_LAB/tree/main/terraform/forgejo) — `forgejo_repository.this["robot_heads"]` (`clone_addr` + `mirror`); Adopt importiert vorhandenes Repo |
| Zweck | Tags/Commits im Lab zum Lesen/Diffen/Audit — **kein** npm-Ersatz |

Neuinstallation: `./scripts/reconcile.sh dev` (bzw. Ansible `--tags forgejo-bootstrap`) legt den Mirror an bzw. importiert ihn. Org `ops` ist privat → Repo ist **internal** (Auth nötig für Anon-HTTP); authentifizierter `git ls-remote` zeigt Tags inkl. `v0.3.0`.

## Renovate

In [`renovate.json`](../../../../renovate.json): Gruppe **`homepage-robot-vendor`** für `robot-heads`, `react`, `react-dom` auf `apps/dev/web/vendor/package.json`.

Nach Merge eines Version-Bumps:

1. `cd apps/dev/web/vendor && npm install && npm run build && npm run sync-configmap`
2. Dist + ConfigMap committen
3. Homepage rollen / Argo sync

Der Mirror allein aktualisiert **nicht** das laufende Bundle.

## Deploy / Reload

```bash
kubectl apply -f apps/dev/web/homepage-robot-vendor.configmap.yaml
kubectl apply -f apps/dev/web/configmap.yaml
kubectl apply -f apps/dev/web/deployment.yaml
kubectl -n homepage rollout restart deploy/web
```

Argo CD AppSet `dev` → Pfad `apps/dev/web` synct dasselbe. Browser: hart neu laden (Cache von `custom.js`). Init-Container kopiert ConfigMap in emptyDir — ohne Rollout/Neustart sieht die laufende Pod-Instanz Config-Änderungen nicht.

## Verifikation

```bash
curl -sk https://web.stadthagen.dev/vendor/nxk3-robot.mjs | head -c 80
curl -sk https://web.stadthagen.dev/api/config/custom.js | grep -E 'vendor/nxk3-robot|antenna|speed|VERSION_BADGES|AUTH_BADGES'
curl -sk https://web.stadthagen.dev/api/config/custom.css | grep -E 'auth-badge--version|corner-shape|data-nxk3-group|data-nxk3-bookmark|nxk3-status-toggle|nxk3-show'
curl -sk https://web.stadthagen.dev/api/config/custom.js | grep -E 'nxk3-show|SHOW_MEDIA|displayParam'
# services: fünf Gruppen, Silo und Lidarr unter Apps, kein Traefik-Host
kubectl -n homepage get cm homepage-config -o jsonpath='{.data.services\.yaml}' | grep -E '^- (Lab|Apps|Tools|KI|Monitoring):|id: silo|id: lidarr|id: lidarrdownloader|id: prowlarr|traefik\.stadthagen'
# bookmarks: Repositories + Medien, kein Developer
kubectl -n homepage get cm homepage-config -o jsonpath='{.data.bookmarks\.yaml}' | grep -E '^- (Repositories|Medien):|zdf\.de|ardmediathek|Developer'
# Mirror (auth): Tags inkl. v0.3.0
# Renovate: packageRules groupName homepage-robot-vendor
curl -sk https://web.stadthagen.dev/api/widgets/kubernetes?lang=de | \
  jq '{nodes: (.nodes|length), ready: ([.nodes[]|select(.ready)]|length)}'
```

Im Browser: Element `#nxk3-robot-root` mit Canvas; Network-Tab ohne `esm.sh`; `title` z. B. `nXk3: 13/13 Ready`; Service-Cards mit OIDC/SSO- und Versions-Chips wo `id` gesetzt ist.

## Warum Vendor-ConfigMap statt Image-Build?

gethomepage läuft als fertiges Image (`ghcr.io/gethomepage/homepage`). Custom-JS/CSS bleibt der Erweiterungspunkt; React + robot-heads werden als **committetes** Browser-ESM unter `/vendor/` gemountet — offline-fähig zur Laufzeit.
