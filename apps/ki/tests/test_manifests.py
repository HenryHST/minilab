"""Offline checks for ApplicationSet ki and the cluster MCP apps."""

from __future__ import annotations

from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[3]
KI_APPS = (
    "bifrost",
    "excalidraw-mcp",
    "playwright-mcp",
    "grafana-mcp",
    "searxng-mcp",
    "bookstack-mcp",
    "kubernetes-mcp",
)
MCP_APPS = (
    "excalidraw-mcp",
    "playwright-mcp",
    "grafana-mcp",
    "searxng-mcp",
    "bookstack-mcp",
    "kubernetes-mcp",
)
NEW_MCP_APPS = (
    "grafana-mcp",
    "searxng-mcp",
    "bookstack-mcp",
    "kubernetes-mcp",
)
CLIENT_URLS = {
    "excalidraw": "http://excalidraw-mcp.excalidraw-mcp.svc.cluster.local:3001/mcp",
    "playwright": "http://playwright-mcp.playwright-mcp.svc.cluster.local:8931/mcp",
    "grafana": "http://grafana-mcp.grafana-mcp.svc.cluster.local:8000/mcp",
    "searxng": "http://searxng-mcp.searxng-mcp.svc.cluster.local:8811/mcp",
    "bookstack": "http://bookstack-mcp.bookstack-mcp.svc.cluster.local:3000/message",
    "kubernetes": "http://kubernetes-mcp.kubernetes-mcp.svc.cluster.local:8080/mcp",
}
BOOKSTACK_READ_TOOLS = {
    "bookstack_books_list",
    "bookstack_books_read",
    "bookstack_books_export",
    "bookstack_pages_list",
    "bookstack_pages_read",
    "bookstack_pages_export",
    "bookstack_pages_outline",
    "bookstack_chapters_list",
    "bookstack_chapters_read",
    "bookstack_chapters_export",
    "bookstack_shelves_list",
    "bookstack_shelves_read",
    "bookstack_search",
    "bookstack_system_info",
}
DIGEST_IMAGES = {
    "playwright-mcp": "apps/ki/playwright-mcp/deployment.yaml",
    "grafana-mcp": "apps/ki/grafana-mcp/deployment.yaml",
    "kubernetes-mcp": "apps/ki/kubernetes-mcp/deployment.yaml",
}
LABEL_FILES = (
    "deployment.yaml",
    "service.yaml",
    "networkpolicy.yaml",
)


def load_yaml(rel: str):
    path = ROOT / rel
    docs = [doc for doc in yaml.safe_load_all(path.read_text()) if doc]
    return docs[0] if len(docs) == 1 else docs


def load_all(rel: str) -> list:
    path = ROOT / rel
    return [doc for doc in yaml.safe_load_all(path.read_text()) if doc]


def applicationset_apps(name: str) -> list[str]:
    doc = load_yaml(f"apps/argocd-apps/raw/applicationset-{name}.yaml")
    elements = doc["spec"]["generators"][0]["list"]["elements"]
    return [item["app"] for item in elements]


def appproject_namespaces(name: str) -> set[str]:
    doc = load_yaml(f"apps/argocd-apps/raw/appproject-{name}.yaml")
    return {item["namespace"] for item in doc["spec"]["destinations"]}


def iter_kind(app: str, kind: str) -> list[dict]:
    found = []
    folder = ROOT / "apps/ki" / app
    for path in sorted(folder.glob("*.yaml")):
        for doc in load_all(str(path.relative_to(ROOT))):
            if doc.get("kind") == kind:
                found.append(doc)
    return found


def labels_of(doc: dict) -> dict:
    return (doc.get("metadata") or {}).get("labels") or {}


def assert_lab_labels(labels: dict, app: str, path: str) -> None:
    assert labels.get("app") == app, path
    assert labels.get("app.kubernetes.io/name") == app, path
    assert labels.get("app.kubernetes.io/part-of") == app, path
    assert labels.get("app.kubernetes.io/managed-by") == "argocd", path


def test_applicationset_ki_lists_exactly_seven_apps() -> None:
    assert applicationset_apps("ki") == list(KI_APPS)


def test_applicationset_dev_does_not_list_ki_apps() -> None:
    dev_apps = set(applicationset_apps("dev"))
    assert dev_apps.isdisjoint(KI_APPS)
    assert "searxng" in dev_apps
    assert "bookstack" in dev_apps


