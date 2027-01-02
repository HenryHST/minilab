# Paperless-ngx

Document management with OCR (deu+eng, deskew/rotate on), Authentik OIDC, Gotenberg + Tika, HPScan NFS consume, shared Valkey (Redis protocol). PostSync seeds document types, tags, and workflow „Kategorie hinzufügen“.

| | |
|--|--|
| Argo | ApplicationSet `dev`, wave `3`, NS `paperless` |
| Helm | Lab-Chart `charts/paperless` `0.1.0` → committed `helm-manifest.yaml` (ADR-0014). OCI `oci://git.stadthagen.dev/dev/charts/paperless:0.1.0` |
| Images | `git.stadthagen.dev/dev/paperless-erechnung:1.0.1` (base `paperless-ngx:3.6.3` + plugin `0.1.5`), `gotenberg/gotenberg:9.17.1`, `apache/tika:4.3.0`, helpers `k8s-toolbox:1.0.2` |
| E-Rechnung | Parsers via entry-points (not `PAPERLESS_APPS`); image tree `apps/dev/paperless-erechnung/`; OCI + Git backed up by Forgejo → pi7cl `forgejo-backups` |
| Valkey | `redis://redis.redis.svc.cluster.local:6379/0` (`apps/infra/redis`, `valkey/valkey:9.1.2-alpine`) |
| LAN | https://paperless.stadthagen.dev |
| Ext | https://paperless-ext.stadthagen.dev (pangolin-publish `enabled: false` until flipped) |
| OCR workers | Deployment `paperless-worker` + HPA 1–3 (pinned to `nxk3-w01` with web; hostPath media) |
| Storage | **Postgres:** CNPG `paperless-pg` (Longhorn, `retentionPolicy: 7d`). **Metrics:** `podmonitor.yaml` (`paperless-pg-instances`). **App:** hostPath/local on `nxk3-w01` — `/var/lib/paperless-{data,media,export}` (`media-pvc.yaml`). **Consume:** HPScan NFS. **Backups (C):** `document_exporter` ZIP → NFS `…/infra01/paperless-backups` + CNPG snapshots |
| IMAP inbox | `paperless@stadthagen.dev` @ `mail.henrystadthagen.de:993` (Secret `paperless-imap`, PostSync `mail-inbox-job`) |
| OIDC groups | Access: `paperless_admins` / `paperless_users`. Document: `familie_stadthagen` / `familie_erdmann` / `vs-nfd` (PostSync `inbox-tag-job`; Authentik membership in Infra_LAB) |

## Secrets (before first sync)

```bash
# SecretSpec keys: PAPERLESS_OAUTH_CLIENT_SECRET, PAPERLESS_SECRET_KEY,
# PAPERLESS_DB_PASSWORD, PAPERLESS_ADMIN_PASSWORD (+ SMTP via AUTHENTIK_EMAIL_PASSWORD)
# IMAP inbox (separate mailbox password, not SMTP):
#   secretspec set PAPERLESS_IMAP_PASSWORD --profile cluster --provider cluster_age
ansible-playbook site.yaml --tags secrets
```

See `secret.example.yaml.txt`.

## Helm

```bash
cd apps/dev/paperless
helm template paperless ./charts/paperless -f values.yaml --namespace paperless --skip-tests > helm-manifest.yaml
```

Image-Pin nur in `values.yaml` (`image.tag`). Chart-Doku: [`charts/paperless/README.md`](charts/paperless/README.md). BookStack: **Paperless → Helm und GitOps**. Auto-Update: Forgejo `dev/paperless-erechnung` Workflow `update.yml` (Secrets `FORGEJO_TOKEN`, `MINILAB_PUSH_TOKEN`).

## Prerequisites

1. Host paths on `nxk3-w01` (uid/gid `1000`): Infra_LAB `ansible-playbook site.yaml --tags prereq --limit nxk3-w01` — or manual `mkdir`/`chown` for `/var/lib/paperless-{data,media,export}`. Details: BookStack **Paperless → Deploy & Verify**.
2. un10 HPScan NFS ACL includes k3s node IPs.
3. LAN DNS `paperless.stadthagen.dev` → `192.168.0.215`.
4. NFS dir `192.168.0.25:/infra01/paperless-backups` exists.
5. Mailbox `paperless@stadthagen.dev` on `mail.henrystadthagen.de` + `PAPERLESS_IMAP_PASSWORD` set.

## Verify

```bash
kubectl -n argocd get application paperless redis
kubectl -n paperless get pods,hpa,ingressroute,pvc,job
kubectl -n redis exec deploy/redis -- valkey-cli ping
kubectl -n paperless get secret paperless-imap
kubectl -n paperless get pods -o wide | rg 'paperless-|paperless-worker'
```

OIDC login via LAN; drop a scan into HPScan → consume. IMAP: send a PDF to `paperless@stadthagen.dev` → Settings → Mail shows account/rule; document gets tag `inbox` (~10 min poll).

