# Homepage (`web`)

gethomepage unter [web.stadthagen.dev](https://web.stadthagen.dev). Argo-CD-App `web`, Namespace `homepage`, Pfad `apps/dev/web/`.

Die App zeigt Versions-Badges der anderen Apps. Die Pins der anderen Apps ändert sie nicht.

## Versions-Badges nachziehen

`scripts/sync-homepage-versions.mjs` läuft nur lokal, wenn jemand es startet. CronJob, Git-Hook, CI und Argo CD rufen es nicht auf.

1. Tag, Digest oder `helmVersion` der App in Git ändern und mergen.
2. Argo CD synct die betroffene App.
3. Im Repo-Root:

```bash
node apps/dev/web/scripts/sync-homepage-versions.mjs
```

4. `config/custom.js` und `configmap.yaml` committen und pushen.
5. Argo CD synct App `web`. Browser hart neu laden.

Das Script liest die Pins aus [`scripts/version-sources.yaml`](scripts/version-sources.yaml), schreibt `VERSION_BADGES` in [`config/custom.js`](config/custom.js) und zieht `custom.js` plus [`config/services.yaml`](config/services.yaml) in [`configmap.yaml`](configmap.yaml). Den Cluster fasst es nicht an. Der Init-Container von `web` kopiert die ConfigMap erst beim Pod-Start; ohne Rollout sieht die laufende Instanz die neuen Badges nicht.

Quellen außerhalb dieses Checkouts:

- `MINILAB_B_ROOT` für Audiobookshelf und Silo (Default: `../minilab_b`)
- `INFRA_LAB_ROOT` für die Argo-CD-Version (Default: `../Infra_LAB` oder `../../Infra_LAB`)

`manual: true` in `version-sources.yaml` lässt den bestehenden Badge stehen. Das gilt für Hubble, Prometheus, Alertmanager und Loki.

## Neue Kachel mit Badge

1. `id: <slug>` in `config/services.yaml`
2. Quelle in `scripts/version-sources.yaml`
3. Script laufen lassen, committen, App `web` syncen

Ohne `id` greift die Badge-Injection in `custom.js` nicht. Auth-Badges (`OIDC` / `SSO`) stehen in `AUTH_BADGES` in `config/custom.js`.

## Dateien

| Datei | Rolle |
|-------|--------|
| `config/services.yaml` | Kacheln inkl. `id:` |
| `config/custom.js` | Auth- und Versions-Badges |
| `configmap.yaml` | Argo-SoT; muss zu `config/*` passen |
| `scripts/sync-homepage-versions.mjs` | Schreibt Badges und ConfigMap-Blöcke |
| `scripts/version-sources.yaml` | Pin-Quellen für das Script |
| `deployment.yaml` | Homepage-Pod; Init-Container kopiert die ConfigMap |
| `vendor/` | robot-heads-Bundle; siehe [`vendor/README.md`](vendor/README.md) |

`bookmarks.yaml`, `settings.yaml`, `widgets.yaml` und `custom.css` kommen von Hand in die ConfigMap.

Ausführlicher: [Homepage-Buch](../../../docs/bookstack/books/minilab/09-homepage-robot-heads.md).
