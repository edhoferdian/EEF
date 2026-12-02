# Module Regression Ledger — rerun the consumers, not just the module

Use when a repository has three or more interdependent modules, or a change to
module A has already broken B. For a small repo with no cross-module
dependencies this is overhead; do not create one.

## The ledger

One file, `REGRESSION.md`, at the repo root or under `docs/`, linked from the
project's instruction file so it is not orphaned. Three required fields per
module:

```markdown
## Module 03 — Shop data cleaning
Downstream consumers: 05-aggregation, 07-final-export
Dependency evidence: `salak query importers src/m03/clean.py` (or the command used)
Acceptance command: `pytest tests/test_03.py && python scripts/reconcile.py --module 03`
Propagation rule: external behavior change -> run 05 and 07; internal-only change with a green module check -> downstream may be skipped
```

1. **Downstream consumers come from evidence, not memory.** When Salak is
   present, run `salak check .` then `salak query importers <file>` (exit 2
   means that edge kind is not tracked, so an empty answer proves nothing; fall
   back to a reproducible import or call scan and record the command). Never
   hand-edit an edge without evidence, and refresh lists when dependencies
   change. See `dev-kickoff-edho-ferdian/references/salak-integration.md`.
2. **Acceptance command** is an executable exit code: tests, a reconciliation
   script, a golden-sample diff. Prefer reconciliation against external facts
   (totals, golden files) over assertion-only checks; they are harder to weaken
   by accident. Model review never replaces the exit code.
3. **Propagation rule:** which consumers rerun after a change, and when an
   exemption is justified (state the reason).

## After a change

1. Identify the changed module and whether external behavior changed.
2. Run its acceptance command, then every consumer the propagation rule names.
3. Delivery requires every command to pass. Report each command and its exit
   code; a skipped consumer is named with the reason.

## Boundaries

The ledger says *what reruns*. What must be protected and the evidence for it
belong in the test registry (`test-registry-and-evidence.md`); the ledger
references stable TEST-IDs, never copies rules.

## Usage

**Loads when:** a change crosses module boundaries, a downstream consumer broke
silently, or the user asks which tests to rerun after touching a module.

**Example invocations**
- "Habis ubah modul 03, apa saja yang harus dites ulang?"
- "Set up a regression ledger for these five packages."
- "Update the downstream list for the billing module."

| Parameter | Required | Values | Default |
|---|---|---|---|
| module | optional | name or path; omit to create the whole ledger | all modules for `create`; the changed one for `audit-change` |
| mode | optional | `create`, `audit-change`, `refresh-deps` | `audit-change` if a ledger exists, else `create` |
| dependency_source | optional | `salak`, `scan-command` | `salak` when on PATH |

**Worked example.** Change: `clean.py` now drops rows with a null shop id.
That is an external behavior change. `salak query importers` lists
`aggregate.py` and `export.py`. Run module 03's command, then 05 and 07:
`pytest tests/test_03.py` exit 0, `reconcile --module 05` exit 1 (totals no
longer match golden), which is the regression the module-only run missed.
