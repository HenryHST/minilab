"""Offline checks for the Bifrost skills Git source."""

from __future__ import annotations

import re
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[3]
SKILLS = ROOT / "apps/ki/bifrost-skills/skills"
RESERVED = {"all-skills", "all", "claude-code", "codex"}
NAME_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
SEMVER_RE = re.compile(r"^[0-9]+\.[0-9]+\.[0-9]+$")
SECRET_RE = re.compile(
    r"(sk-bf-|BEGIN (?:RSA |OPENSSH )?PRIVATE KEY|password\s*[:=]\s*\S+|api[_-]?key\s*[:=]\s*\S+)",
    re.IGNORECASE,
)


def skill_dirs() -> list[Path]:
    return sorted(path for path in SKILLS.iterdir() if path.is_dir())


def parse_frontmatter(text: str) -> dict:
    assert text.startswith("---\n"), "SKILL.md needs YAML frontmatter"
    end = text.find("\n---\n", 4)
    assert end != -1, "SKILL.md frontmatter is not closed"
    data = yaml.safe_load(text[4:end])
    assert isinstance(data, dict)
    return data


def test_skill_folders_have_skill_md_and_version() -> None:
    dirs = skill_dirs()
    assert dirs, "expected at least one skill"
    for folder in dirs:
        assert NAME_RE.match(folder.name), folder.name
        assert folder.name not in RESERVED
        assert (folder / "SKILL.md").is_file()
        assert (folder / "VERSION").is_file()


def test_skill_frontmatter_and_semver() -> None:
    for folder in skill_dirs():
        meta = parse_frontmatter((folder / "SKILL.md").read_text())
        assert meta.get("name") == folder.name
        assert meta.get("description")
        version = (folder / "VERSION").read_text().strip()
        assert SEMVER_RE.match(version), version


def test_skills_contain_no_secret_patterns() -> None:
    for folder in skill_dirs():
        for path in folder.iterdir():
            if path.is_file():
                assert not SECRET_RE.search(path.read_text()), path


def test_applicationset_ki_does_not_list_bifrost_skills() -> None:
    doc = yaml.safe_load((ROOT / "apps/argocd-apps/raw/applicationset-ki.yaml").read_text())
    apps = [item["app"] for item in doc["spec"]["generators"][0]["list"]["elements"]]
    assert "bifrost-skills" not in apps
    assert (ROOT / "apps/ki/bifrost-skills/README.md").is_file()
