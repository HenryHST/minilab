---
title: Homepage Multi-Arch
book: Minilab
book_version: "1.9.0"
chapter: homepage-multiarch
chapter_version: "1.0.0"
updated: "2026-12-31"
---

# Homepage Multi-Arch

> **Buch** v1.9.0 · **Kapitel** v1.0.0 · Stand: 2026-12-31

Homepage läuft auf amd64-Workern und den Raspberry-Pi-Talos-Workern. Entscheidung: [ADR-0046](../../../adr/0046-homepage-multiarch.md). Betrieb der App: [Homepage](09-homepage-robot-heads.md). Der frühere Crash mit einem Plattform-Digest: [Incident 2026-12-31](11-incident-2026-12-31-homepage-arm64-digest.md).

## ADR-0046: Homepage auf amd64- und Pi-Workern

- **Status:** Accepted
- **Datum:** 2026-12-31

### In einem Satz

Homepage darf auf den x86-Workern und den Pis laufen, weil das Deployment den Multi-Arch-Index pinnt und keinen Architektur-Selector mehr setzt.

### Warum

Das Image lag nur als linux/amd64-Digest vor, plus `nodeSelector: kubernetes.io/arch: amd64`. Die Pis `pi1cl`, `pi2cl` und `pi4cl` blieben außen vor. Ein einzelner arm64-Digest auf einem amd64-Node endet mit `exec format error`.

### Was gilt

- Pin ist der Index-Digest von `ghcr.io/gethomepage/homepage`, digest-only.
- Kein `nodeSelector` auf `kubernetes.io/arch`.
- Kubelet wählt aus dem Index das Manifest zur Node-Architektur.
- Weder der amd64- noch der arm64-Einzeldigest darf allein stehen, solange der Pod auf beiden Architekturen landen kann.

### Was Sie beachten müssen

Nach einem Reschedule kann der Pod auf einem Pi liegen. `exec format error` heißt weiter: falscher Pin oder Tag+Digest, nicht die Homepage-ConfigMaps.

### Weiterlesen

- Git: `docs/adr/0046-homepage-multiarch.md`

## Pin

`v2.11.0` ist ein OCI-Index:

| | Digest |
|--|--|
| Index | `sha256:4a82cc6e2cd63d709039a9ea8827274751a1bb04575ef354b8f7295c1d5403b3` |
| linux/amd64 | `sha256:c9971307e471765dcab92e25358c9c0842abda442d8e03ff43d00d0eb03b1873` |
| linux/arm64 | `sha256:cf097e475f3a44ac3b03ae5486a966c8275065cdc4de58a6b9a62ae54bb41304` |

```bash
crane digest ghcr.io/gethomepage/homepage:v2.11.0
# sha256:4a82cc6e2cd63d709039a9ea8827274751a1bb04575ef354b8f7295c1d5403b3

crane manifest ghcr.io/gethomepage/homepage:v2.11.0 | jq -r .mediaType
# application/vnd.oci.image.index.v1+json
```

Ein Plattform-Manifest (`application/vnd.oci.image.manifest.v1+json`) darf nicht gepinnt werden. Tag+Digest (`v2.11.0@sha256:…`) bleibt unzulässig.

Manifest: [`apps/dev/web/deployment.yaml`](../../../../apps/dev/web/deployment.yaml). Init-Container `busybox:1.36` ist bereits multi-arch. Replicas bleiben 1.

## Verify

```bash
kubectl -n argocd get application web
# Synced Healthy

kubectl -n homepage get pods -l app=web -o wide
# 1/1 Running · Node amd64 oder arm64

kubectl -n homepage get pod -l app=web -o jsonpath='{.items[0].status.containerStatuses[?(@.name=="web")].imageID}{"\n"}'
# Digest gehört zum Index; Architektur muss zur Node-Architektur passen

curl -sk -o /dev/null -w '%{http_code}\n' https://web.stadthagen.dev/
# 200
```
