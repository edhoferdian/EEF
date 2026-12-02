---
name: skill-audit-edho-ferdian
description: >-
  Audit this repo's skills/ for staleness, redundancy, broken
  cross-references and weak descriptions (not the ~/.claude setup: that is
  config-hygiene). Use for "audit skill saya", "cek skill yang sudah
  dibuat", "ada yang redundan gak", "skill mana yang basi".
metadata:
  last_reviewed: "2026-10-29"
---

# Skill Audit — Edho Ferdian Mode

For pre-creation search, quality bar, and compliance testing of a single
skill, see `skill-authoring-edho-ferdian` instead — this skill only runs
periodic checks across the whole `skills/` tree.

## Scope reframe — read this first, it is the most important thing here

**This skill audits this repo's own `skills/` directory (`ekosistem-edho-ferdian/skills/*`,
every skill folder there, however many there are now) — and nothing else.**

It does **not** audit:

- A globally-installed agent harness (`~/.claude/agents`, `~/.claude/skills`
  from any external package, or any externally-managed directory). Auditing
  the local agent harness configuration for reliability, cost, and
  throughput of such an install is explicitly not this ecosystem's concern;
  per this project's own decision record (D-005), any such install here is
  treated as temporary scaffolding being replaced by native skills, not a
  target to keep healthy.
- This repo's own `project-memory/` (where gap analyses, decision register,
  and porting decisions like this one live). That's process history — this
  skill's target is the *product* of that process (`skills/*`), not the
  planning trail that produced it.
- The unrelated `Skill-Ekosistem-Edho` folder (a leftover from a prior
  session mistakenly conflated with this ecosystem — see D-011 in
  `01-decision-register.md`). It is a different project; never scan it.

If you ever catch yourself pointing a grep at `~/.claude/agents/*.md`, at
`project-memory/`, or at a sibling `Skill-Ekosistem-Edho` folder while
running this skill, stop — you have drifted out of scope. This is a full
reframe of the general idea of periodically auditing a growing collection of
configuration artifacts, not built by porting a single external source with
find-and-replace on the target path. There is nothing external-source-
specific left for this skill to depend on at runtime.

## What it actually checks

Four categories, defined in full (mechanics, severity rules, and worked
detection steps) in **`references/audit-checklist.md`** — read it now,
don't re-derive the categories here:

1. **Staleness** — a skill whose `Adapted from <source>, fetched <date>`
   provenance line is old and the file hasn't been meaningfully revisited
   since.
2. **Redundancy** — two skills whose descriptions/trigger phrases overlap
   enough that either could plausibly be loaded for the same request, with
   no stated boundary between them.
3. **Broken cross-references** — a `SKILL.md` or `references/*.md` pointing
   at a `references/*.md` file or a sibling skill directory that no longer
   exists.
4. **Description quality** — a `description:` frontmatter field too vague
   to trigger reliably, or too broad and now competing with a neighbor.

## Workflow

1. **Enumerate the target.** List every `skills/*/SKILL.md` under this
   repo's own `skills/` directory (confirm this is the repo root you're in
   before scanning anything — see the scope reframe above). This is the
   entire universe for this audit; nothing outside this repo's `skills/`
   is in scope.
2. **Run each category from `references/audit-checklist.md`, in the order
   it specifies** — staleness and broken cross-references first (cheap,
   mechanical, grep-and-date), then redundancy and description-quality last
   (need actual reading and judgment, and benefit from having the fast
   findings already in hand as context).
3. **Produce the report** in the format below.
4. **Do not fix anything unless asked.** This skill's job is to surface
   findings with enough evidence that the user (or a follow-up editing
   pass) can act on them — not to silently rewrite descriptions or delete
   files mid-audit. If the user asks you to fix a specific finding
   afterward, do that as an explicit follow-up action, not folded into the
   audit itself.

## Report format

Lead with a summary table, then per-skill findings — this mirrors the
severity-table-then-detail pattern `audit-checklist.md` already implies
with its per-category severity levels, so the report reads consistently
with how the checklist itself is organized.

