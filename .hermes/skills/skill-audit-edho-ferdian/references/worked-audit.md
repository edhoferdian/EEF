# Worked Audit — one pass over `skills/`

An audit run end to end. Skill names below are placeholders (`<skill-a>`,
`<skill-b>`), and the findings are shaped examples, not claims about real
skills.

## The ask

"Audit skill saya: ada yang redundan atau basi?"

## Step 1 — Scope check

Confirm the working directory is this repo and list the universe:

```bash
ls skills/*/SKILL.md | wc -l
```

Nothing outside `skills/` is in scope; `~/.claude` is `config-hygiene`.

## Step 2 — Mechanical checks first

```bash
python scripts/validate_skills.py
python scripts/measure_context.py --max-desc-chars 450 --listing-chars 14000
```

Then the inventory, trigger-overlap and broken-reference scripts from
`audit-scripts.md`. They produce evidence; the judgment comes after.

## Step 3 — Judgment, in the checklist's order

Staleness and broken references first, redundancy and description quality
last, with the fast findings in hand. Redundancy example: `<skill-a>` and
`<skill-b>` share the phrase "check my setup"; read both bodies for a stated
boundary. A stated boundary is intentional, not a finding.

## Step 4 — Report (excerpt)

```markdown
## Summary
| Skill | Staleness | Redundancy | Broken refs | Description |
|---|---|---|---|---|
| <skill-a> | MEDIUM | OK | HIGH | OK |

## Findings
### <skill-a>
- **[BROKEN REF — HIGH]** a reference file mentions a sibling reference file
  that does not exist (output of the reference script).
- **[STALENESS — MEDIUM]** provenance fetched long ago, not revisited
  since; original source not spot-checked.

## Clean
<skill-c>, <skill-d>
```

## Step 5 — Stop

No file is edited. The recommendation lists HIGH first. A fix is a separate
follow-up the user asks for; for one skill that is `skill-authoring`.
