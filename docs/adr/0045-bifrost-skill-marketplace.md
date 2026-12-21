# ADR-0045: Bifrost Skill-Marketplace auf LAN

- **Status:** Accepted
- **Datum:** 2026-12-21
- **Kontext:** `apps/ki/bifrost/`, `apps/ki/bifrost-skills/`, Forgejo `dev/bifrost-skills`

## Kontext

[ADR-0044](0044-applicationset-ki.md) hielt Marketplace-Serving aus, weil `maximhq/bifrost:v2.9.2` kein `git` hat und die LAN-HTTPRoute `/` Marketplace-Pfade mit ausliefern würde. Skills lagen nur als Git-Quelle. Bifrost speichert Skills in der SQLite-PVC und klont kein Git-Repo.

## Entscheidung

- Git-Quelle bleibt `apps/ki/bifrost-skills`, privater Spiegel `git.stadthagen.dev/dev/bifrost-skills`. Kein ApplicationSet-Eintrag.
- Inhalt: `minilab-bifrost`, Cursor-User-Skills, persönliche Skills aus `~/.agents/skills`, plus vendored Snapshot von `github.com/mtrense/skills` (MIT, Pin in `UPSTREAM`).
- CronJob `bifrost-skills-sync` in Namespace `bifrost` klont Forgejo mit Read-Token `bifrost-skills-git` und schreibt Skills per Admin-API. Virtual Keys bleiben außen vor.
- Image `git.stadthagen.dev/dev/bifrost:v2.9.2-git` ist das Upstream-Image plus `git`. Helm zieht mit `registry-pull`.
- `skillsExternalClientUrl` ist `https://bifrost.stadthagen.dev`. Marketplace nur LAN. `bifrost-ext` bekommt keine eigene Marketplace-URL.
- Marketplace-Downloads sind in Bifrost ohne Dashboard-Login erreichbar. Wer den LAN-Host erreicht, kann Skills laden.

## Konsequenzen

- SecretSpec `BIFROST_SKILLS_FORGEJO_TOKEN` vor dem ersten Sync-Job. Talos `--tags secrets`. k3s bleibt Standby.
- Nach dem Rollout einmal **Register as Marketplace** im Dashboard.
- Skill-Updates: Git nach minilab, Forgejo-Spiegel Minute 40, Bifrost-Sync Minute 50.
- `/metrics` bleibt auf der LAN-HTTPRoute ohne Backend.