**E-Rechnung parsers** (after image switch):

```bash
kubectl -n paperless get secret registry-pull
kubectl -n paperless logs deploy/paperless | rg -i "Loaded third-party parser"
kubectl -n paperless exec deploy/paperless -- fop -version
kubectl -n paperless exec deploy/paperless -- python -c 'import paperless_ngx_erechnung'
```

Expect `XRechnung` / `ZUGFeRD` in logs. Ingest an XRechnung XML and a ZUGFeRD PDF to confirm metadata + archive PDF.

**Gotenberg / Tika smoke** (CronJob `paperless-gt-smoke`, every 6h): LibreOffice convert → PDF → Tika text extract; then a throwaway **TEST XRechnung** and **TEST ZUGFeRD** (uploaded, checked, deleted from the trash). The smoke checklist lists `xrechnung-test` and `zugferd-test` as separate rows. Then system status (workloads, CNPG, PVC, health, backups), **Paperless API** (Secret `paperless-gt-smoke` / `api-token`), app **version** + image, and optional **Trivy** VulnerabilityReports (`TRIVY_REPORT=1` default). Report language: `REPORT_LANG=de|en` (default `de`). PDF mailed to `paperless@stadthagen.dev` (Subject `SMOKE=… SYS=… TRIVY=…`, optional `[FAIL-PDF]`). After bumping `gotenberg.image` / `tika.image` in `values.yaml` and regenerating `helm-manifest.yaml`, run manually:

```bash
# Token: Paperless UI → Profile → Auth tokens → secret paperless-gt-smoke/api-token
kubectl -n paperless create job --from=cronjob/paperless-gt-smoke paperless-gt-smoke-manual-$(date +%s)
kubectl -n paperless logs -f job/paperless-gt-smoke-manual-…
# Expect: verdict SMOKE=PASS SYS=… TRIVY=… version=…; PDF generated; mail sent …
```

BookStack: **Paperless → Gotenberg & Tika Smoke**.

If pods stuck in `Init` with `FailedMount` / path does not exist: create the three host dirs on `nxk3-w01`, then delete the pods (see BookStack Deploy & Verify).

## Backup

CronJob `paperless-backup-cron` (05:00 UTC): `document_exporter -z` im Web-Pod → ZIP + `.meta` (Image-Tag) auf NFS `paperless-backups`, Retention 7. Dieselben zwei Dateien gehen alle 48 Stunden nach RustFS (`http://192.168.0.107:9000`, Bucket `paperless-backups`, Secret `paperless-backup-s3`). Der Bucket hat Versionierung, ein hartes Kontingent von 100 GiB und die Lifecycle `paperless-beleg-9y` (3294 Tage, auch für ältere Versionen). Ein volles Kontingent macht den fälligen Lauf rot. Versionierung ist kein WORM. CNPG `paperless-pg-snapshot` alle 6h (DB-only). Manuell: `kubectl -n paperless create job --from=cronjob/paperless-backup-cron …`.

## Restore

ConfigMap `paperless-restore`: `enabled=true`, `archive=latest|<zip>`, `force=true` bei nicht-leerer Instanz → PostSync Job skaliert Web/Worker auf 0, startet `paperless-restore-import` (RWO erst dann), danach Web + `document_importer`, Worker zurück. Skip (`enabled!=true`) mounted keine Longhorn-RWO-Volumes. Danach sofort `enabled=false` in Git. **API-Tokens neu.** Pflicht-Checkliste V1–V14: BookStack **Paperless → Backup & Restore**.

Fehlt die NFS-Freigabe, das Zip aus `s3://paperless-backups/` holen und über dasselbe ConfigMap-Tor einspielen. Kein automatisches Zurückspielen aus S3.

ADR: [`docs/adr/0026-paperless-ngx.md`](../../docs/adr/0026-paperless-ngx.md) · [`0015-backup-restore-cronjobs.md`](../../docs/adr/0015-backup-restore-cronjobs.md) · [`0042-paperless-rustfs-backup.md`](../../docs/adr/0042-paperless-rustfs-backup.md).

## Trivy residuals (accepted until upstream)

Pin helpers to `git.stadthagen.dev/ops/k8s-toolbox:1.0.2` (DB jobs) or `:1.0.2-slim` (kubectl-only). App image is custom `paperless-erechnung` (JRE/FOP layers may add findings — rebuild after upstream base bumps; do not ad-hoc patch in-cluster):

- `paperless-erechnung:1.0.1` (base `paperless-ngx:3.6.3`) — re-check VulnerabilityReports after base/plugin bump
- `gotenberg/gotenberg:9.17.1` — wait for upstream Chromium bumps if HIGH remains
- CNPG `18.6-202610190957` — newest dated bookworm tag at pin time
- `k8s-toolbox:1.0.2` still ships kubectl **v1.37.1** (same Go `stdlib`/`x/net` as 1.0.0); further Go hygiene = Forgejo kubectl bump, not a SemVer-only retarget
