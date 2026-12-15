#!/usr/bin/env python3
"""Structural checks for skills/*/SKILL.md, run by CI on every push/PR.

Checks (all must pass):
1. Frontmatter — every SKILL.md has valid YAML-shaped frontmatter with a
   non-empty `name` and `description`.
2. Description length — `description` must be <=1024 chars (unconfirmed
   as an official hard limit, but this ecosystem was bitten twice by
   descriptions drifting past it silently, so it's enforced here rather
   than relying on someone remembering to check).
3. No "ECC" mentions outside two exempt skills — config-hygiene-edho-ferdian
   (its "ECC decommissioning track" names real path names on a user's disk,
   a functional reference, not attribution) and skill-authoring-edho-ferdian
   (its §6 documents this very policy, so it has to be able to name the
   word it bans). Everywhere else this ecosystem has zero relationship with
   ECC by explicit decision, and this guard exists so that decision doesn't
   silently regress.
4. Broken references — a `references/<file>.md` mention where <file>.md
   doesn't exist ANYWHERE under any skill's references/ folder is almost
   certainly a typo or a stale filename, not a stylistic choice. This is
   deliberately narrower than a full cross-skill-reference audit (which
   needs human judgment on prose context) — it only fails on names that
   don't exist anywhere in the repo, which is unambiguous.
5. Agents (D-055) — every agent-sources/*/AGENT.md names its wrapped skill(s) in
   `skills:` and carries the "Loading the wrapped skill" section.
6. No filesystem-wide searches (D-055) — no skill/agent line tells a model
   to search from a drive or home root (`<!-- fs-search-ok -->` exempts a
   line that names the banned form on purpose).
7. No live pointers into the external rules tree (D-034) — historical
   mentions carry `<!-- d034-ok -->`.
8. Model routing (D-060) — every agent declares a valid `tier:`/`effort:`
   and no harness-specific `model:`; agent-sources/model-profiles.json maps every
   tier on every harness; a checker agent never ranks below what it checks.
9. Review date — every SKILL.md carries `metadata.last_reviewed` as a
   quoted ISO date, not in the future. Older than REVIEW_WARN_DAYS is a
   warning, not a failure: a skill whose libraries moved on needs a human
   re-check against current docs, which CI cannot do. After that re-check,
   bump the date in the same commit as any fix it led to.

10. Host compatibility — in the generated non-Claude copies (.agents, .hermes,
   .kiro, .zcode, .cursor, .windsurf, .devin; missing or empty directories
   fail) no fenced shell block uses a Claude-only substitution
   (CLAUDE_SKILL_DIR, CLAUDE_PROJECT_DIR, CLAUDE_PLUGIN_ROOT,
   CLAUDE_SESSION_ID, ARGUMENTS). Other hosts leave the token as literal
   text, so the command silently runs against a path that does not exist.
   A line marked `claude-only-ok` is exempt.

What this deliberately does NOT check (left to periodic manual
skill-audit-edho-ferdian runs, since they need human judgment and are
prone to false positives in CI): staleness of provenance dates,
description vagueness/redundancy, absolute local paths, secret-shaped
strings. See skills/skill-audit-edho-ferdian/ for those.

11. No root `agents/` folder — plugin sync scans it even though plugin.json
   lists the shipped agents, and rejects the source format. Sources live in
   agent-sources/.
"""
import datetime
import json
import re
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
SKILLS_DIR = REPO_ROOT / "skills"
MAX_DESC_LEN = 1024
# config-hygiene-edho-ferdian: functional exception, its "ECC decommissioning
# track" names real ~/.claude paths that literally contain "ecc".
# skill-authoring-edho-ferdian: documents this very policy (§6), so its own
# SKILL.md has to be able to spell out the banned word to explain the rule.
ECC_EXEMPT_SKILLS = {"config-hygiene-edho-ferdian", "skill-authoring-edho-ferdian"}

FRONTMATTER_RE = re.compile(r"^---\n(.*?)\n---\n", re.DOTALL)
DESC_BLOCK_RE = re.compile(r"^description:\s*>-\n((?:  .+\n?)+)", re.MULTILINE)
DESC_INLINE_RE = re.compile(r"^description:\s*(.+)$", re.MULTILINE)
NAME_RE = re.compile(r"^name:\s*(.+)$", re.MULTILINE)
REF_MENTION_RE = re.compile(r"references/([A-Za-z0-9_./-]+\.md)")
LAST_REVIEWED_RE = re.compile(r'^metadata:\n(?:  .+\n)*?  last_reviewed: "(\d{4}-\d{2}-\d{2})"$', re.MULTILINE)
REVIEW_WARN_DAYS = 90


