# Bifrost skills

Git source for Bifrost skills used in MiniLab. This folder is not an ApplicationSet entry and has no workload.

Bifrost does not pull skills from Git. Skills live in the SQLite PVC under `/app/data`. CronJob `bifrost-skills-sync` clones the private Forgejo mirror and imports through the Skills API with an admin session, not a Virtual Key.

Marketplace serving is on for the LAN host `https://bifrost.stadthagen.dev`. Image `git.stadthagen.dev/dev/bifrost:v2.9.2-git` provides `git`. `bifrost-ext` has no separate marketplace URL.

## Layout

```
LICENSE
UPSTREAM
skills/
  minilab-bifrost/
    SKILL.md
    VERSION
```

- Skill names: lowercase letters, digits, hyphens. Reserved: `all-skills`, `all`, `claude-code`, `codex`.
- `SKILL.md` frontmatter: `name`, `description`, optional `license`.
- `VERSION` is SemVer.

Forgejo mirror: https://git.stadthagen.dev/dev/bifrost-skills. Sync copies `README.md`, `LICENSE`, `UPSTREAM`, `skills/`, and `.forgejo/`. LAN fallback: [`scripts/forgejo-sync-image-repos.sh`](../../../scripts/forgejo-sync-image-repos.sh) `bifrost-skills`.

## Sources

- `minilab-bifrost` **0.1.0**
- Cursor user skills: `react-doctor`, `ub-mode`, `ui-design-brain`
- Personal skills from `~/.agents/skills`, nested Foundry skills flattened
- Vendored snapshot of https://github.com/mtrense/skills at commit `e9e378a00ecad6aac0857e2d2cfd53309df92ed9`

MIT license of the mtrense snapshot: Copyright (c) 2026 Max Trense. See [`LICENSE`](LICENSE) and [`UPSTREAM`](UPSTREAM).

Flatten rules for mtrense: each `<family>/skills/<name>/` becomes `skills/<name>/`. Family `agents/*.md` and `_shared/` trees are copied into every skill of that family. Renames: local `pr` stays `pr`, upstream becomes `mtrense-pr`; the two `decide` skills become `slice-decide` and `trajectory-decide`.

## Clients

After **Register as Marketplace** in the dashboard:

- Claude Code: `https://bifrost.stadthagen.dev/api/skills/serve/claude-code/.claude-plugin/marketplace.json`
- Codex: `https://bifrost.stadthagen.dev/api/skills/serve/codex/.agents/plugins/marketplace.json`

Cursor does not install the Bifrost marketplace. Cursor keeps the local skill folders.
