#!/usr/bin/env bash
# Live smoke for ApplicationSet ki MCP servers. Talks to ClusterIP via port-forward
# or a debug pod, never via a LAN HTTPRoute. Does not print secrets.
set -euo pipefail

need() {
  command -v "$1" >/dev/null 2>&1 || {
    echo "missing $1" >&2
    exit 1
  }
}

need kubectl
need python3

fail() {
  echo "FAIL: $*" >&2
  exit 1
}

pass() {
  echo "OK: $*"
}

wait_ready() {
  local ns="$1"
  kubectl -n "$ns" wait --for=condition=Ready pod -l "app=${ns}" --timeout=180s >/dev/null
  kubectl -n "$ns" get pods -l "app.kubernetes.io/name=${ns}" --no-headers | grep -q . \
    || fail "no pods with app.kubernetes.io/name=${ns}"
  pass "pods ready in ${ns}"
}

mcp_session() {
  local url="$1"
  local extra_header="${2:-}"
  python3 - "$url" "$extra_header" <<'PY'
import json, sys, urllib.request

url = sys.argv[1]
extra = sys.argv[2]
headers = {
    "Accept": "application/json, text/event-stream",
    "Content-Type": "application/json",
}
if extra:
    headers["Authorization"] = extra

def post(payload, session=None):
    req_headers = dict(headers)
    if session:
        req_headers["Mcp-Session-Id"] = session
    req = urllib.request.Request(url, data=json.dumps(payload).encode(), headers=req_headers, method="POST")
    with urllib.request.urlopen(req, timeout=30) as resp:
        body = resp.read().decode()
        sid = resp.headers.get("Mcp-Session-Id") or resp.headers.get("mcp-session-id")
        return body, sid

init = {
    "jsonrpc": "2.0",
    "id": 1,
    "method": "initialize",
    "params": {
        "protocolVersion": "2025-03-26",
        "capabilities": {},
        "clientInfo": {"name": "ki-mcp-smoke", "version": "0"},
    },
}
body, sid = post(init)
if "result" not in body and "serverInfo" not in body:
    raise SystemExit("initialize failed")
post({"jsonrpc": "2.0", "method": "notifications/initialized"}, sid)
listed, _ = post({"jsonrpc": "2.0", "id": 2, "method": "tools/list"}, sid)
print(listed)
PY
}

tool_names() {
  python3 -c 'import json,sys,re
raw=sys.stdin.read()
# streamable-http may wrap JSON in SSE data: lines
chunks=[]
for line in raw.splitlines():
    if line.startswith("data:"):
        chunks.append(line[5:].strip())
text="\n".join(chunks) if chunks else raw
# last JSON object
match=None
for m in re.finditer(r"\{.*\}", text, re.S):
    match=m
if not match:
    raise SystemExit("no JSON in tools/list")
data=json.loads(match.group(0))
tools=data.get("result",{}).get("tools") or []
print("\n".join(t.get("name","") for t in tools))
'
}

call_tool() {
  local url="$1"
  local name="$2"
  local args="$3"
  local extra_header="${4:-}"
  python3 - "$url" "$name" "$args" "$extra_header" <<'PY'
import json, sys, urllib.request
url, name, args, extra = sys.argv[1:5]
headers = {
    "Accept": "application/json, text/event-stream",
    "Content-Type": "application/json",
}
if extra:
    headers["Authorization"] = extra

def post(payload, session=None):
    req_headers = dict(headers)
    if session:
        req_headers["Mcp-Session-Id"] = session
    req = urllib.request.Request(url, data=json.dumps(payload).encode(), headers=req_headers, method="POST")
    with urllib.request.urlopen(req, timeout=60) as resp:
        return resp.read().decode(), resp.headers.get("Mcp-Session-Id") or resp.headers.get("mcp-session-id")

_, sid = post({
    "jsonrpc": "2.0", "id": 1, "method": "initialize",
    "params": {"protocolVersion": "2025-03-26", "capabilities": {}, "clientInfo": {"name": "ki-mcp-smoke", "version": "0"}},
})
post({"jsonrpc": "2.0", "method": "notifications/initialized"}, sid)
body, _ = post({"jsonrpc": "2.0", "id": 3, "method": "tools/call", "params": {"name": name, "arguments": json.loads(args)}}, sid)
print(body)
PY
}

PF_PIDS=()
cleanup() {
  for pid in "${PF_PIDS[@]:-}"; do
    kill "$pid" >/dev/null 2>&1 || true
  done
}
trap cleanup EXIT

port_forward() {
  local ns="$1"
  local svc="$2"
  local port="$3"
  local local_port="$4"
  kubectl -n "$ns" port-forward "svc/${svc}" "${local_port}:${port}" >/dev/null 2>&1 &
  PF_PIDS+=("$!")
  for _ in 1 2 3 4 5 6 7 8 9 10; do
    if python3 - "$local_port" <<'PY'
import socket, sys
s=socket.socket(); s.settimeout(0.3)
try:
    s.connect(("127.0.0.1", int(sys.argv[1])))
except OSError:
    raise SystemExit(1)
PY
    then
      return 0
    fi
    sleep 0.3
  done
  fail "port-forward ${ns}/${svc}"
}