def check_frontmatter_and_description(errors: list[str]) -> None:
    for skill_md in sorted(SKILLS_DIR.glob("*/SKILL.md")):
        rel = skill_md.relative_to(REPO_ROOT)
        content = skill_md.read_text(encoding="utf-8")
        m = FRONTMATTER_RE.search(content)
        if not m:
            errors.append(f"{rel}: no valid --- frontmatter block found")
            continue
        fm = m.group(1)

        name_m = NAME_RE.search(fm)
        if not name_m or not name_m.group(1).strip():
            errors.append(f"{rel}: missing or empty `name` in frontmatter")

        desc_m = DESC_BLOCK_RE.search(fm)
        if desc_m:
            desc = " ".join(line.strip() for line in desc_m.group(1).splitlines())
        else:
            inline_m = DESC_INLINE_RE.search(fm)
            desc = inline_m.group(1).strip() if inline_m else ""

        if not desc:
            errors.append(f"{rel}: missing or empty `description` in frontmatter")
            continue
        if len(desc) > MAX_DESC_LEN:
            errors.append(f"{rel}: description is {len(desc)} chars, exceeds {MAX_DESC_LEN}")


def check_ecc_mentions(errors: list[str]) -> None:
    for md_file in sorted(SKILLS_DIR.rglob("*.md")):
        rel = md_file.relative_to(REPO_ROOT)
        if rel.parts[1] in ECC_EXEMPT_SKILLS:
            continue
        content = md_file.read_text(encoding="utf-8")
        for i, line in enumerate(content.splitlines(), 1):
            if "ECC" in line:
                errors.append(f"{rel}:{i}: contains \"ECC\" (only {ECC_EXEMPT_SKILLS} is exempt)")


def check_broken_references(errors: list[str]) -> None:
    all_ref_files: set[str] = set()
    for skill_dir in SKILLS_DIR.iterdir():
        refs_dir = skill_dir / "references"
        if refs_dir.is_dir():
            for f in refs_dir.glob("*.md"):
                all_ref_files.add(f.name)

    md_files = list(SKILLS_DIR.glob("*/SKILL.md")) + list(SKILLS_DIR.glob("*/references/*.md"))
    for md_file in sorted(md_files):
        rel = md_file.relative_to(REPO_ROOT)
        content = md_file.read_text(encoding="utf-8")
        for i, line in enumerate(content.splitlines(), 1):
            for match in REF_MENTION_RE.finditer(line):
                ref_name = match.group(1)
                if ref_name not in all_ref_files:
                    errors.append(f"{rel}:{i}: references/{ref_name} does not exist anywhere in skills/*/references/")


AGENTS_DIR = REPO_ROOT / "agent-sources"
AGENT_SKILLS_RE = re.compile(r"^skills:\s*(.+)$", re.MULTILINE)
LOADING_SECTION_HEADING = "## Loading the wrapped skill"
# A skill or agent that tells a model to search from a drive or home root
# spawns scans that run for hours on Windows (2026-09-24: piled-up find.exe
# processes hunting for SKILL.md). Scoped searches (`find . -name`,
# `find src/ ...`) are fine; only root-level sweeps are flagged.
FS_WIDE_SEARCH_RE = re.compile(
    r"find\s+(/|~|\$HOME|C:)(\s|$)|Get-ChildItem\b[^\n]*-Recurse[^\n]*\b[A-Z]:\\?(\s|$)|dir\s+/s\s+[A-Z]:\\?",
    re.IGNORECASE,
)


def check_agents(errors: list[str]) -> None:
    for agent_md in sorted(AGENTS_DIR.glob("*/AGENT.md")):
        rel = agent_md.relative_to(REPO_ROOT)
        content = agent_md.read_text(encoding="utf-8")
        m = FRONTMATTER_RE.search(content)
        if not m:
            errors.append(f"{rel}: no valid --- frontmatter block found")
            continue
        skills_m = AGENT_SKILLS_RE.search(m.group(1))
        if not skills_m:
            errors.append(f"{rel}: missing `skills:` naming the skill(s) this agent wraps")
        else:
            for name in (s.strip() for s in skills_m.group(1).split(",")):
                if not (SKILLS_DIR / name / "SKILL.md").exists():
                    errors.append(f"{rel}: `skills:` names {name}, which has no skills/{name}/SKILL.md")
        if LOADING_SECTION_HEADING not in content:
            errors.append(f"{rel}: missing \"{LOADING_SECTION_HEADING}\" section (see generate_agent_stubs.py)")


