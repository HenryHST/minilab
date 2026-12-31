---
title: Incident 2026-12-31 Homepage arm64-Digest
book: Minilab
book_version: "1.9.0"
chapter: incident-2026-12-31-homepage-arm64-digest
chapter_version: "1.1.0"
updated: "2026-12-31"
---

# Incident 2026-12-31: Homepage CrashLoop — arm64-Digest auf amd64

> **Buch** v1.9.0 · **Kapitel** v1.1.0 · Stand: 2026-12-31

Fehleranalyse: Argo-App **`web`** war Synced, Health **Progressing**. Pod `homepage/web` crashte sofort mit `exec /usr/local/bin/docker-entrypoint.sh: exec format error`. Ursache war der Image-Pin in [`apps/dev/web/deployment.yaml`](../../../../apps/dev/web/deployment.yaml): Commit `a3f4c237` setzte den **linux/arm64**-Digest von Homepage **v2.11.0**, während das Deployment per `nodeSelector` auf **amd64** bleibt.

Verwandt: [Homepage](09-homepage-robot-heads.md) · [Troubleshooting](06-troubleshooting.md) · Manifest `apps/dev/web/deployment.yaml`.

## Überblick

| | |
|--|--|
| **Symptom** | `web.stadthagen.dev` down; Pod `Error` / `CrashLoopBackOff`; Argo `web` Progressing |
| **Log** | `exec /usr/local/bin/docker-entrypoint.sh: exec format error` · Exit **255** |
| **Ort** | Namespace `homepage` · Node `talos-w04` (`kubernetes.io/arch=amd64`) |
| **Root Cause** | Digest-Pin `sha256:cf097e47…` = linux/arm64 von `ghcr.io/gethomepage/homepage:v2.11.0` |
| **Impact** | Homepage ohne Ready-Replica; Dashboard HTTP nicht bedienbar |
| **Fix** | Pin zurück auf linux/amd64 `sha256:c9971307…` (minilab `bb344302`) |
| **Verify** | Pod `1/1 Running` · Argo Healthy · `https://web.stadthagen.dev/` **200** · Next.js `Ready` |

## Fehlerkette

```mermaid
flowchart TD
  MAC["Workstation arm64"] --> PIN["Digest ohne --platform linux/amd64"]
  PIN --> GIT["a3f4c237 pinnt cf097e47 arm64"]
  GIT --> ARGO["Argo sync web"]
  ARGO --> SEL["nodeSelector amd64"]
  SEL --> NODE["talos-w04 amd64"]
  NODE --> PULL["Pull arm64 image"]
  PULL --> EXEC["exec docker-entrypoint.sh"]
  EXEC --> ERR["exec format error · Exit 255"]
```

## Hypothesen (Laufzeit)

| ID | Hypothese | Urteil | Evidence |
|----|-----------|--------|----------|
| H1 | Falscher Plattform-Digest (arm64 auf amd64) | **bestätigt** | Pod auf `talos-w04` amd64; Image-Config des Pins: `architecture=arm64`; vorheriger Pin `c9971307…` = `amd64` |
| H2 | containerd zog trotz Digest die falsche Index-Plattform | **verworfen** | Pin ist ein OCI Image Manifest, kein Index; `imageID` = gewünschter Digest |
| H3 | Kaputter Entrypoint / Shebang / CRLF | **verworfen** | Gleicher Entrypoint `docker-entrypoint.sh` lief mit dem amd64-Digest; Crash-Text ist das CPU-Format-Signal |
| H4 | Alter Image-Cache auf dem Node | **verworfen** | `status.containerStatuses[].imageID` = `ghcr.io/gethomepage/homepage@sha256:cf097e47…` |
| H5 | Digest auf der arm64-Workstation aufgelöst | **bestätigt** | `uname -m` = `arm64`; `crane digest` ohne `--platform` folgt der lokalen Architektur; Kommentar im Manifest behauptete weiter `linux/amd64` |

## Laufzeitbelege

### Cluster vor dem Fix

```text
Application web: Synced / Progressing · revision a3f4c237
deploy/web image: ghcr.io/gethomepage/homepage@sha256:cf097e475f3a44ac3b03ae5486a966c8275065cdc4de58a6b9a62ae54bb41304
nodeSelector: kubernetes.io/arch=amd64
pod web-… auf talos-w04 · Ready=false · Exit 255
Log: exec /usr/local/bin/docker-entrypoint.sh: exec format error
```

### Registry v2.11.0

