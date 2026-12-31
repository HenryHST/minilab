# Bifrost image with git

Lab overlay of `maximhq/bifrost:v2.10.0`. Adds `git` so Claude Code and Codex marketplace routes can register.

- Image: `git.stadthagen.dev/dev/bifrost:v2.10.0-git` (mirror `registry.stadthagen.dev/dev/bifrost`)
- Forgejo repo: https://git.stadthagen.dev/dev/bifrost
- Helm pin lives in [`../bifrost/values.yaml`](../bifrost/values.yaml)

Not an Argo Application. Cluster manifests stay in [`../bifrost/`](../bifrost/).

LAN fallback sync: [`scripts/forgejo-sync-image-repos.sh`](../../../scripts/forgejo-sync-image-repos.sh) `bifrost`.