def check_filesystem_wide_search(errors: list[str]) -> None:
    files = list(SKILLS_DIR.rglob("*.md")) + list(AGENTS_DIR.glob("*/AGENT.md"))
    for md_file in sorted(files):
        rel = md_file.relative_to(REPO_ROOT)
        in_loading_section = False
        for i, line in enumerate(md_file.read_text(encoding="utf-8").splitlines(), 1):
            # The loading section names these commands to forbid them.
            if line.startswith("## "):
                in_loading_section = line.strip() == LOADING_SECTION_HEADING
            # Elsewhere, a line that names a banned form on purpose carries
            # an explicit `<!-- fs-search-ok -->` marker.
            if in_loading_section or "fs-search-ok" in line:
                continue
            if FS_WIDE_SEARCH_RE.search(line):
                errors.append(f"{rel}:{i}: filesystem-wide search from a drive/home root — scope it to a known directory")


# D-034: a pointer into the globally installed external rules tree is a
# live dependency on the harness this ecosystem is decommissioning (D-005).
# Historical mentions carry an explicit `<!-- d034-ok -->` marker.
EXTERNAL_RULES_RE = re.compile(r"\.claude/rules/ecc\b")


def check_external_rule_pointers(errors: list[str]) -> None:
    for md_file in sorted(SKILLS_DIR.rglob("*.md")):
        rel = md_file.relative_to(REPO_ROOT)
        if rel.parts[1] in ECC_EXEMPT_SKILLS:
            continue
        for i, line in enumerate(md_file.read_text(encoding="utf-8").splitlines(), 1):
            if EXTERNAL_RULES_RE.search(line) and "d034-ok" not in line:
                errors.append(f"{rel}:{i}: live pointer into ~/.claude/rules/ecc (D-034) — restate natively or mark historical")


# D-059: rules/*.md load into every session, so they stay short and only
# point into skills; every pointer must resolve.
RULES_DIR = REPO_ROOT / "rules"
MAX_RULE_BYTES = 2500
SKILL_NAME_RE = re.compile(r"\b([a-z0-9-]+-edho-ferdian)\b")
SKILL_PATH_RE = re.compile(r"\b([a-z0-9-]+-edho-ferdian/[A-Za-z0-9_./-]+\.md)\b")


def check_rules(errors: list[str]) -> None:
    for rule in sorted(RULES_DIR.glob("*.md")):
        rel = rule.relative_to(REPO_ROOT)
        content = rule.read_text(encoding="utf-8")
        if len(content.encode("utf-8")) > MAX_RULE_BYTES:
            errors.append(f"{rel}: {len(content.encode('utf-8'))} bytes, exceeds {MAX_RULE_BYTES} — move detail into a skill")
        for name in set(SKILL_NAME_RE.findall(content)):
            if not (SKILLS_DIR / name / "SKILL.md").exists():
                errors.append(f"{rel}: points at {name}, which has no skills/{name}/SKILL.md")
        for ref in set(SKILL_PATH_RE.findall(content)):
            if not (SKILLS_DIR / ref).exists():
                errors.append(f"{rel}: points at skills/{ref}, which does not exist")
        for i, line in enumerate(content.splitlines(), 1):
            if FS_WIDE_SEARCH_RE.search(line) and "fs-search-ok" not in line:
                errors.append(f"{rel}:{i}: filesystem-wide search from a drive/home root")


PROFILES_PATH = AGENTS_DIR / "model-profiles.json"
AGENT_TIER_RE = re.compile(r"^tier:\s*(.+)$", re.MULTILINE)
AGENT_EFFORT_RE = re.compile(r"^effort:\s*(.+)$", re.MULTILINE)
AGENT_MODEL_RE = re.compile(r"^model:", re.MULTILINE)
# (checker, checked): an agent whose job is to catch another agent's
# mistakes must rank at least as high (tier first, then effort) — a weaker
# checker waves through exactly the plausible-but-wrong output it exists
# to catch (D-060).
CHECKER_PAIRS = [
    ("code-critic-edho-ferdian", "code-reviewer-edho-ferdian"),
    ("gan-evaluator-edho-ferdian", "gan-generator-edho-ferdian"),
    ("research-fact-checker-edho-ferdian", "research-ops-edho-ferdian"),
    ("research-fact-checker-edho-ferdian", "research-worker-edho-ferdian"),
    ("opensource-sanitizer-edho-ferdian", "opensource-release-edho-ferdian"),
    ("click-path-audit-edho-ferdian", "click-path-tracer-edho-ferdian"),
]


