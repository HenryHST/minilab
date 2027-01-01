# BookStack Import-Checkliste (Phase 2)

Nach erfolgreichem Deploy von `bookstack` und Authentik-OIDC-Login als Admin:

## 1. Shelves & Bücher anlegen

1. Shelf **Plattform** → Buch **Minilab** (weitere Plattform-Bücher inkl. `cheat-sheets`, `wud`, `vaultwarden` kommen per Auto-Import aus `books/*/`)
2. Shelf **Anleitungen** → Bücher:
   - **Erste Schritte am Homelab**
   - **Zugang & Passwörter**
   - **Status & Störungen**
   - **Home Assistant** (Step-by-Step)

## 2. Seitenvorlagen

Settings → Page Templates → aus [`templates/`](templates/) übernehmen (HTML/Markdown in BookStack-Editor einfügen und als Template speichern):

- `vorlage-runbook.md` — Ops-Runbook
- `vorlage-anleitung-nicht-it.md` — Step-by-Step für Nicht-IT
- `vorlage-adr-kurz.md` — ADR-Kurzfassung für BookStack

Optional: Default-Template pro Buch setzen.

## 3. Minilab-Inhalt übernehmen

Reihenfolge im Buch **Minilab** (Kapitel = Markdown-Dateien unter `books/minilab/`):

1. Übersicht & Links
2. Apps & Hosts
3. Sync Waves & GitOps
4. Authentik / SSO
5. Backup & Restore
6. Troubleshooting
7. Error-Pages (falls vorhanden)
8. kubeconfig-user (falls vorhanden)
9. Homepage (Robot-Heads, Badges) — `09-homepage-robot-heads.md`
10. Labels & Annotations — `10-metadata-conventions.md`
11. Incident 2026-12-31 Homepage arm64-Digest — `11-incident-2026-12-31-homepage-arm64-digest.md`
12. Homepage Multi-Arch — `12-homepage-multiarch.md`

Quellen: Root-`README.md`, `docs/adr/*`, App-READMEs. Kurz halten; auf Git verlinken wo Details nötig sind.

## 4. Nicht-IT-Anleitungen

Kapitel aus `books/anleitungen/` übernehmen (einfache Sprache, nummerierte Schritte, Screenshots später ergänzen).

## 4a. Vaultwarden

Buch **Vaultwarden** — Reihenfolge aus `books/vaultwarden/` (aktuell **v1.3.0**):

1. Übersicht
2. Hosts & DOMAIN
3. OIDC mit Authentik
4. Secrets
5. Helm / GitOps
6. Pangolin Publish
7. Netzwerk & Ingress
8. Backup & Restore
9. SMTP / Emergency
10. Betrieb
11. Quellen
12. Incident 2026-11-04 ImagePull-Kaskade (Kurz; Detail: Infra_LAB Authentik 13)

URL (kanonisch): `https://vw-ext.stadthagen.dev` · Manifeste: `apps/dev/vaultwarden/`.

## 4b. Paperless

Buch **Paperless** — Reihenfolge aus `books/paperless/` (aktuell **v1.11.0**):

1. Übersicht
2. Deploy & Verify
3. Quellen
4. OIDC-Gruppen
5. Gotenberg & Tika Smoke
6. Trivy & CVE-Hygiene
7. Backup & Restore (`document_exporter` / `document_importer` + CNPG-Snapshot; Restore-Verifikation V1–V14)
8. Incident 2026-10-26 Redis→Valkey (FailedAttachVolume + RDB v15; Archify) + Appendix 2026-10-28 ephemeral emptyDir

Manifeste: `apps/dev/paperless/`. LAN: `https://paperless.stadthagen.dev`.

## 4c. BookStack (Wiki-App)

Buch **BookStack** — Reihenfolge aus `books/bookstack/`:

1. Übersicht
2. PDF-Export Fehleranalyse (Incident 2026-10-17)
3. OIDC-Login Fehleranalyse (Incidents 2026-10-19 / 2026-10-23; Relink-Job)
4. Quellen

