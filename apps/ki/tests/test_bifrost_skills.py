"""Offline checks for the Bifrost skills Git source."""

from __future__ import annotations

import re
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[3]
SKILLS_ROOT = ROOT / "apps/ki/bifrost-skills"
SKILLS = SKILLS_ROOT / "skills"
RESERVED = {"all-skills", "all", "claude-code", "codex"}
NAME_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
SEMVER_RE = re.compile(r"^[0-9]+\.[0-9]+\.[0-9]+$")
SECRET_RE = re.compile(
    r"(sk-bf-[A-Za-z0-9]+|BEGIN (?:RSA |OPENSSH )?PRIVATE KEY)",
    re.IGNORECASE,
)
PIN = "e9e378a00ecad6aac0857e2d2cfd53309df92ed9"
LOCAL_REQUIRED = {
    "minilab-bifrost",
    "react-doctor",
    "ub-mode",
    "ui-design-brain",
    "research",
    "pr",
    "archify",
    "seecode",
    "microsoft-foundry",
    "finetuning",
    "deploy-model",
    "capacity",
    "customize",
    "preset",
}
MTRENSE_REQUIRED = {
    "mtrense-pr",
    "slice-decide",
    "trajectory-decide",
    "research-inception",
    "commit",
    "project-inception",
    "design-foundation",
    "domain-model",
    "kickoff",
    "codebase-survey-init",
    "author-ingest",
}
SLICE_SKILLS = {
    "build",
    "slice-decide",
    "harvest",
    "intent",
    "slice",
    "steer",
    "work",
}
TRAJECTORY_SKILLS = {
    "aim",
    "burn",
    "trajectory-decide",
    "enrich",
    "example",
    "kickoff",
    "land",
    "supplement",
}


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
        for path in folder.rglob("*"):
            if not path.is_file():
                continue
            try:
                text = path.read_text()
            except UnicodeDecodeError:
                continue
            assert not SECRET_RE.search(text), path


def test_expected_skill_names_are_present() -> None:
    names = {folder.name for folder in skill_dirs()}
    assert LOCAL_REQUIRED <= names
    assert MTRENSE_REQUIRED <= names
    assert "pr" in names and "mtrense-pr" in names
    assert "decide" not in names
    assert "slice-decide" in names and "trajectory-decide" in names
    assert len(names) >= 143


def test_upstream_pin_and_license() -> None:
    license_text = (SKILLS_ROOT / "LICENSE").read_text()
    upstream = (SKILLS_ROOT / "UPSTREAM").read_text()
    assert "Max Trense" in license_text
    assert PIN in upstream


def test_slice_and_trajectory_skills_carry_shared_scripts() -> None:
    for name in SLICE_SKILLS:
        shared = SKILLS / name / "_shared" / "scripts"
        assert (shared / "board.sh").is_file(), name
    for name in TRAJECTORY_SKILLS:
        shared = SKILLS / name / "_shared" / "scripts"
        assert (shared / "backlog.sh").is_file(), name


def test_mtrense_family_skills_carry_agents() -> None:
    agents = SKILLS / "research-inception" / "agents"
    assert (agents / "quality-auditor.md").is_file()
    assert (SKILLS / "commit" / "agents" / "architecture-summarizer.md").is_file()
    assert (SKILLS / "slice-decide" / "agents" / "work-scout.md").is_file()


def test_applicationset_ki_does_not_list_bifrost_skills() -> None:
    doc = yaml.safe_load((ROOT / "apps/argocd-apps/raw/applicationset-ki.yaml").read_text())
    apps = [item["app"] for item in doc["spec"]["generators"][0]["list"]["elements"]]
    assert "bifrost-skills" not in apps
    assert (SKILLS_ROOT / "README.md").is_file()
