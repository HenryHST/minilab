# RustFS Console ingress

Traefik front door for the RustFS Console on **pi7cl** (`192.168.0.107:9001`).

- Host: `https://rustfs.stadthagen.dev`
- Backend: EndpointSlice → LAN IP (host Docker, not a cluster pod)
- OIDC: Authentik app `rustfs` (Infra_LAB Terraform); Ansible writes OpenID env on the host

> **Argo CD:** `EndpointSlice` is in `resource.exclusions`, so Git sync will **not** create `endpointslice.yaml`. Apply once after cutover:
> `kubectl apply -f apps/infra/rustfs/endpointslice.yaml`

## DNS

Create an A (and optional AAAA) record for `rustfs.stadthagen.dev` pointing at the Traefik external LB VIP (same as other `*.stadthagen.dev` apps, e.g. `192.168.0.215`).

## S3 API

Longhorn BackupTarget keeps using `http://192.168.0.107:9000` (not published here).

## Audit → Loki

`rustfs-audit` receives RustFS audit webhooks and pushes them to Loki (`{job="rustfs-audit"}`). `HEAD /` is open for the RustFS origin check. `POST /rustfs` requires `Authorization: Bearer` from Secret `rustfs-audit` / `token`.

The process on pi7cl stays off until SecretSpec `RUSTFS_AUDIT_WEBHOOK_TOKEN` is set in **both** age stores (they are separate copies): `ansible/playbooks/talos/secrets` (this Deployment) and `ansible/playbooks/k3s_cluster/secrets` (host env). Then:

```bash
# talos playbook root
ansible-playbook site.yaml --tags secrets
# k3s_cluster playbook root — restarts RustFS
ansible-playbook site.yaml --tags rustfs --limit pi7cl
```

Grafana: `{job="rustfs-audit"}`. Auth bursts and `DeleteBucket` alert via the Loki ruler. Object paths and access keys stay in the log line, not in labels.