```text
crane digest --platform linux/amd64 ghcr.io/gethomepage/homepage:v2.11.0
# sha256:c9971307e471765dcab92e25358c9c0842abda442d8e03ff43d00d0eb03b1873

crane digest --platform linux/arm64 ghcr.io/gethomepage/homepage:v2.11.0
# sha256:cf097e475f3a44ac3b03ae5486a966c8275065cdc4de58a6b9a62ae54bb41304
```

Index `v2.11.0` / `latest`:

| Plattform | Digest |
|-----------|--------|
| linux/amd64 | `sha256:c9971307e471765dcab92e25358c9c0842abda442d8e03ff43d00d0eb03b1873` |
| linux/arm64 | `sha256:cf097e475f3a44ac3b03ae5486a966c8275065cdc4de58a6b9a62ae54bb41304` |

Image-Config des gesetzten Pins: `architecture=arm64`, Entrypoint `docker-entrypoint.sh`, Cmd `node server.js`.

### Git

`a3f4c237` ersetzte den amd64-Digest durch den arm64-Digest. Der Kommentar blieb `# v2.11.0 linux/amd64`.

### Live-Gegenprobe

`kubectl -n homepage set image` auf den amd64-Digest: Pod `1/1`, Logs `Next.js 16.4.5` / `Ready in 0ms`. Argo `selfHeal` stellte danach den Git-Stand `a3f4c237` wieder her — Crash kehrte zurück. Dauerhafter Fix erst nach Push von `bb344302`.

## Remediation

1. Digest **nur** für `linux/amd64` auflösen:

```bash
crane digest --platform linux/amd64 ghcr.io/gethomepage/homepage:v2.11.0
# sha256:c9971307e471765dcab92e25358c9c0842abda442d8e03ff43d00d0eb03b1873
```

2. Pin in `apps/dev/web/deployment.yaml` setzen, committen, nach `main` pushen. Argo App `web` synct selbst (`automated` + `selfHeal`).

3. Cluster-only `kubectl set image` hält nicht: Application `web` hat `selfHeal: true`.

### Verify

```bash
kubectl -n argocd get application web
# Synced Healthy · revision bb344302…

kubectl -n homepage get pods -l app=web -o wide
# 1/1 Running · Node mit kubernetes.io/arch=amd64

kubectl -n homepage logs deploy/web -c web --tail=10
# Next.js … Ready

curl -sk -o /dev/null -w '%{http_code}\n' https://web.stadthagen.dev/
# 200
```

Stand nach Fix: Pod `web-6f8575dfd5-kngk5` auf `talos-w04`, Image `sha256:c9971307…`, HTTP 200.

## Digest-Pin Regeln für Homepage

Stand nach [ADR-0046](../../../adr/0046-homepage-multiarch.md) / [Homepage Multi-Arch](12-homepage-multiarch.md):

- Image bleibt **digest-only**. Tag+Digest hat auf Talos schon den Multi-Arch-Index falsch getroffen (`exec format error`).
- Pin ist der **Index-Digest**: `crane digest ghcr.io/gethomepage/homepage:vX.Y.Z`, Media-Type `application/vnd.oci.image.index.v1+json`.
- Kein `nodeSelector` auf `kubernetes.io/arch`.
- Ein Plattform-Digest (`--platform linux/amd64` oder `--platform linux/arm64`) darf nicht allein stehen, sobald der Pod auf beiden Architekturen landen kann.

Zum Zeitpunkt dieses Incidents galt noch der amd64-Einzeldigest plus `nodeSelector`. Die Ursache bleibt: arm64-Manifest auf amd64-Node.

## Was hier nicht der erste Schritt ist

- Node-Selector entfernen, solange der Pin ein Einzelplattform-Digest ist
- Nur den Pod löschen oder Argo erneut syncen, solange `main` den arm64-Digest trägt
- Homepage-ConfigMaps oder Robot-Vendor verdächtigen: Init-Container `copy-config` und `k8tz` liefen, der Crash sitzt im Container `web` beim Entrypoint

## Quellen

- Manifest: [`apps/dev/web/deployment.yaml`](../../../../apps/dev/web/deployment.yaml)
- Fix-Commit: `bb344302` · `fix(web): restore homepage linux/amd64 image digest`
- Fehlerhafter Pin: `a3f4c237` · `fix(deployment): update homepage image digest to latest version`
- Homepage-Betrieb: [09-homepage-robot-heads.md](09-homepage-robot-heads.md)
- Aktueller Multi-Arch-Stand: [12-homepage-multiarch.md](12-homepage-multiarch.md) · [ADR-0046](../../../adr/0046-homepage-multiarch.md)
