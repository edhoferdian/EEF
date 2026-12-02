# Worked Example: one config-hygiene pass

## The ask

"Sesi Claude gue lambat mulai dan ~/.claude berantakan. Audit setup gue."

## Step 1: scan (read-only)

All nine channels, using the scripts in `references/inventory-scripts.md`.
Nothing is changed in this step. The scripts only read under `~/.claude`.

## Step 2: ranked candidates

Capped at about 20; the table below shows an excerpt.

| # | Channel | Item | Signal | Confidence | Size |
|---|---|---|---|---|---|
| 1 | Hooks | `hooks/old-format.sh` | referenced by no hook config | high | 2 KB |
| 2 | MCP | `chat-search` server | fails to connect on start | high | n/a |
| 3 | Permissions | `Bash(git status:*)` | already covered by `Bash(git:*)` | high | n/a |
| 4 | Skills | `legacy-deploy/` | same name as an installed plugin skill | medium | 14 KB |
| 5 | Caches | `file-history/` | 40 days old, large | low | 310 MB |
| 6 | Context | `big-mcp` tool definitions | largest always-loaded line item | review | n/a |

Merely old items (row 5) are low confidence and are shown as such, not at
the same severity as broken ones.

## Step 3: confirm one by one

For each item the evidence is shown, then `[y/n/skip]`. Example for row 3:
the exact entry, the wildcard that covers it, and the sentence "removing
this changes nothing that is currently allowed". The answer is `y`. Row 5
gets `skip`. There is no way to approve rows together.

## Step 4: soft-delete and log

- Row 1: renamed to `old-format.sh.disabled`.
- Row 3: `settings.json` backed up first, the entry recorded verbatim in
  `gc_log.md`, then removed from the `allow` array.

Log entry (one per change): date, item, reason, undo command.

## Step 5: verify and report

Run the inventory script again and compare with Step 1: the permission
count drops by one, the hook dir has one fewer live script, and the session
start does not error. Report: what was reclaimed, which channels are
healthy, items skipped and why, and a next review date about 30 days out.
Nothing was permanently deleted; the `.disabled` file is removed only after
a working session shows nothing broke.
