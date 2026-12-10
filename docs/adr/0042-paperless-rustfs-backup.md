# ADR-0042: Paperless-ZIP alle zwei Tage nach RustFS

- **Status:** Accepted
- **Datum:** 2026-12-10
- **Kontext:** `apps/dev/paperless/backup-cronjob.yaml`, Folge von [ADR-0026](0026-paperless-ngx.md), [ADR-0035](0035-paperless-cnpg.md) und [ADR-0015](0015-backup-restore-cronjobs.md)

## Kontext

Strategie C sichert Paperless als `document_exporter`-ZIP auf NFS (`192.168.0.25:/infra01/paperless-backups`, sieben Dateien). Die Netzfreigabe ist die kurze Arbeitskopie. RustFS auf pi7cl (`http://192.168.0.107:9000`) ist bereits das S3-Ziel für Longhorn, Authentik und Forgejo. Die Console `https://rustfs.stadthagen.dev` ist Port 9001 und nicht die S3-API.

## Entscheidung

- Bucket **`paperless-backups`**, angelegt von der RustFS-Rolle im k3s-Playbook. Andere Buckets bleiben ohne diese Versionierung, ohne dieses Kontingent und ohne diese Lifecycle.
- Versionierung `Enabled`. Das ist kein WORM-Speicher. Der Root-Schlüssel kann Versionen vor der Frist löschen.
- Hartes Kontingent **100 GiB** (`107374182400` Byte) über `PUT /rustfs/admin/v3/quota/paperless-backups`.
- Lifecycle `paperless-beleg-9y`: aktuelle Objekte und ältere Versionen mit Präfix `paperless-` nach **3294 Tagen** (neun mal 366). Eine zweite Regel räumt Löschmarkierungen auf. 3294 Tage decken acht Jahre für Buchungsbelege ab dem Jahresende. Die zehn Jahre für Bücher erfüllt dieses Bucket nicht.
- Secret `paperless-backup-s3` im Namespace `paperless`, in beiden Secret-Katalogen (Talos und k3s), Schlüssel aus `RUSTFS_ACCESS_KEY` / `RUSTFS_SECRET_KEY`. Der Cluster ist Talos. Ausgerollt wird das Secret mit dem Talos-Playbook `--tags secrets`. Keine Schlüssel in Git.
- CronJob `paperless-backup-cron` bleibt `0 5 * * *`. Jede Nacht ZIP und `.meta` auf NFS, Retention 7. Dieselben Dateien gehen nach RustFS, wenn das neueste ZIP im Bucket fehlt oder mindestens 48 Stunden alt ist. Der Lauf setzt weder Quota noch Lifecycle und ruft kein `s3 rm`.
- Ein fälliger Upload, der scheitert, oder eine unlesbare Objektliste, macht den Job rot. Eine Nacht ohne Upload, weil das letzte ZIP jünger als 48 Stunden ist, endet mit `Done.`
- Wiederherstellung bleibt das ConfigMap-Tor. Fehlt die Freigabe, wird das ZIP aus dem Bucket geholt und über denselben Weg eingespielt. Kein automatisches Zurückspielen aus S3. Kein zweiter `document_exporter`.
- CNPG `paperless-pg-snapshot` bleibt auf Longhorn.

## Konsequenzen

- Rund 170 MB alle zwei Tage füllen 100 GiB nach etwa 3,3 Jahren. Danach wird der fällige Lauf rot. Die schon liegenden Objekte bleiben bis zur Lifecycle.
- Vergrößern des Kontingents ist derselbe Admin-Aufruf mit einem höheren Bytewert, danach `--tags rustfs --limit pi7cl`. Der nächtliche Job dreht die Grenze nicht zurück.
- Die Audit-Spur von RustFS nach Loki bleibt der Nachweis der API-Aufrufe.
- Das Heft der Verfahrensdokumentation (Infra_LAB, Fassung 1.2.1) nennt diese Kopie. Ein Heft, das nur die Netzfreigabe beschreibt, passt nicht mehr zur Wirklichkeit.
