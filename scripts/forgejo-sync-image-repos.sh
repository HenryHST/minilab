#!/usr/bin/env bash
# Sync image-build trees from this monorepo into Forgejo image SoT repos.
# K8s manifests stay in minilab; Forgejo holds Dockerfile/app/VERSION/requirements/.forgejo.
#
# Must run on a host that can resolve/reach git.stadthagen.dev (LAN).
# GitHub-hosted Actions cannot (DNS → 192.168.0.215). Prefer Forgejo workflow
# sync-from-minilab.yml for automation; this script is the LAN/manual path.
#
# Local (keychain / HTTPS credential):
#   ./scripts/forgejo-sync-image-repos.sh
#   ./scripts/forgejo-sync-image-repos.sh podcraft
#
# Env:
#   FORGEJO_GIT          default https://git.stadthagen.dev
#   FORGEJO_PUSH_USER    HTTPS username (often your Forgejo user; CI may use oauth2)
#   FORGEJO_PUSH_TOKEN   HTTPS password / PAT (write to target repos)
#   WORKDIR              clone cache (default /tmp/forgejo-image-repo-sync)
#   DRY_RUN=1            prepare commits but do not push
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
WORKDIR="${WORKDIR:-/tmp/forgejo-image-repo-sync}"
FORGEJO_GIT="${FORGEJO_GIT:-https://git.stadthagen.dev}"
DRY_RUN="${DRY_RUN:-0}"
ONLY="${1:-all}"

# name|src_rel|forgejo_org/repo|mode
# mode "app" (default) copies Dockerfile, VERSION, requirements.txt, app/, .forgejo
# mode "image" copies Dockerfile, VERSION, README, .dockerignore, .forgejo only
# mode "skills" copies README.md, LICENSE, UPSTREAM, skills/, .forgejo
# mode "helm" copies README.md, scripts/, .forgejo
declare -a MAP=(
  "podcraft|apps/dev/podcraft|dev/podcraft|app"
  "unifi-sms|apps/ops/unifi-sms|ops/unifi-sms|app"
  "excalidraw-mcp|apps/ki/excalidraw-mcp|dev/excalidraw-mcp|image"
  "searxng-mcp|apps/ki/searxng-mcp|dev/searxng-mcp|image"
  "bookstack-mcp|apps/ki/bookstack-mcp|dev/bookstack-mcp|image"
  "bifrost|apps/ki/bifrost-image|dev/bifrost|image"
  "bifrost-skills|apps/ki/bifrost-skills|dev/bifrost-skills|skills"
  "paperless-erechnung|apps/dev/paperless-erechnung|dev/paperless-erechnung|image"
  "helm-charts|apps/ops/helm-charts|ops/helm-charts|helm"
)

clone_url() {
  local repo="$1"
  if [[ -n "${FORGEJO_PUSH_TOKEN:-}" ]]; then
    local user="${FORGEJO_PUSH_USER:-oauth2}"
    # URL-encode is unnecessary for typical PATs; avoid printing token.
    printf 'https://%s:%s@git.stadthagen.dev/%s.git' "$user" "$FORGEJO_PUSH_TOKEN" "$repo"
  else
    printf '%s/%s.git' "$FORGEJO_GIT" "$repo"
  fi
}