Manifeste: `apps/dev/bookstack/`.

## 4d. Home Assistant

Buch **Home Assistant** — Reihenfolge aus `books/home-assistant/`:

1. Voraussetzungen
2. Überblick
3. Anmelden & App
4. Übersicht lesen
5. Lichter & Schalter
6. Klima & Heizung
7. Szenen & Automationen
8. Zigbee
9. Matter
10. Homematic
11. Bluetooth
12. Wenn etwas nicht klappt
13. Systemübersicht (Alltagsgeräte, Zigbee, Homematic, Matter)
14. Dashboard Home (Tabs & Screenshots)
15. Geräteübersicht (Index + TOC; Ohne Raum / Statistik)
16.–25. Zimmerseiten (Wohnzimmer … Serverschrank)

URL der Instanz: `https://ha02.stadthagen.dev`  
Ops-Doku (Admin): [`../home-assistant/ha02.md`](../home-assistant/ha02.md)


Nach dem Import: Buch in BookStack **beobachten (Watch)**, damit Nutzer bei Seitenänderungen eine E-Mail bekommen. Git-seitige Mails: siehe [`books/home-assistant/BENACHRICHTIGUNGEN.md`](books/home-assistant/BENACHRICHTIGUNGEN.md).

## 4e. Newt

Buch **Newt** — Reihenfolge aus `books/newt/` (**v1.0.0**):

1. Übersicht
2. Deploy & Verify
3. Trivy ConfigAudit (SecurityContext; `AVD-KSV-0125` akzeptiert)
4. Quellen

Manifeste: `apps/ops/newt/`. Argo App `newt` (Wave 0).

## 4f. Silo

