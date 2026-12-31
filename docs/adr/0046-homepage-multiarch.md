# ADR-0046: Homepage auf amd64- und Pi-Workern

- **Status:** Accepted
- **Datum:** 2026-12-31
- **Kontext:** `apps/dev/web/`

## Kontext

Homepage (`ghcr.io/gethomepage/homepage`) lief nur auf amd64-Workern. Das Deployment pinnte den linux/amd64-Digest von v2.11.0 und setzte `nodeSelector: kubernetes.io/arch: amd64`. Die Raspberry-Pi-Talos-Worker `pi1cl`, `pi2cl` und `pi4cl` blieben ungenutzt.

Upstream veröffentlicht v2.11.0 als OCI-Index mit linux/amd64 und linux/arm64. Ein Plattform-Digest allein reicht für gemischte Nodes nicht: der [Incident 2026-12-31](../bookstack/books/minilab/11-incident-2026-12-31-homepage-arm64-digest.md) zeigte `exec format error`, als der arm64-Digest auf einem amd64-Node landete. Tag+Digest hat auf Talos schon den Index falsch aufgelöst.

## Entscheidung

- Homepage darf auf amd64-Workern und den Pi-Workern `pi1cl` / `pi2cl` / `pi4cl` laufen.
- Pin ist der Multi-Arch-**Index-Digest**, digest-only, kein `tag@digest`.
- Kein `nodeSelector` auf `kubernetes.io/arch`.
- Ein Plattform-Digest bleibt falsch, sobald der Pod auf der anderen Architektur landen kann.
- Kubelet wählt aus dem Index das Manifest zur Node-Architektur. Muster wie der Mosquitto-Exporter.

Aktueller Pin v2.11.0:

| | Digest |
|--|--|
| Index | `sha256:4a82cc6e2cd63d709039a9ea8827274751a1bb04575ef354b8f7295c1d5403b3` |
| linux/amd64 | `sha256:c9971307e471765dcab92e25358c9c0842abda442d8e03ff43d00d0eb03b1873` |
| linux/arm64 | `sha256:cf097e475f3a44ac3b03ae5486a966c8275065cdc4de58a6b9a62ae54bb41304` |

Auflösen mit `crane digest ghcr.io/gethomepage/homepage:vX.Y.Z`. Media-Type muss `application/vnd.oci.image.index.v1+json` sein. Ein Plattform-Manifest (`application/vnd.oci.image.manifest.v1+json`) darf nicht gepinnt werden.

## Konsequenzen

- Pin-Befehl wechselt von `crane digest --platform linux/amd64` auf `crane digest` plus Media-Type-Prüfung.
- Replicas bleiben 1. Nach einem Reschedule kann Homepage auf einem Pi laufen.
- Der Init-Container `busybox:1.36` ist bereits multi-arch.
- BookStack: [Homepage Multi-Arch](../bookstack/books/minilab/12-homepage-multiarch.md), Betrieb weiter in [Homepage](../bookstack/books/minilab/09-homepage-robot-heads.md).
