#!/usr/bin/env bash
# Package vendored Helm charts and mirror pinned upstream charts to Forgejo OCI.
# Argo pull sources stay unchanged. Idempotent: existing versions are skipped.
#
# Must run on a host that can reach git.stadthagen.dev (LAN) or on the Forgejo runner.
#
#   ./scripts/forgejo-push-helm-charts.sh
# Env:
#   MINILAB / MINILAB_B     local checkouts (default: clone GitHub)
#   MINILAB_B_GIT_TOKEN     GitHub PAT contents:read on private HenryHST/minilab_b
#   REGISTRY_USER           default registry
#   REGISTRY_TOKEN          package write (required to push)
#   FORCE=1                 push even if helm show chart succeeds
#   DRY_RUN=1               package only
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
WORKDIR="${WORKDIR:-/tmp/forgejo-helm-charts}"
FORGEJO_HOST="${FORGEJO_HOST:-git.stadthagen.dev}"
REGISTRY_USER="${REGISTRY_USER:-registry}"
FORCE="${FORCE:-0}"
DRY_RUN="${DRY_RUN:-0}"
MINILAB="${MINILAB:-}"
MINILAB_B="${MINILAB_B:-}"

need() {
  command -v "$1" >/dev/null 2>&1 || {
    echo "missing $1" >&2
    exit 1
  }
}

need helm
need git

mkdir -p "$WORKDIR/pkg" "$WORKDIR/src"

clone_or_use() {
  local dest="$1"
  local url="$2"
  local local_path="$3"
  if [[ -n "$local_path" && -d "$local_path" ]]; then
    printf '%s\n' "$local_path"
    return
  fi
  if [[ -d "${dest}/.git" ]]; then
    git -C "$dest" fetch --depth 1 origin main
    git -C "$dest" checkout -q FETCH_HEAD
  else
    rm -rf "$dest"
    git clone --depth 1 "$url" "$dest"
  fi
  printf '%s\n' "$dest"
}

MINILAB="$(clone_or_use "${WORKDIR}/src/minilab" "https://github.com/HenryHST/minilab.git" "${MINILAB}")"
MINILAB_B_URL="https://github.com/HenryHST/minilab_b.git"
if [[ -n "${MINILAB_B_GIT_TOKEN:-}" ]]; then
  MINILAB_B_URL="https://x-access-token:${MINILAB_B_GIT_TOKEN}@github.com/HenryHST/minilab_b.git"
fi
MINILAB_B="$(clone_or_use "${WORKDIR}/src/minilab_b" "${MINILAB_B_URL}" "${MINILAB_B}")"

if [[ "${DRY_RUN}" != "1" ]]; then
  if [[ -n "${REGISTRY_TOKEN:-}" ]]; then
    printf '%s' "${REGISTRY_TOKEN}" | helm registry login "${FORGEJO_HOST}" -u "${REGISTRY_USER}" --password-stdin
  else
    echo "REGISTRY_TOKEN unset; using existing helm registry login"
  fi
fi

chart_version() {
  awk '/^version:/{print $2; exit}' "$1/Chart.yaml"
}

chart_name() {
  awk '/^name:/{print $2; exit}' "$1/Chart.yaml"
}

already_published() {
  local ref="$1"
  local ver="$2"
  if helm show chart "${ref}" --version "${ver}" >/dev/null 2>&1; then
    return 0
  fi
  # Helm stores v-prefixed chart versions without the leading v in OCI tags.
  if [[ "${ver}" == v* ]] && helm show chart "${ref}" --version "${ver#v}" >/dev/null 2>&1; then
    return 0
  fi
  return 1
}

push_dir() {
  local dir="$1"
  local oci_base="$2"
  [[ -f "${dir}/Chart.yaml" ]] || {
    echo "missing Chart.yaml in ${dir}" >&2
    return 1
  }
  if grep -q '^dependencies:' "${dir}/Chart.yaml"; then
    local vendored=0
    if [[ -d "${dir}/charts" ]] && find "${dir}/charts" -mindepth 1 -maxdepth 1 | grep -q .; then
      vendored=1
    fi
    if [[ "${vendored}" != "1" ]]; then
      if ! helm dependency build "${dir}" >/dev/null 2>&1; then
        helm dependency update "${dir}" >/dev/null
      fi
    fi
  fi
  local name ver tgz
  name="$(chart_name "${dir}")"
  ver="$(chart_version "${dir}")"
  local ref="oci://${FORGEJO_HOST}/${oci_base}/${name}"
  if [[ "${FORCE}" != "1" ]] && already_published "${ref}" "${ver}"; then
    echo "skip ${ref}:${ver}"
    return 0
  fi
  rm -f "${WORKDIR}/pkg/${name}-"*.tgz
  helm package "${dir}" -d "${WORKDIR}/pkg" >/dev/null
  tgz="$(ls -1 "${WORKDIR}/pkg/${name}-"*.tgz | head -n1)"
  if [[ "${DRY_RUN}" == "1" ]]; then
    echo "DRY_RUN package ${tgz} -> ${ref}:${ver}"
    return 0
  fi
  helm push "${tgz}" "oci://${FORGEJO_HOST}/${oci_base}"
  echo "pushed ${ref}:${ver}"
}

