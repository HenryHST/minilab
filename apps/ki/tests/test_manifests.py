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