Der Betrieb liegt in minilab_b. Der BookStack-Import dieser Kapitel kommt aus [`docs/bookstack/books/silo`](https://github.com/HenryHST/minilab_b/tree/main/docs/bookstack/books/silo) (**v2.0.1**), Source `minilab-b-docs`:

1. Übersicht & Abgrenzung
2. Architektur & Laufzeit
3. Ownership
4. Day-0 Deploy
5. Secrets
6. OIDC mit Authentik
7. Storage & Libraries
8. Plugins & Provisioning
9. Requests mit Sonarr / Radarr
10. Live-TV GitOps
11. Live-TV Betrieb
12. Abs-compat & Clients
13. Backup & Restore
14. Observability
15. Day-2 Betrieb
16. Troubleshooting
17. Quellen

Manifeste: minilab_b `apps/fun/silo`. Argo ApplicationSet `fun`. Dieses Repo hat unter `books/silo/` nur den Hinweis. Gateway und Gatus bleiben hier. IdP-Kurzform: Infra_LAB Authentik Runtime Kap. Integrate Silo. Diagramm-PNGs liegen unter minilab_b `docs/diagrams/silo/exports/`; der Importer lädt relative Bilder unter `docs/` in die Galerie. PAT `GIT_TOKEN` braucht `contents:read` auf minilab_b.

## 4g. Overlook

Buch **Overlook** — Reihenfolge aus `books/overlook/` (**v1.0.0**):

1. Übersicht
2. Deploy & Verify
3. Config
4. Quellen

Manifeste: `apps/monitoring/overlook/`. Argo Application `overlook` (ApplicationSet `monitoring`, Wave 3). LAN `https://overlook.stadthagen.dev`, kein SSO, kein Pangolin.

## 4h. Audiobookshelf

Der Betrieb liegt in minilab_b. Der BookStack-Import dieser Kapitel kommt aus [`docs/bookstack/books/audiobookshelf`](https://github.com/HenryHST/minilab_b/tree/main/docs/bookstack/books/audiobookshelf) (**v1.2.0**), Source `minilab-b-docs`: Übersicht, Deploy & Verify, Quellen. Dieselbe Source importiert auch Sonarr und Radarr aus minilab_b.

Manifeste: minilab_b `apps/fun/audiobookshelf`. Argo ApplicationSet `fun`. Dieses Repo hat unter `books/audiobookshelf/` nur den Hinweis. Gateway, Gatus, Overlook und die Homepage-Kachel bleiben hier. Secrets und die Authentik-App bleiben in Infra_LAB.

## 4i. Lidarr

Der Betrieb liegt in minilab_b. Der BookStack-Import dieser Kapitel kommt aus [`docs/bookstack/books/lidarr`](https://github.com/HenryHST/minilab_b/tree/main/docs/bookstack/books/lidarr) (**v1.2.0**), Source `minilab-b-docs`: Übersicht, Architektur, Ownership, Day-0, Secrets, Auth, Storage, Chart/GitOps, Downloader, Checks, Quellen.

Manifeste: minilab_b `apps/fun/lidarr`. Argo ApplicationSet `fun`. Dieses Repo hat unter `books/lidarr/` nur den Hinweis. Gateway, Gatus und die Day-0 Outposts bleiben hier. Secrets und DNS bleiben in Infra_LAB.

## 4j. Prowlarr

Der Betrieb liegt in minilab_b. Der BookStack-Import dieser Kapitel kommt aus [`docs/bookstack/books/prowlarr`](https://github.com/HenryHST/minilab_b/tree/main/docs/bookstack/books/prowlarr) (**v1.0.0**), Source `minilab-b-docs`: Übersicht, Architektur, Ownership, Day-0, Secrets, Auth, Storage, Chart/GitOps, App-Sync, Checks, Quellen.

Manifeste: minilab_b `apps/fun/prowlarr`. Argo ApplicationSet `fun`. Dieses Repo hat unter `books/prowlarr/` nur den Hinweis. Gateway, Gatus und die Day-0 Outposts bleiben hier. Secrets und DNS bleiben in Infra_LAB.

## 5. Automatischer Import (empfohlen)

Cluster-CronJob / PostSync in [`apps/dev/bookstack/`](../../apps/dev/bookstack/) synct Git-Sources (Infra_LAB + minilab + minilab_b) per REST Upsert + SemVer-Gate. Script: [`scripts/bookstack-import/import_books.py`](../../scripts/bookstack-import/import_books.py). Pro Ordner: `meta.yaml` (`book`, `shelf`, optional `mode: files_as_books`).

### Einmalig: SecretSpec (Infra_LAB) — User/Rolle/Token auto

1. `secretspec set BOOKSTACK_API_TOKEN_ID` / `BOOKSTACK_API_TOKEN_SECRET` (je ≥16 Zeichen).
2. `ansible-playbook site.yaml --tags secrets` → Secret `bookstack/bookstack-import`.
3. PostSync/CronJob legt Rolle **GitOps Import**, User `gitops-import@localhost` und Token `docs-import` automatisch an (kein UI).

Details: Infra_LAB [`docs/bookstack/IMPORT.md`](https://github.com/HenryHST/Infra_LAB/blob/main/docs/bookstack/IMPORT.md).

### Starten

- CronJob `bookstack-docs-import` (alle 6 h) + PostSync `bookstack-docs-import-bootstrap`
- Manuell: `kubectl -n bookstack create job --from=cronjob/bookstack-docs-import docs-import-manual`
- Sources: ConfigMap `bookstack-import-sources` (`docs-import-configmap.yaml`)

Lokal:

```bash
export BOOKSTACK_URL=https://book.stadthagen.dev BOOKSTACK_TOKEN_ID=… BOOKSTACK_TOKEN_SECRET=…
pip install -r scripts/bookstack-import/requirements.txt
python3 scripts/bookstack-import/import_books.py --books-dir docs/bookstack/books --dry-run
```

Manueller Copy-Paste (Abschnitte 1–4) bleibt Fallback.

## 6. Theme Modules (optional)

Siehe `apps/dev/bookstack/README.md` und ADR-0017.
