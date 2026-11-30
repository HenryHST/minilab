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

## Bump base / plugin

1. Edit `PAPERLESS_VERSION` / `PLUGIN_VERSION` in `Dockerfile` and `.forgejo/workflows/image.yml` build-args.
2. Bump `VERSION`, push / tag, wait for Forgejo Actions.
3. Point `apps/dev/paperless/paperless.yaml` and `paperless-worker.yaml` at the new tag.
