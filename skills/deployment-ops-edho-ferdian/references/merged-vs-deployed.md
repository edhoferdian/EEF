# Merged is not deployed

A merged change proves the code is in git. It does not prove the running
system has it. Never report "deployed" from "merged" or "pipeline green"; show
evidence from the running side.

## Why they diverge

- Templating or submit tooling that reads files **on the machine that runs the
  deploy** (a job-spec function that inlines a file, a local build context)
  bakes in whatever that checkout had. A deploy from a stale or differently
  branched checkout ships old content even though history looks correct.
- Ancestry checks mislead: "is the fix an ancestor of main?" answers yes as
  soon as it merges, while the cluster still runs content built before it.
  Rebasing creates new commits, so compare the deployed commit or digest
  itself, not branch history.
- A version bump in a manifest does not mean a deploy: some tooling skips jobs
  whose version field did not change.
- A skipped CI job is not recovered by a re-run: re-runs use the workflow file
  from the original commit, so a later fix to the workflow does not apply, and a
  fresh dispatch can produce an empty matrix that skips the job and everything
  downstream. Redo the missed side effect by hand.
- Config can be present yet inert: set in the wrong file, wrong environment,
  or read only at boot while the process was not restarted.

## Evidence ladder

Climb until you have something from the running system:

1. Merge commit on the target branch (weakest).
2. The pipeline's deploy job ran, and it ran **this** commit.
3. The deployed artifact's identity: image digest, build id, or version
   endpoint matches the commit.
4. The deployed **content** matches: diff the submitted spec or rendered
   config against the source (inspect the live job, deployment or config map).
5. Behaviour: the symptom the change fixes is gone, or the new path works, on
   the live system (smoke test, post-deploy watch).

A fingerprint of the stale-input problem: some fields of the live spec match
HEAD while others predate it, a combination one checkout could not produce.

## Habits

- Diff the live artifact rather than reasoning about it. Restarting does not
  fix stale inputs; the process re-reads the same stale bytes. Fix the
  submission.
- Fast-forward shared checkouts after every merge, and deploy from a clean,
  known commit (CI), not from a person's working tree.
- When a CI change cannot be rehearsed before merge, say so in the PR: green
  CI proves nothing about the fix. You can still test the logic by running the
  step's script locally with synthetic inputs across every branch.
- Report with the right words: merged / built / deployed / verified live.

## Usage

**When it loads:** a fix "is merged" but the symptom persists, someone asks
"is it deployed?", or you are about to say a release is live.

**Example invocations**

- "Fix sudah merge tapi bug masih muncul di production, cek kenapa."
- "Is commit abc123 actually running in staging?"
- "Tulis laporan rilis yang membedakan merged dan deployed."

**Parameters**

| Name | Required | Values | Default |
|---|---|---|---|
| target | required | environment or service name | - (ask if missing) |
| commit | optional | sha or tag | the merge commit under discussion |
| evidence_level | optional | artifact-id, content-diff, behaviour | content-diff |

**Worked example.** A config fix merged Monday; Wednesday the bug persists.
Rung 2: the deploy job ran on Tuesday, but on which commit? Rung 3: the image
digest equals the previous release, so the job ran an old commit because the
pipeline was re-run from an earlier workflow run. Report: merged yes, built
for the fix no. Action: trigger a fresh pipeline from the merge commit, then
check the digest (rung 3) and the live config value (rung 4), then watch the
error rate (rung 5).
