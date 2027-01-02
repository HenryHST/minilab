# paperless

Lab-Chart für Paperless-ngx auf nXk3. Folgt ADR-0014: `helm template` → committed `helm-manifest.yaml`. Argo synct das Verzeichnis `apps/dev/paperless` als Plain YAML.

| | |
|--|--|
| Chart | `0.1.0` |
| App | Paperless-ngx (`appVersion` = Base-Image) |
| Image | `git.stadthagen.dev/dev/paperless-erechnung` (Tag in Site-`values.yaml`) |
| OCI | `oci://git.stadthagen.dev/dev/charts/paperless:0.1.0` |

## Was das Chart rendert

- Deployment + Service `paperless` / `paperless-web`
- Deployment `paperless-worker` + HPA
- Deployment + Service `paperless-gotenberg`
- Deployment + Service `paperless-tika`

Resource-Namen und Labels (`app: paperless`, `app: paperless-worker`, …) bleiben die der bisherigen Plain-YAML-Deployments.

## Was Extra-YAML bleibt

CNPG, Zertifikate, PVCs, NFS-Consume, HTTPRoute, NetworkPolicy, Backup/Restore, PostSync-Jobs, Smoke, PodMonitor. Die liegen weiter als Plain YAML neben `helm-manifest.yaml`.

## Values

Site-Values: [`../../values.yaml`](../../values.yaml). Chart-Defaults: [`values.yaml`](values.yaml).

| Key | Bedeutung |
|-----|-----------|
| `image.repository` / `image.tag` | Custom-Image Web + Worker |
| `imagePullSecrets` | `registry-pull` |
| `paperlessVersion` / `pluginVersion` | Dokumentation der Base/Plugin-Pins (Build liegt in `apps/dev/paperless-erechnung`) |
| `url` / `externalUrl` | LAN- und Ext-URL |
| `db.*` | CNPG-Host und Secret `paperless-db` |
| `secrets.app` / `oauth` / `smtp` | Secret-Namen, keine Werte |
| `persistence.*` | bestehende PVC-Namen |
| `gotenberg.image` / `tika.image` | Sidecar-Images |
| `worker.hpa.*` | HPA 1–3 |

Keine Secret-Werte in Values. OIDC-JSON, DB-, App- und SMTP-Passwörter kommen aus bestehenden Secrets.

## Rendern

```bash
cd apps/dev/paperless
helm lint ./charts/paperless -f values.yaml
helm template paperless ./charts/paperless -f values.yaml --namespace paperless --skip-tests > helm-manifest.yaml
```

Nach jeder Values- oder Template-Änderung `helm-manifest.yaml` neu erzeugen und committen.

## OCI

```bash
helm show chart oci://git.stadthagen.dev/dev/charts/paperless --version 0.1.0
```

Pull braucht Package-Read auf Org `dev`. Argo liest das OCI-Chart nicht; SoT für den Cluster bleibt `helm-manifest.yaml`.