sync_tree() {
  local src="$1"
  local dest="$2"
  local mode="${3:-app}"

  [[ -d "$src" ]] || { echo "missing source $src" >&2; return 1; }

  if [[ "$mode" == "skills" ]]; then
    [[ -f "$src/README.md" && -d "$src/skills" ]] || {
      echo "missing README.md/skills under $src" >&2
      return 1
    }
    cp "$src/README.md" "$dest/README.md"
    for f in LICENSE UPSTREAM; do
      if [[ -f "$src/$f" ]]; then
        cp "$src/$f" "$dest/$f"
      fi
    done
    rm -rf "$dest/skills"
    mkdir -p "$dest/skills"
    rsync -a --delete "$src/skills/" "$dest/skills/"
    if [[ -d "$src/.forgejo" ]]; then
      mkdir -p "$dest/.forgejo"
      rsync -a --delete "$src/.forgejo/" "$dest/.forgejo/"
    fi
    return 0
  fi

  if [[ "$mode" == "helm" ]]; then
    [[ -f "$src/README.md" && -d "$src/.forgejo" ]] || {
      echo "missing README.md/.forgejo under $src" >&2
      return 1
    }
    cp "$src/README.md" "$dest/README.md"
    if [[ -d "$src/scripts" ]]; then
      rm -rf "$dest/scripts"
      mkdir -p "$dest/scripts"
      rsync -a --delete "$src/scripts/" "$dest/scripts/"
    fi
    mkdir -p "$dest/.forgejo"
    rsync -a --delete "$src/.forgejo/" "$dest/.forgejo/"
    return 0
  fi

  if [[ "$mode" == "image" ]]; then
    [[ -f "$src/Dockerfile" && -f "$src/VERSION" ]] || {
      echo "missing Dockerfile/VERSION under $src" >&2
      return 1
    }
    for f in Dockerfile VERSION README.md .dockerignore .gitignore; do
      if [[ -e "$src/$f" ]]; then
        cp "$src/$f" "$dest/$f"
      fi
    done
    if [[ -d "$src/.forgejo" ]]; then
      mkdir -p "$dest/.forgejo"
      rsync -a --delete "$src/.forgejo/" "$dest/.forgejo/"
    fi
    return 0
  fi

  [[ -f "$src/Dockerfile" && -f "$src/VERSION" && -f "$src/requirements.txt" ]] || {
    echo "missing Dockerfile/VERSION/requirements.txt under $src" >&2
    return 1
  }

  # Top-level build inputs (never wipe Forgejo-only extras blindly).
  for f in Dockerfile VERSION requirements.txt README.md .dockerignore .gitignore; do
    if [[ -e "$src/$f" ]]; then
      cp "$src/$f" "$dest/$f"
    fi
  done

  rsync -a --delete \
    --exclude '__pycache__/' --exclude '*.pyc' --exclude '.venv/' \
    "$src/app/" "$dest/app/"

  if [[ -d "$src/.forgejo" ]]; then
    mkdir -p "$dest/.forgejo"
    rsync -a --delete "$src/.forgejo/" "$dest/.forgejo/"
  fi

  if [[ -d "$src/docs" ]]; then
    mkdir -p "$dest/docs"
    rsync -a --delete \
      --exclude '__pycache__/' \
      "$src/docs/" "$dest/docs/"
  fi

  if [[ -d "$src/examples" ]]; then
    mkdir -p "$dest/examples"
    rsync -a --delete "$src/examples/" "$dest/examples/"
  fi
}

mkdir -p "$WORKDIR"

for entry in "${MAP[@]}"; do
  IFS='|' read -r name src_rel repo mode <<<"${entry}"
  if [[ "$ONLY" != "all" && "$ONLY" != "$name" ]]; then
    continue
  fi

  src="${ROOT}/${src_rel}"
  dest="${WORKDIR}/${repo//\//_}"
  echo "==> sync ${name} (${src_rel} → ${repo})"

  if [[ -d "$dest/.git" ]]; then
    git -C "$dest" remote set-url origin "$(clone_url "$repo")"
    git -C "$dest" fetch origin
    git -C "$dest" checkout main
    git -C "$dest" pull --ff-only origin main
  else
    rm -rf "$dest"
    git clone --depth 20 "$(clone_url "$repo")" "$dest"
  fi

  # Avoid leaking token in later `git remote -v` / status tooling.
  git -C "$dest" remote set-url origin "${FORGEJO_GIT}/${repo}.git"

  sync_tree "$src" "$dest" "${mode:-app}"

  git -C "$dest" add -A
  if git -C "$dest" diff --cached --quiet; then
    echo "unchanged ${repo}"
    continue
  fi

  local_sha="$(git -C "$ROOT" rev-parse --short HEAD 2>/dev/null || echo unknown)"
  ver=""
  if [[ -f "${src}/VERSION" ]]; then
    ver="$(tr -d '[:space:]' <"${src}/VERSION" || true)"
  fi
  msg="sync: ${name} ${ver} from minilab@${local_sha}"

  git -C "$dest" \
    -c user.name='minilab-forgejo-sync' \
    -c user.email='forgejo-sync@stadthagen.dev' \
    -c commit.gpgsign=false \
    commit -m "$msg"

  if [[ "$DRY_RUN" == "1" ]]; then
    echo "DRY_RUN: not pushing ${repo} ($(git -C "$dest" rev-parse --short HEAD))"
    continue
  fi

  # Re-apply auth only for push.
  git -C "$dest" remote set-url origin "$(clone_url "$repo")"
  git -C "$dest" push origin HEAD:main
  git -C "$dest" remote set-url origin "${FORGEJO_GIT}/${repo}.git"
  echo "pushed ${repo} ($(git -C "$dest" rev-parse --short HEAD))"
done

echo "Done."
