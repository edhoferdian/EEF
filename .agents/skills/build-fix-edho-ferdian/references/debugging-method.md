# Debugging method — when the code builds but behaves wrong

`build-fix` normally repairs builds that do not compile or start. Use this
reference when the build is green and the **behaviour** is wrong: a failing
test, a 500 for some users, a wrong number, a flaky run, something slow. The
rule that governs both: find the cause before touching the fix, and prove the
fix with the same check that showed the bug.

## 1. Stop, keep the evidence

Stop adding changes. Save the error output, the logs, the exact command and
input. In a live incident mitigate first (roll back, flip the flag, block the
bad traffic) and capture state **before** any restart, because a restart erases
the evidence. Root-cause afterwards.

## 2. Check the instrument before believing it

Many long debugging sessions end with "the measurement was wrong, not the
system". Before forming a theory about the code, show that the thing reporting
the failure can report at all.

- Ask: what would this tool show if the system were healthy? If the answer is
  "the same thing", it cannot support your conclusion.
- Test the detector on a known-good case first. A grep with a broken pattern
  finds nothing; a test run that collected zero tests exits green. Check the
  **count**, not only the exit code.
- A query against an index that lags ingestion proves nothing about the last
  minute. A service listed in a dashboard because its SDK connected has not
  proved it emitted anything.
- Raising a limit twice to "fix" it is the sign you are guessing.

## 3. Scope the symptom

Write the symptom in two sentences before opening any file.

| Question | Why it matters |
|---|---|
| When did it start (timestamp)? | turns into a deploy, config change or dependency release |
| Who sees it: everyone, one tenant, one role, one region, one device? | narrows the layer |
| What fraction: always, 1%, intermittent? | "intermittent" means a discriminator you have not found |
| Exact behaviour vs expected behaviour? | 500, hang, wrong data and late data point at different layers |

Then name which **layer owns** the symptom. The tool that printed the error is
often innocent. Confirm the input actually arrived before debugging the
machine: a pipeline reporting nothing may be healthy with an empty inbox.
A symptom that changes between runs with no code change points to ordering and
shared state, not drift. A sudden cliff of skipped tests (not failures) points
at the environment. "Cannot reproduce, and the tool works now" means the
environment changed: compare the report's timestamp with the config's git log.

## 4. Build a red loop

One command that you ran and watched go red on the **exact** symptom, not a
neighbouring failure. No red loop, no hypotheses. Make it tight (seconds,
deterministic, unattended). Cheapest shapes that reach the bug: a failing test,
a `curl` against the running service, a CLI call diffed against expected
output, a replayed request, a throwaway harness around one function, a bisect
script, a differential run (old build vs new on the same input).

| Bug class | What to do |
|---|---|
| Flaky | raise the reproduction rate: loop the trigger 100 times, add load, narrow the timing window |
| Timing-dependent | inject sleeps, run in parallel |
| Environment-dependent | diff versions, environment, and data (empty vs populated) |
| State-dependent | run in isolation vs after other operations; check shared caches and singletons |

If no loop can be built from here, stop and ask for what is missing (access, a
log, a dump, permission to run something) instead of debugging blind.

## 5. Localize and reduce

For a regression run `git bisect run <test command>`; it answers "which
commit" faster than reading. Then reduce: remove one element at a time (a
field, a config line, a step, a dependency), re-run, keep the cut only if it
stays red. Done when every remaining element is load-bearing.

## 6. Hypotheses

- Write three to five hypotheses as **predictions**: "if X is the cause,
  changing Y makes the bug disappear". Most likely first. Change one variable
  per probe. A hypothesis with no prediction can never be ruled out.
- A theory that explains only some observations is not the cause. Require it
  to cover every observation, including the awkward ones.
- With two candidate mechanisms, find the one artifact that separates them.
- Two failed fixes resting on the same assumption: test the assumption
  directly before a third attempt.
- A dismissed hypothesis that returns with new evidence gets a fresh check; the
  old "ruled out" was against the old evidence.
- Prefer read-only observation first; the probe can be the fix.
- Verify library behaviour against the installed source or current docs, never
  from memory. When an error names a missing symbol, read the symbol table.

## 7. Fix, then prove

1. Write the failing regression test first (`test-authoring-edho-ferdian`) and
   watch it fail for the right reason.
2. Fix the cause, not the symptom. Before editing a shared function, find every
   caller; the caller list is what else your change affects.
3. Run the red loop again (green), then the wider suite. Report the command and
   its output.
4. Resist the common biases: "we saw this last week, same thing"; "it cannot be
   X" (look anyway); "obviously the cache"; the survivor view where only
   successful requests reach your log; blaming whatever changed last when
   several things changed in the window.

## Usage

| You say | Parameters |
|---|---|
| "tes ini gagal, cari akar masalahnya" | `symptom` (required), `repro_command` (optional, default: none yet), `layer_hint` (optional, default: unknown) |
| "endpoint ini 500 buat sebagian user" | `symptom` (required), `mode` (optional: `incident` or `stable`, default: asked once), `window` (optional start time) |
| "kadang gagal, kadang lolos" | `trigger` (required), `runs` (default 100), `isolate` (default off) |

## Worked example

Report: "POST /orders returns 500 for some users since this morning."

1. **Mode:** stable bug, not an outage (error rate 2%). **Scope:** started 09:10
   (a deploy at 09:05), only users with a saved coupon, always, not
   intermittent. Layer: the order service, not the gateway that printed the 500.
2. **Instrument check:** the error counter is fed by the gateway; confirmed the
   service log shows the same stack trace, so the tool is reliable.
3. **Red loop:** `curl` with a recorded coupon user's payload goes red in one
   second.
4. **Hypotheses:** (a) the new coupon-rounding code throws on a null discount
   (predict: removing the coupon makes it pass); (b) a migration left a null
   column (predict: the row has null); (c) the gateway timeout (predict: slow,
   not 500).
5. **Probe:** the payload without a coupon passes; the row's discount is null.
   (a) and (b) both fit, so read the diff: the deploy started writing `null`
   instead of `0` for "no discount". Cause found.
6. **Fix and proof:** regression test with a null discount fails, then passes
   after the fix; the red loop is green; wider suite green.