```markdown
# Skill Audit Report — Ekosistem Edho Ferdian

**Date:** {date}
**Skills scanned:** {count}

## Summary

| Skill | Staleness | Redundancy | Broken refs | Description quality |
|---|---|---|---|---|
| {skill-name} | OK / MEDIUM / HIGH | OK / MEDIUM / HIGH | OK / HIGH | OK / MEDIUM |

## Findings

### {skill-name}

- **[STALENESS — MEDIUM/HIGH]** {provenance line, fetch date, git-modified
  date, which staleness signal fired (never-revisited vs. silently-diverged),
  and whether the original source was spot-checked}.
- **[REDUNDANCY — MEDIUM/HIGH]** overlaps with `{other-skill}` on
  {specific shared phrase/domain}; {boundary statement found, or "no
  boundary statement found in either skill"}.
- **[BROKEN REF — HIGH]** `{file}` references `{missing-path}`, which does
  not exist.
- **[DESCRIPTION — MEDIUM]** {vague: no concrete trigger phrases / too
  broad: overlaps `{other-skill}`'s claimed territory}.

## Clean

{Skills with zero findings across all four categories — list by name, no
detail needed.}

## Recommendation

{Prioritized punch list: HIGH findings first (broken refs, severe
redundancy), then MEDIUM (staleness, vague descriptions) — same severity
weighting `audit-checklist.md` already defines per category.}
```

A skill with zero findings across all four categories goes in **Clean**,
not into an empty row of the findings section — don't pad the report with
"no issues found" boilerplate per skill.

## Worked examples

`references/worked-audit.md` — one audit pass: scope check, mechanical scripts, judgment, report excerpt.

`references/audit-scripts.md` — inventory, description quality, trigger overlap, broken references, reachability and staleness scripts. Read it when doing the work, not before routing.

## Usage

| You say | What runs | Parameters |
|---|---|---|
| "audit skill saya" | all four categories over `skills/*/SKILL.md` | none |
| "ada yang redundan gak?" | Redundancy, plus the trigger-overlap script | `category` |
| "skill mana yang basi?" | Staleness first, then description quality | `category` |
| "cek link antar skill, ada yang putus?" | Broken cross-references | `category` |
| "audit lagi, cuma yang berubah" | quick scan by mtime (`skill-authoring` §5) | `scan` |

| Parameter | Required | Allowed values | Default |
|---|---|---|---|
| `category` | no | staleness, redundancy, broken refs, description quality | all four, cheap mechanical ones first |
| `scan` | no | full, quick (changed files only) | full; quick needs a previous run |
| `fix` | no | only when you ask, as a follow-up | off: the audit reports, never edits |

Scope is always this repo's `skills/`, never `~/.claude` (that is
`config-hygiene`). Output: a summary table of skill by category, findings
per skill with evidence, a Clean list and a prioritized recommendation.
Worked example: `references/worked-audit.md`.

## Hands off to (fixed — see skill-authoring-edho-ferdian §11)

When the work reaches one of these, load that skill with the Skill tool
and follow it — don't write its part from memory.

- Writing or fixing a skill → `skill-authoring-edho-ferdian`
- The ~/.claude setup rather than this repo → `config-hygiene-edho-ferdian`

## Language routing (fixed — see skill-authoring-edho-ferdian's canonical contract)

Communication to the user in Bahasa Indonesia; the findings/recommendation
report in English, matching the `SKILL.md` prose it audits. Full contract:
`skill-authoring-edho-ferdian` §7.

## Provenance

This is a full reframe of the general idea of periodically auditing a
growing collection of configuration artifacts, not built by porting a
single external source. A tool that audits a live agent harness install for
reliability/cost/throughput would keep only the general shape of
"systematically audit a growing collection of configuration artifacts for
drift and redundancy"; this skill replaces everything else: the target
(this repo's own `skills/*`, never a globally-installed harness, this
repo's `project-memory/`, or the unrelated `Skill-Ekosistem-Edho` folder),
the four finding categories (staleness, redundancy, broken cross-references,
description quality), and the report format. It has no external command
dependencies at runtime — everything it needs lives in this repo.

## Rules

- Scope is this repo's own `skills/*` only. Never treat a globally-installed
  agent harness, this repo's `project-memory/`, or the unrelated
  `Skill-Ekosistem-Edho` folder as in-scope for this skill's findings.
- Evidence or it's not a finding — every finding cites a concrete file,
  line, or provenance date, same standard `code-review-edho-ferdian` holds
  its own findings to.
- Intentional layering (a skill that explicitly states it's a lens on top
  of another, or a phase-handoff, or a consolidation-with-references) is
  not redundancy — don't flag architecture the repo already uses on
  purpose. See `references/audit-checklist.md` §2 for the exact test.
- A path that resolves is fine even if its content might be stale — that's
  a staleness finding (§1), not a broken-reference finding (§3). Keep the
  two categories separate even when they land on the same file.
- Report first, fix only on request.