def check_model_profiles(errors: list[str]) -> dict | None:
    """agent-sources/model-profiles.json is complete: every profile maps every
    tier to a model on every harness, and its ladders are well-formed."""
    rel = PROFILES_PATH.relative_to(REPO_ROOT)
    try:
        profiles = json.loads(PROFILES_PATH.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as err:
        errors.append(f"{rel}: unreadable ({err})")
        return None
    levels = profiles.get("effort_levels", [])
    if profiles.get("default_profile") not in profiles.get("profiles", {}):
        errors.append(f"{rel}: default_profile names no profile")
    for name, profile in profiles.get("profiles", {}).items():
        for tier in profiles.get("tiers", []):
            entry = profile.get(tier)
            if not isinstance(entry, dict):
                errors.append(f"{rel}: profile {name} has no `{tier}` tier")
                continue
            if not isinstance(entry.get("effort_shift"), int):
                errors.append(f"{rel}: profile {name}.{tier} needs an integer effort_shift")
            for harness in profiles.get("harnesses", []):
                if not entry.get(harness):
                    errors.append(f"{rel}: profile {name}.{tier} has no {harness} model")
    for harness, limits in profiles.get("model_limits", {}).items():
        for model, ceiling in limits.items():
            if ceiling is not None and ceiling not in levels:
                errors.append(f"{rel}: model_limits.{harness}.{model} = {ceiling!r} is not an effort level")
    return profiles


def check_agent_routing(errors: list[str]) -> None:
    """Every agent declares a valid tier/effort and no harness model name,
    and every checker ranks at or above the agent it checks (D-060)."""
    profiles = check_model_profiles(errors)
    if profiles is None:
        return
    tiers, levels = profiles["tiers"], profiles["effort_levels"]
    rank = {}
    for agent_md in sorted(AGENTS_DIR.glob("*/AGENT.md")):
        rel = agent_md.relative_to(REPO_ROOT)
        m = FRONTMATTER_RE.search(agent_md.read_text(encoding="utf-8"))
        if not m:
            continue  # reported by check_agents
        fm = m.group(1)
        tier_m, effort_m = AGENT_TIER_RE.search(fm), AGENT_EFFORT_RE.search(fm)
        tier = tier_m.group(1).strip() if tier_m else None
        effort = effort_m.group(1).strip() if effort_m else None
        if tier not in tiers:
            errors.append(f"{rel}: `tier:` must be one of {', '.join(tiers)} (got {tier!r})")
        if effort not in levels:
            errors.append(f"{rel}: `effort:` must be one of {', '.join(levels)} (got {effort!r})")
        if AGENT_MODEL_RE.search(fm):
            errors.append(f"{rel}: `model:` is harness-specific — declare `tier:`/`effort:` and map it in model-profiles.json")
        if tier in tiers and effort in levels:
            rank[agent_md.parent.name] = (tiers.index(tier), levels.index(effort))
    for checker, checked in CHECKER_PAIRS:
        if checker in rank and checked in rank and rank[checker] < rank[checked]:
            errors.append(f"agent-sources/{checker}: ranks below agent-sources/{checked}, which it checks — raise its tier/effort")


def check_review_dates(errors: list[str], warnings: list[str], today: datetime.date | None = None) -> None:
    today = today or datetime.date.today()
    for skill_md in sorted(SKILLS_DIR.glob("*/SKILL.md")):
        name = skill_md.parent.name
        m = FRONTMATTER_RE.search(skill_md.read_text(encoding="utf-8", newline=None))
        date_m = LAST_REVIEWED_RE.search(m.group(1) + "\n") if m else None
        if not date_m:
            errors.append(f'{name}: frontmatter needs metadata.last_reviewed: "YYYY-MM-DD"')
            continue
        try:
            reviewed = datetime.date.fromisoformat(date_m.group(1))
        except ValueError:
            errors.append(f"{name}: metadata.last_reviewed {date_m.group(1)!r} is not a real date")
            continue
        if reviewed > today:
            errors.append(f"{name}: metadata.last_reviewed {reviewed} is in the future")
        elif (today - reviewed).days > REVIEW_WARN_DAYS:
            warnings.append(f"{name}: last reviewed {reviewed} ({(today - reviewed).days} days ago) — "
                            "re-check it against current docs, then bump the date")


# Exported non-Claude copies (generated by regen_all.py, so this scans the
# generated output, not skills/). Claude Code expands a few substitutions
# inside a skill; every other host leaves them as literal text, so a fenced
# shell command that relies on one runs against a path that does not exist.
EXPORT_SKILL_DIRS = [REPO_ROOT / d for d in (
    ".agents/skills", ".hermes/skills", ".kiro/skills", ".zcode/skills",
    ".cursor/rules", ".windsurf/rules", ".devin/rules",
)]
EXPORT_SUFFIXES = {".md", ".mdc"}
CLAUDE_ONLY_RE = re.compile(
    r"\$\{?(CLAUDE_(?:SESSION_ID|SKILL_DIR|PLUGIN_ROOT|PROJECT_DIR)|ARGUMENTS)\b"
)
# $0 and $1 are deliberately not matched: in shell they are ordinary
# positional parameters (functions, scripts), so flagging them would reject
# legitimate examples.
SHELL_TAGS = {"", "bash", "sh", "zsh", "shell", "shellscript", "console",
              "powershell", "pwsh", "ps1", "bat", "cmd"}  # "" = an untagged fence
FENCE_RE = re.compile(r"^ {0,3}(`{3,}|~{3,})\s*([^\s`]*)")


def _scan_fences(text: str):
    """Yield (line_number, line) for every line inside a shell-tagged fence.

    CommonMark rules: a fence closes on a line of the same character, at least
    as long as the opener, with nothing after it. A fence inside another fence
    is content, so shell fences shown inside a `text` or `markdown` block are
    not scanned. An unclosed fence runs to the end of the file."""
    opener = None  # (char, length, is_shell)
    for i, line in enumerate(text.splitlines(), 1):
        m = FENCE_RE.match(line)
        if opener is None:
            if m:
                marker, info = m.group(1), m.group(2).lower()
                opener = (marker[0], len(marker), info in SHELL_TAGS)
            continue
        char, length, is_shell = opener
        if m and m.group(1)[0] == char and len(m.group(1)) >= length and not m.group(2) \
                and line.strip() == m.group(1):
            opener = None
            continue
        if is_shell:
            yield i, line


def check_host_compat(errors: list[str], export_dirs: list[Path] | None = None) -> None:
    """No Claude-only substitution inside fenced shell in an exported copy.

    A missing or empty export directory, or a run that scans no file, is an
    error: a check that scanned nothing must not pass."""
    scanned = 0
    for export_dir in (EXPORT_SKILL_DIRS if export_dirs is None else export_dirs):
        files = sorted(f for f in export_dir.rglob("*") if f.suffix in EXPORT_SUFFIXES) if export_dir.is_dir() else []
        try:
            shown = export_dir.relative_to(REPO_ROOT)
        except ValueError:
            shown = export_dir
        if not files:
            errors.append(f"{shown}: export directory is missing or holds no .md/.mdc files — run regen_all.py")
            continue
        for md_file in files:
            scanned += 1
            try:
                rel = md_file.relative_to(REPO_ROOT)
            except ValueError:
                rel = md_file
            for i, line in _scan_fences(md_file.read_text(encoding="utf-8")):
                m = CLAUDE_ONLY_RE.search(line)
                if m and "claude-only-ok" not in line:
                    errors.append(f"{rel}:{i}: Claude-only substitution `{m.group(0)}` in fenced shell of an exported copy — "
                                  "resolve it to a path or `$(pwd)`, or mark the line `claude-only-ok`")
    if not scanned and not errors:
        errors.append("host-compat: no exported file was scanned")


def check_no_root_agents_dir(errors: list[str]) -> None:
    if (REPO_ROOT / "agents").exists():
        errors.append("agents/: plugin sync scans this folder; agent sources belong in agent-sources/")


def main() -> int:
    errors: list[str] = []
    warnings: list[str] = []
    check_rules(errors)
    check_frontmatter_and_description(errors)
    check_ecc_mentions(errors)
    check_broken_references(errors)
    check_no_root_agents_dir(errors)
    check_agents(errors)
    check_agent_routing(errors)
    check_filesystem_wide_search(errors)
    check_external_rule_pointers(errors)
    check_review_dates(errors, warnings)
    check_host_compat(errors)

    for w in warnings:
        print(f"WARNING: {w}")
    if errors:
        print(f"FAILED — {len(errors)} issue(s):\n")
        for e in errors:
            print(f"  - {e}")
        return 1

    skill_count = len(list(SKILLS_DIR.glob("*/SKILL.md")))
    print(f"OK — {skill_count} skills validated, no issues.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