def test_appproject_ki_destinations_match_apps() -> None:
    namespaces = appproject_namespaces("ki")
    assert namespaces == set(KI_APPS)
    dev_ns = appproject_namespaces("dev")
    assert "bifrost" not in dev_ns
    assert "excalidraw-mcp" not in dev_ns
    assert "playwright-mcp" not in dev_ns


def test_each_mcp_app_has_service_and_networkpolicy_without_httproute() -> None:
    for app in MCP_APPS:
        assert iter_kind(app, "Service"), app
        assert iter_kind(app, "NetworkPolicy"), app
        if app != "excalidraw-mcp":
            assert not iter_kind(app, "HTTPRoute"), app
        if app in NEW_MCP_APPS:
            assert not iter_kind(app, "Certificate"), app


def test_public_mcp_images_are_digest_pinned() -> None:
    for app, rel in DIGEST_IMAGES.items():
        deploy = load_yaml(rel)
        image = deploy["spec"]["template"]["spec"]["containers"][0]["image"]
        assert "@sha256:" in image, app


def test_bifrost_values_lists_six_cluster_clients() -> None:
    values = load_yaml("apps/ki/bifrost/values.yaml")
    clients = {item["name"]: item for item in values["bifrost"]["mcp"]["clientConfigs"]}
    assert set(clients) == set(CLIENT_URLS)
    for name, url in CLIENT_URLS.items():
        assert clients[name]["httpConfig"]["url"] == url


def test_bookstack_client_has_read_allowlist() -> None:
    values = load_yaml("apps/ki/bifrost/values.yaml")
    clients = {item["name"]: item for item in values["bifrost"]["mcp"]["clientConfigs"]}
    tools = set(clients["bookstack"]["toolsToExecute"])
    assert tools == BOOKSTACK_READ_TOOLS
    assert "bookstack_pages_create" not in tools
    assert clients["bookstack"]["authType"] == "headers"


def test_searxng_mcp_avoids_service_link_port_collision() -> None:
    deploy = load_yaml("apps/ki/searxng-mcp/deployment.yaml")
    spec = deploy["spec"]["template"]["spec"]
    assert spec.get("enableServiceLinks") is False
    env = {item["name"]: item.get("value") for item in spec["containers"][0]["env"]}
    assert env["SEARXNG_MCP_PORT"] == "8811"


def test_bookstack_familie_acl_includes_mcp_read_view_only() -> None:
    text = (ROOT / "apps/dev/bookstack/docs-import-configmap.yaml").read_text(encoding="utf-8")
    assert 'FAMILIE_ACL_ROLE_NAMES = ("BookStack Admin", "BookStack Familie", "GitOps Import", "MCP Read")' in text
    assert 'VIEW_ONLY_ACL_ROLES = {"MCP Read"}' in text
    assert "$mcpReadRoleName = 'MCP Read';" in text
    script = (ROOT / "scripts/bookstack-import/import_books.py").read_text(encoding="utf-8")
    assert 'FAMILIE_ACL_ROLE_NAMES = ("BookStack Admin", "BookStack Familie", "GitOps Import", "MCP Read")' in script
    assert 'VIEW_ONLY_ACL_ROLES = {"MCP Read"}' in script


def test_bookstack_health_probes_allow_api_roundtrip() -> None:
    deploy = load_yaml("apps/ki/bookstack-mcp/deployment.yaml")
    container = deploy["spec"]["template"]["spec"]["containers"][0]
    for probe in ("startupProbe", "readinessProbe", "livenessProbe"):
        assert container[probe]["timeoutSeconds"] >= 5, probe


def test_playwright_allows_smoke_port_forward_hosts() -> None:
    deploy = load_yaml("apps/ki/playwright-mcp/deployment.yaml")
    args = deploy["spec"]["template"]["spec"]["containers"][0]["args"]
    hosts = next(arg for arg in args if arg.startswith("--allowed-hosts="))
    assert "127.0.0.1:8931" in hosts
    assert "localhost:8931" in hosts


def test_grafana_deployment_disables_write() -> None:
    deploy = load_yaml("apps/ki/grafana-mcp/deployment.yaml")
    args = deploy["spec"]["template"]["spec"]["containers"][0]["args"]
    assert "--disable-write" in args


