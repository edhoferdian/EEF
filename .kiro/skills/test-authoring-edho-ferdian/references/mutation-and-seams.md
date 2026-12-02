# Mutation and Seams — prove a test can fail

A green test proves nothing until you have seen it go red for the right
reason. This file is the method for that, and for choosing where tests sit.
`regression-testing.md` covers the bug-fix case (revert the fix); this is the
general form.

## Mutate the source, require a red

1. **Green baseline first**, in the same harness and command you will mutate
   under. A command that never ran (wrong shell quoting, missing runner, exit
   127) fails exactly like a caught mutation.
2. **Back up the file**, then make one deliberate break: flip a condition,
   delete the guard, change the constant. One claim per mutation: a route's
   auth check and its scope check are separate claims, and a test for one says
   nothing about the other.
3. **Confirm the edit applied and sits on the path the test runs.** Replace an
   exact, unique string and fail if it is missing or appears twice; show the
   diff. A mutation on dead code or a mocked branch "survives" for the wrong
   reason.
4. **Run the tests; judge by exit code.** Non-zero = killed (the test is
   load-bearing). Zero = survived: the test is decoration. Capture output and
   the exit code from the same run; `cmd | tail` reports the pipe's status.
5. **Restore from the backup copy and verify byte equality** (`cmp`). Never
   `git checkout -- <file>` on uncommitted work: it restores from the index
   (the staged version, or HEAD when nothing is staged) and wipes the rest of
   your edits to that file.
6. Fix survivors by strengthening the assertion, then mutate again.

## Choosing seams

A seam is where a test touches the system. Prefer a public interface, route or
command over a private helper; one existing high seam over several new low
ones. Before writing specs, list the seams you will test at and, per seam, what
a test there catches and what it misses. A spec at an unlisted seam is a
review finding.

## When tests are written by another agent

Two dispatches: one writes only the spec (expected to fail, API pinned in the
brief); you run it and confirm the right red; a fresh agent then implements
without editing the spec. Verify the spec is unchanged by comparing file hashes
(`git hash-object`), not by reading diff stats. If a change renames a string
the tests pin (an index, constraint or enum name), grep the specs and exempt
them explicitly.

## What this does not replace

It samples; it does not measure coverage. Do it on the claims that matter
(money, auth, data loss), not on every line.

## Usage

**Loads when:** the user wants confidence that tests actually protect
something, a suite is green but a bug shipped, or an agent wrote the tests.

**Example invocations**
- "Tesnya kebanyakan hijau, buktikan ini beneran menjaga."
- "Mutate the discount rule and tell me which tests notice."
- "Cek apakah spec ini bisa gagal."

| Parameter | Required | Values | Default |
|---|---|---|---|
| target | required | file and the claim to break | none |
| test_command | required | the exact command | detect from the project; confirm green first |
| mutations | optional | integer | `1` per claim |

**Worked example.** Claim: "orders over 100 get 10% off" in `price.py:31`.
Baseline: `pytest tests/test_price.py` exit 0. Mutation: `> 100` to `>= 100`.
Tests still exit 0: survived, because no test uses exactly 100. Add a boundary
case (100 stays full price), rerun the mutation: exit 1, killed. File restored,
`cmp` equal.
