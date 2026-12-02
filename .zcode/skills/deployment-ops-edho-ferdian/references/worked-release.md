# Worked release: v1.8 to production on a VPS

Illustrative run of Steps 1, 2, 4, 5 and 7. Hostnames and versions are
placeholders; configs to adapt are in `pipeline-examples.md`.

## The ask

"Siap rilis v1.8 ke production? Stateless API di Docker Compose pada satu
VPS, ada satu migration tambah kolom nullable."

## Step 1: strategy

Stateless app, backward-compatible schema (the new column is nullable), no
need for double capacity: **rolling**. Canary is rejected because no metric
gate is named. Rollback is written down before anything else: redeploy the
previous image tag (`scripts/deploy.sh production <previous-image>`).

## Step 2: pipeline gates

Confirm CI runs lint, typecheck, unit tests, security scan and build in
that order, and that the deploy job is guarded to `main` with a manual
approval. Evidence: `.github/workflows/deploy.yml` and the latest run on
the release commit, which must be green.

## Step 4: readiness verdict

Evidence checked (local first):

```bash
git status --short --branch
git diff --stat origin/main...HEAD
```

plus the migration file, the health endpoints and the rollback note.
Missing evidence: the launch-critical checkout path has no E2E run.

> Production audit: 78/100, launchable with caveats. Rollback is written and
> the migration is additive; capped at 84 because the checkout path was never
> tested end to end.

## Step 5: deploy, then watch

Deploying to production needs your explicit yes first. After the yes:

```bash
scripts/deploy.sh production ghcr.io/example/api:v1.8
scripts/smoke.sh https://api.example.com
curl -fsS https://api.example.com/readyz
```

"Deployed" is not "healthy": watch 30 minutes (sustained mode) and report
deltas of error rate and p95 latency against yesterday's baseline, dated.

## Step 7: if it breaks

Mitigate first: if the error rate climbs, redeploy the previous tag, then
re-run the same smoke check that showed the breakage. Diagnose with service
restored, then write the postmortem.

## Report

```text
Release v1.8: deployed 14:05, smoke OK, readyz 200
Watch 30 min: 5xx 0.2% (baseline 0.2%), p95 310 ms (baseline 305 ms)
Open: checkout E2E still missing
```
