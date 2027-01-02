# paperless-erechnung

Custom Paperless-ngx image with [paperless-ngx-erechnung](https://github.com/bitbetterde/paperless-ngx-erechnung) (XRechnung + ZUGFeRD/Factur-X parsers).

| | |
|--|--|
| Forgejo SoT | `git.stadthagen.dev/dev/paperless-erechnung` |
| Dist mirror | `registry.stadthagen.dev/dev/paperless-erechnung` |
| Base | `ghcr.io/paperless-ngx/paperless-ngx:3.5.1` |
| Plugin | `paperless-ngx-erechnung==0.1.4` (PyPI) |
| Image tag | `VERSION` file (`1.0.0`) |
| Consumers | minilab `apps/dev/paperless` (web + worker) |
| Backup | Forgejo `/data` → CronJob `forgejo-backup` → pi7cl `s3://forgejo-backups/` (Git + OCI) |

Parsers register via the `paperless_ngx.parsers` entry-point group — **do not** add them to `PAPERLESS_APPS`.

## Verify after rollout

```bash
kubectl -n paperless logs deploy/paperless | rg -i "Loaded third-party parser"
kubectl -n paperless exec deploy/paperless -- fop -version
kubectl -n paperless exec deploy/paperless -- python -c 'import paperless_ngx_erechnung; print(paperless_ngx_erechnung.__name__)'
```

Expect log lines for `XRechnung` and `ZUGFeRD`.

## Auto-Update

Forgejo-Workflow `update.yml` auf `dev/paperless-erechnung` prüft täglich Paperless-ngx GitHub Releases und das PyPI-Plugin `paperless-ngx-erechnung`. Bei neuer stabiler Version:

1. `VERSION` Patch, `PAPERLESS_VERSION` / `PLUGIN_VERSION` im `Dockerfile`.
2. `image.yml` liest die Build-Args aus dem Dockerfile, baut, scannt mit Trivy, pusht.
3. Nach erfolgreichem Build: minilab `apps/dev/paperless/values.yaml` (`image.tag`, `paperlessVersion`, `pluginVersion`) und `helm-manifest.yaml` neu rendern. Argo Application `paperless` synct.

Manueller Lauf: Forgejo Actions → `update` → `workflow_dispatch`. Secrets: `FORGEJO_TOKEN` (Repo-Write) und `MINILAB_PUSH_TOKEN` (GitHub `contents:write` auf `HenryHST/minilab`). Ohne diese Tokens kann der Lauf prüfen und bauen, aber nicht deployen.

Manueller Bump bleibt möglich: Dockerfile-ARGs und `VERSION` setzen, `image.yml` abwarten, dann `values.yaml` + `helm template`.