echo "== Bifrost health =="
code="$(curl -sk -o /dev/null -w '%{http_code}' --resolve bifrost.stadthagen.dev:443:192.168.0.215 https://bifrost.stadthagen.dev/health || true)"
[[ "$code" == "200" ]] || fail "Bifrost /health ${code}"
pass "Bifrost /health 200"

echo "== existing MCP namespaces =="
wait_ready bifrost || true
kubectl -n bifrost get pods --no-headers | grep -q Running || fail "bifrost pod not running"
wait_ready excalidraw-mcp
wait_ready playwright-mcp

echo "== new MCP namespaces =="
for ns in grafana-mcp searxng-mcp bookstack-mcp kubernetes-mcp; do
  wait_ready "$ns"
done

# Local ports match Service ports so Grafana MCP Host checks accept 127.0.0.1:<port>.
port_forward grafana-mcp grafana-mcp 8000 8000
port_forward searxng-mcp searxng-mcp 8811 8811
port_forward bookstack-mcp bookstack-mcp 3000 3000
port_forward kubernetes-mcp kubernetes-mcp 8080 8080
port_forward excalidraw-mcp excalidraw-mcp 3001 3001
port_forward playwright-mcp playwright-mcp 8931 8931

echo "== tools/list =="
grafana_tools="$(mcp_session http://127.0.0.1:8000/mcp | tool_names)"
echo "$grafana_tools" | grep -qx list_datasources || fail "grafana list_datasources missing"
echo "$grafana_tools" | grep -Eqx 'update_dashboard|create_dashboard|delete_dashboard' && fail "grafana write tools present"
pass "grafana tools/list"

searx_tools="$(mcp_session http://127.0.0.1:8811/mcp | tool_names)"
echo "$searx_tools" | grep -qx search || fail "searxng search missing"
pass "searxng tools/list"

book_token="$(kubectl -n bookstack-mcp get secret bookstack-mcp-auth -o jsonpath='{.data.mcp-auth-header}' | base64 -d)"
book_tools="$(mcp_session http://127.0.0.1:3000/message "$book_token" | tool_names)"
echo "$book_tools" | grep -qx bookstack_search || fail "bookstack_search missing"
pass "bookstack tools/list"
unset book_token

k8s_tools="$(mcp_session http://127.0.0.1:8080/mcp | tool_names)"
echo "$k8s_tools" | grep -Eq 'pods_list' || fail "kubernetes pods_list missing"
echo "$k8s_tools" | grep -Eqx 'pods_delete|resources_create_or_update|resources_delete' && fail "kubernetes write tools present"
pass "kubernetes tools/list"

mcp_session http://127.0.0.1:3001/mcp >/dev/null
pass "excalidraw initialize"
mcp_session http://127.0.0.1:8931/mcp >/dev/null
pass "playwright initialize"

echo "== tool calls =="
grafana_ds="$(call_tool http://127.0.0.1:8000/mcp list_datasources '{}')"
echo "$grafana_ds" | grep -qi prometheus || fail "grafana list_datasources missing Prometheus"
pass "grafana list_datasources"

searx_hit="$(call_tool http://127.0.0.1:8811/mcp search '{"query":"kubernetes"}')"
echo "$searx_hit" | grep -qiE 'result|title|url' || fail "searxng search returned no hits"
pass "searxng search"

book_token="$(kubectl -n bookstack-mcp get secret bookstack-mcp-auth -o jsonpath='{.data.mcp-auth-header}' | base64 -d)"
book_hit="$(call_tool http://127.0.0.1:3000/message bookstack_search '{"query":"Bifrost"}' "$book_token")"
echo "$book_hit" | grep -qi bifrost || fail "bookstack_search did not find Bifrost"
unset book_token
pass "bookstack_search"

k8s_pods="$(call_tool http://127.0.0.1:8080/mcp pods_list_in_namespace '{"namespace":"bifrost"}')"
echo "$k8s_pods" | grep -qi bifrost || fail "kubernetes pods_list_in_namespace bifrost failed"
pass "kubernetes pods_list_in_namespace"

secret_out="$(call_tool http://127.0.0.1:8080/mcp resources_get '{"apiVersion":"v1","kind":"Secret","name":"bifrost-auth","namespace":"bifrost"}' || true)"
echo "$secret_out" | grep -qiE 'forbidden|cannot|denied|not allowed|error' || fail "kubernetes Secret read was not denied"
pass "kubernetes Secret read denied"

echo "== Bifrost MCP clients =="
# Admin session stays in the cluster; this only checks the API is reachable.
clients_code="$(curl -sk -o /dev/null -w '%{http_code}' --resolve bifrost.stadthagen.dev:443:192.168.0.215 https://bifrost.stadthagen.dev/api/mcp/clients || true)"
[[ "$clients_code" == "401" || "$clients_code" == "200" ]] || fail "Bifrost /api/mcp/clients ${clients_code}"
pass "Bifrost /api/mcp/clients reachable (${clients_code} without session is expected)"

echo "smoke finished"
