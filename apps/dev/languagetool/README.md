# LanguageTool

Self-hosted proofreading HTTP server on `https://languagetool.stadthagen.dev` (Argo app `languagetool`, sync wave 3).

Browser add-on: set the custom server to `https://languagetool.stadthagen.dev/v2`.

## Scope

- Image pin: `meyay/languagetool:6.8-16` (LanguageTool 6.8, fastText bundled). Port `8081`.
- Grammar and spelling rules only. No n-gram volume and no `download_ngrams_for_langs` — an empty `languageModel` path silently drops spelling matches.
- No AI rules and no synonyms. Those stay on the public LanguageTool cloud.
- LAN only via Cilium Gateway `nxk3` listener `https-languagetool`. No Authentik: the add-on posts `/v2/check` without a login. Not in `pangolin-publish`.
- TLS: cert-manager Certificate → Secret `languagetool-tls` (`letsencrypt-prod`, DNS-01).
- DNS: UniFi A `languagetool` → Gateway VIP `192.168.0.215` (`terraform/unifi` in Infra_LAB).

## Verify

```bash
kubectl -n languagetool get pods,httproute,certificate
curl -sk --resolve languagetool.stadthagen.dev:443:192.168.0.215 \
  https://languagetool.stadthagen.dev/v2/languages
curl -sk --resolve languagetool.stadthagen.dev:443:192.168.0.215 \
  -D - -o /dev/null \
  -H 'Origin: https://languagetool.org' \
  https://languagetool.stadthagen.dev/v2/languages
curl -sk --resolve languagetool.stadthagen.dev:443:192.168.0.215 \
  -d 'language=de-DE' -d 'text=Das ist ein einfacher Test.' \
  https://languagetool.stadthagen.dev/v2/check
```