pull_and_push() {
  local name="$1"
  local ver="$2"
  local source="$3"
  local oci_base="ops/charts-mirror"
  local ref="oci://${FORGEJO_HOST}/${oci_base}/${name}"
  if [[ "${FORCE}" != "1" ]] && already_published "${ref}" "${ver}"; then
    echo "skip ${ref}:${ver}"
    return 0
  fi
  rm -rf "${WORKDIR}/pull"
  mkdir -p "${WORKDIR}/pull"
  if [[ "${source}" == oci://* ]]; then
    helm pull "${source}" --version "${ver}" -d "${WORKDIR}/pull"
  else
    helm pull "${name}" --repo "${source}" --version "${ver}" -d "${WORKDIR}/pull"
  fi
  local tgz
  tgz="$(ls -1 "${WORKDIR}/pull/"*.tgz | head -n1)"
  if [[ "${DRY_RUN}" == "1" ]]; then
    echo "DRY_RUN mirror ${tgz} -> ${ref}:${ver}"
    return 0
  fi
  helm push "${tgz}" "oci://${FORGEJO_HOST}/${oci_base}"
  echo "mirrored ${ref}:${ver}"
}

echo "==> vendored minilab dev"
push_dir "${MINILAB}/apps/dev/paperless/charts/paperless" "dev/charts"
push_dir "${MINILAB}/apps/dev/vaultwarden/charts/vaultwarden" "dev/charts"
push_dir "${MINILAB}/apps/dev/bookstack/charts/bookstack" "dev/charts"
push_dir "${MINILAB}/apps/dev/termix/charts/termix" "dev/charts"
push_dir "${MINILAB}/apps/dev/karakeep/charts/karakeep" "dev/charts"

echo "==> vendored minilab ki"
push_dir "${MINILAB}/apps/ki/bifrost/charts/bifrost" "dev/charts"

echo "==> vendored minilab ops/monitoring"
push_dir "${MINILAB}/apps/ops/authentik/charts/authentik" "ops/charts"
push_dir "${MINILAB}/apps/ops/headlamp/charts/headlamp-0.45.0/headlamp" "ops/charts"
push_dir "${MINILAB}/apps/ops/kubeconfig-user/chart" "ops/charts"
push_dir "${MINILAB}/apps/monitoring/overlook/chart" "ops/charts"
push_dir "${MINILAB}/apps/ops/cert-manager/webhook" "ops/charts"

echo "==> vendored minilab_b fun"
push_dir "${MINILAB_B}/apps/fun/lidarr/chart" "dev/charts"
push_dir "${MINILAB_B}/apps/fun/prowlarr/chart" "dev/charts"
push_dir "${MINILAB_B}/apps/fun/silo/chart" "dev/charts"

echo "==> upstream mirrors"
pull_and_push longhorn v1.13.1 https://charts.longhorn.io/
pull_and_push k8tz 0.22.0 https://k8tz.github.io/k8tz/
pull_and_push node-feature-discovery 0.20.1 oci://registry.k8s.io/nfd/charts/node-feature-discovery
pull_and_push cloudnative-pg 0.30.0 https://cloudnative-pg.github.io/charts
pull_and_push plugin-barman-cloud 0.9.0 https://cloudnative-pg.github.io/charts
pull_and_push error-pages 4.2.8 oci://ghcr.io/tarampampam/error-pages/charts/error-pages
pull_and_push cert-manager v1.22.0 https://charts.jetstack.io
pull_and_push trivy-operator 0.39.0 https://aquasecurity.github.io/helm-charts/
pull_and_push newt 1.8.0 https://charts.fossorial.io
pull_and_push argoplane 1.9.0 oci://ghcr.io/natrontech/charts/argoplane
pull_and_push forgejo 17.3.5 oci://code.forgejo.org/forgejo-helm/forgejo
pull_and_push metrics-server 3.14.0 https://kubernetes-sigs.github.io/metrics-server/
pull_and_push cluster 0.0.6 https://cloudnative-pg.github.io/grafana-dashboards
pull_and_push kube-prometheus-stack 96.10.0 https://prometheus-community.github.io/helm-charts
pull_and_push loki 18.17.1 https://grafana-community.github.io/helm-charts
pull_and_push gatus 1.5.0 https://twin.github.io/helm-charts
pull_and_push unpoller 2.4.0 https://unpoller.github.io/helm-chart

echo "Done."
