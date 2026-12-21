# Bifrost skills

Git source for Bifrost skills used in MiniLab. This folder is not an ApplicationSet entry and has no workload.

Bifrost does not pull skills from Git. Skills live in the SQLite PVC under `/app/data` and are therefore part of the existing Bifrost backup. Import later through the dashboard or the Skills API (`POST /api/skills` with an admin session, not a Virtual Key).

Marketplace serving stays off. Live check: `maximhq/bifrost:v2.9.2` has no `git` binary. The LAN HTTPRoute `/` would also publish marketplace paths. Leave `bifrost.client.skillsExternalClientUrl` unset.

## Layout

```
skills/
  minilab-bifrost/
    SKILL.md
    VERSION
```

- Skill names: lowercase letters, digits, hyphens. Reserved: `all-skills`, `all`, `claude-code`, `codex`.
- `SKILL.md` frontmatter: `name`, `description`, optional `license`.
- `VERSION` is SemVer.

Forgejo mirror: https://git.stadthagen.dev/dev/bifrost-skills. Sync copies `README.md`, `skills/`, and `.forgejo/`. LAN fallback: [`scripts/forgejo-sync-image-repos.sh`](../../../scripts/forgejo-sync-image-repos.sh) `bifrost-skills`.

## First skill

`minilab-bifrost` **0.1.0** describes `https://bifrost.stadthagen.dev/mcp` with a Virtual Key, the cluster MCP clients, and the read-only limits. No secrets in the skill.
