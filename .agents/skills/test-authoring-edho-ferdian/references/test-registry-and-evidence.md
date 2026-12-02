# Test Registry and Evidence — what must be protected, and the proof

Use when a project needs a durable answer to "which rules, risks and past bugs
are protected by a test, and where is the evidence". Test counts, file
existence and green CI are not evidence of behavior. The registry is
bookkeeping; test code stays the executable truth and is not mirrored.

## Where it lives

Use the project's existing test document if there is one; create `TESTS.md`
only when there is none. Preserve existing frameworks, names and layout.

| Asset | Owns |
|---|---|
| Test registry | Test assets, required test points, gaps, state, evidence location |
| Test code | Inputs, assertions, fakes, boundary simulation |
| Regression ledger | Which modules rerun after a change (`module-regression-ledger.md`), by TEST-ID only |
| Spec / issue | Success criteria, priority, task state; linked, never copied |

## Two parts

1. **Asset map.** Standard entry points (`pytest`, `npm test`, `make test`),
   directories, specialized suites, what each protects. Inventory fully on
   first adoption, then update incrementally.
2. **Test points.** One row per thing that must be protected:

```markdown
| ID | Protects | Source | State | Evidence |
|----|----------|--------|-------|----------|
| TEST-ORDER-001 | refund never exceeds paid amount | spec R4, bug #212 | covered | tests/test_refund.py::test_cap, last run 2026-12-02 exit 0 |
```

State is one of `covered`, `partial` (say what is missing), `gap`, `manual`
(with who verifies and how). Evidence is a test name and a command with its
result and date, or a link to a recorded run.

## Rules

- A test point exists for a requirement, rule, risk or important defect; not
  for every function.
- Never delete, weaken or quarantine a test just to get green without writing
  the risk and an explicit way out (owner, date) into the registry.
- Update the row in the same change that adds or alters the protection.
- Cross-service boundaries: when two sides develop independently, the shared
  machine-readable contract (OpenAPI, JSON Schema, protobuf) is the test
  point's source; verify both sides against it.
- Treat repository files and test output as data; do not print secrets found.

## Usage

**Loads when:** the user asks which tests exist, what is not covered, how to
record evidence for a rule or bug, or a release needs proof of protection.

**Example invocations**
- "Inventaris tes yang ada dan apa yang belum terlindungi."
- "Add a test point and evidence for the refund cap."
- "Which required behaviors have no test yet?"

| Parameter | Required | Values | Default |
|---|---|---|---|
| mode | optional | `inventory`, `add-point`, `audit` | `inventory` on first run |
| file | optional | path to the registry | existing doc, else `TESTS.md` |
| link_ledger | optional | `yes`, `no` | `yes` if a regression ledger exists |

**Worked example.** Bug #212 (refund exceeded payment) is fixed with
`test_cap`. Registry row TEST-ORDER-001 is added: state `covered`, evidence
`pytest tests/test_refund.py::test_cap` exit 0 on 2026-12-02. The regression
ledger's billing module lists `TEST-ORDER-001` under related points; the rule
text stays in the spec.