def test_kubernetes_configmap_is_read_only() -> None:
    cm = load_yaml("apps/ki/kubernetes-mcp/configmap.yaml")
    text = cm["data"]["config.toml"]
    assert "read_only = true" in text
    assert 'toolsets = ["core"]' in text


def test_mcp_apps_carry_lab_labels() -> None:
    for app in MCP_APPS:
        deploy = load_yaml(f"apps/ki/{app}/deployment.yaml")
        assert_lab_labels(labels_of(deploy), app, f"{app} deploy")
        pod_labels = deploy["spec"]["template"]["metadata"]["labels"]
        assert_lab_labels(pod_labels, app, f"{app} pod")
        for filename in ("service.yaml", "networkpolicy.yaml"):
            doc = load_yaml(f"apps/ki/{app}/{filename}")
            assert_lab_labels(labels_of(doc), app, f"{app} {filename}")
        if app == "kubernetes-mcp":
            cm = load_yaml("apps/ki/kubernetes-mcp/configmap.yaml")
            assert_lab_labels(labels_of(cm), app, "kubernetes configmap")
            sa = load_all("apps/ki/kubernetes-mcp/rbac.yaml")[0]
            assert_lab_labels(labels_of(sa), app, "kubernetes sa")


def test_applicationset_ki_does_not_list_bifrost_skills() -> None:
    assert "bifrost-skills" not in applicationset_apps("ki")


def test_bifrost_uses_git_overlay_and_lan_marketplace_url() -> None:
    values = load_yaml("apps/ki/bifrost/values.yaml")
    assert values["image"]["repository"] == "git.stadthagen.dev/dev/bifrost"
    assert values["image"]["tag"] == "v2.9.2-git"
    assert values["imagePullSecrets"] == [{"name": "registry-pull"}]
    assert values["bifrost"]["client"]["skillsExternalClientUrl"] == "https://bifrost.stadthagen.dev"
    manifest = (ROOT / "apps/ki/bifrost/helm-manifest.yaml").read_text()
    assert 'image: "git.stadthagen.dev/dev/bifrost:v2.9.2-git"' in manifest
    assert "name: registry-pull" in manifest
    assert '"skills_external_client_url":"https://bifrost.stadthagen.dev"' in manifest


def test_bifrost_skills_sync_cronjob_uses_admin_session_secrets() -> None:
    docs = load_all("apps/ki/bifrost/skills-sync-cronjob.yaml")
    cron = next(doc for doc in docs if doc.get("kind") == "CronJob")
    assert cron["metadata"]["name"] == "bifrost-skills-sync"
    assert cron["spec"]["schedule"] == "50 * * * *"
    container = cron["spec"]["jobTemplate"]["spec"]["template"]["spec"]["containers"][0]
    assert container["image"] == "git.stadthagen.dev/ops/k8s-toolbox:1.0.2"
    env = {item["name"]: item for item in container["env"]}
    assert env["BIFROST_ADMIN_USERNAME"]["valueFrom"]["secretKeyRef"]["name"] == "bifrost-auth"
    assert env["BIFROST_ADMIN_PASSWORD"]["valueFrom"]["secretKeyRef"]["name"] == "bifrost-auth"
    assert env["FORGEJO_TOKEN"]["valueFrom"]["secretKeyRef"]["name"] == "bifrost-skills-git"
    text = (ROOT / "apps/ki/bifrost/skills-sync-cronjob.yaml").read_text()
    assert "sk-bf-" not in text
    script = (ROOT / "apps/ki/bifrost/skills_sync.py").read_text()
    assert "sk-bf-" not in script
    assert "/api/session/login" in script


def test_bifrost_lan_httproute_keeps_metrics_off_gateway() -> None:
    route = next(
        doc
        for doc in load_all("apps/ki/bifrost/httproute.yaml")
        if doc.get("kind") == "HTTPRoute"
    )
    assert route["spec"]["hostnames"] == ["bifrost.stadthagen.dev"]
    metrics, root = route["spec"]["rules"]
    assert metrics["matches"][0]["path"]["value"] == "/metrics"
    assert "backendRefs" not in metrics
    assert root["matches"][0]["path"]["value"] == "/"
    assert root["backendRefs"][0]["name"] == "bifrost"
