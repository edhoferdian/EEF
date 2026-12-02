# Worked Authoring — "ada skill buat X gak?"

One request through §1, §2 and §6. `X` is a placeholder; the commands are
this repo's own (see `.claude/rules/eef-dev.md`).

## The ask

"Ada skill buat bikin changelog dari commit? Kalau belum, bikin."

## Step 1 — §1 search, cheapest source first

```bash
rg -il "changelog" skills/*/SKILL.md
```

A near-match in `git-and-release-ops` (releases and changelogs). Verdict:
**fold**, not a new skill. The new material becomes a `references/*.md`
under that skill. If the user had said to skip the search, say so and go on.

## Step 2 — Artifact form

A repeated pattern a human triggers at a known moment is a command; one that
should fire from a description is a skill; this is neither alone, since it
extends an existing skill's workflow. So: a reference file, no new
top-level skill.

## Step 3 — §2 the bar, for the file you touch

- Description unchanged unless it must name a new trigger; at most 450
  characters (CI enforces it).
- The boundary with `git-and-release-ops` is already stated; keep it.
- Reference split by lens, with the SKILL.md pointing to it.

## Step 4 — Wire and generate

Edit only the source under `skills/`, then:

```bash
python scripts/validate_skills.py
python scripts/regen_all.py
python scripts/regen_all.py --check
```

Generated files (`dist/`, `CATALOG.md`, `AGENTS.md`) come from regen, never
by hand.

## Step 5 — §6 package check

```bash
python scripts/package_skills.py --check
```

The dry run is what CI's `dist-sync` job uses. Never hand-zip a skill.

## Report

State what was inspected (the search result), what changed locally (the one
reference file and its pointer), what was verified locally (the commands
above, with results), and that nothing is committed or pushed until asked.
