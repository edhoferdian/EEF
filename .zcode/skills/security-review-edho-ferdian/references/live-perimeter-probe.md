# Live Perimeter Probe — what a deployed edge shows, safely

*Provenance: written for this skill in its own words (added 2026-12); it is an original method note, not a copy of another document.*

Load this when the user asks to check a **running** site, staging host or
CDN edge (pre-launch perimeter check, "cek header produksi", cache or CORS
suspicion). Source review cannot see what a proxy or CDN strips, adds or
caches; this probes the public surface with a few bounded requests. It feeds
**leads** into the normal severity scale and Needs validation; it is never a
full OWASP assessment.

## What it cannot establish

A clean perimeter says nothing about object-level authorization, tenant
isolation, session lifecycle, MFA, injection, SSRF, race conditions or the
internal audit pipeline. Report those as **unverified by perimeter
probing** unless source review or authenticated tests cover them.

## Safety contract (every probe obeys it)

1. **Authorization first.** Only probe a host the user owns or has said in
   chat they may test. Staging beats production. The hostname never goes to
   a third-party scanner unless the user opts in for that run.
2. **No destructive or high-volume traffic.** No brute force, no payload
   fuzzing, no load. Every request has `--connect-timeout 3 --max-time 5`
   and the whole run stays in the low tens of requests.
3. **Private working directory.** `mktemp -d` with a `trap` cleanup for all
   headers and bodies; no predictable names in shared temp.
4. **Never print contents.** Request with `curl -sS -o /dev/null` or read
   only the first bytes into the private directory; detection of an exposed
   file is a status code plus a yes/no on the signature. Do not print
   response bodies, tokens, key values or file lines (not even a `ref:`
   line), and do not follow redirects (`curl` without `-L`): a redirect to a
   login page is itself the answer.
5. **Cache-poisoning probes need proven isolation.** Do not send an
   `X-Forwarded-Host` or `X-Forwarded-Scheme` probe at a shared production
   cache key. First prove a unique key is isolated:
   - generate two fresh random cache-busters `CB_A`, `CB_B` (16 hex chars);
     abort before any request if either is empty, equal or malformed;
   - request `?__cb=CB_A` up to three times until the edge reports a hit;
   - request `?__cb=CB_B` once and require a miss;
   - if hit-then-miss is not confirmed in those attempts, stop and use an
     isolated staging host instead.
6. **Verify real responses, not framework defaults.** Edges rewrite headers.
7. **A 403 on a directory is not a pass.** `/.git/` returning 403 means
   nothing if `/.git/HEAD` still answers.

## Checks, grouped by lead

**Exposed artifacts.** For each path, request once and test a narrow
signature, not "status 200" alone (a SPA answers 200 to everything):
`/.git/HEAD` (first line `ref: refs/` or 40 hex), `/.git/config` (a
`[core]` or `[remote` header), `/docker-compose.yml` (top-level
`services:`), dotenv-style files (lines like `NAME=value`, no `<html`),
`/.npmrc` and `/.yarnrc.yml` (registry or auth-token keys), lockfiles and
`package.json`. Report status plus a yes/no.

**CORS.** Send `Origin: https://probe.invalid`. Reflection of that origin
with `Access-Control-Allow-Credentials: true` is a HIGH lead; raise it only
if the endpoint serves user-specific data to a browser, otherwise it is a
lower misconfiguration.

**Unkeyed-input cache poisoning** (only after rule 5). On a fresh key send
the request with `X-Forwarded-Host: cache-probe.invalid`; if the value shows
in a `Location` or body, that is MEDIUM (unkeyed reflection). Fetch the
same URL clean: HIGH (confirmed poisoning) only if the clean response is
served from cache and still carries the injected value or poisoned status.
Test your detection on a loopback fixture with a vulnerable and a safe
route before trusting a negative on the real host.

**Transport and browser policy.** HTTP redirects to HTTPS; HSTS present with
a sensible max-age. `includeSubDomains` only when every subdomain serves
HTTPS; `preload` is a separate, slow-to-undo decision. CSP should set
`default-src`, `script-src`, `object-src 'none'`, `base-uri`,
`frame-ancestors`. Flag `'unsafe-eval'` on its own (nonces do not stop it)
and `'unsafe-inline'` unless nonces/hashes or `strict-dynamic` neutralise
it. Source maps in production bundles; SRI on third-party scripts.

**Cookies and crawlers.** Session cookies carry `HttpOnly` and `Secure`;
`SameSite=Lax` by default, `None` only with a stated cross-site need and
CSRF defences. `robots.txt` / `llms.txt` state crawler policy; never trust a
`User-Agent` to identify a bot.

**Errors and disclosure.** A random non-existent route returns a minimal
error with no stack trace, framework class names or filesystem paths.
`/.well-known/security.txt` has `Contact:` and an unexpired `Expires:`.

## Reporting

Map each result to the existing severity scale and to a SEC / WEB-SEC code
where one exists. Missing headers where another layer already stops the
attack are Hardening notes, not findings. Record the host, date, request
count and which probes were skipped (and why) so the run is repeatable.
Fixing: a response-header config only adds headers; blocking sensitive
paths needs an edge or middleware rule, so pair the two.

## Usage

**When it loads.** The user names a live URL or staging host to check, or a
production-readiness review needs edge evidence.

**Example invocations**

- "Cek perimeter staging.contoh.id sebelum launch, jangan yang berat."
- "Probe our CDN for header and cache issues, staging only."
- "Is /.git exposed on the live site?"

**Parameters**

| Name | Required | Values | Default |
|---|---|---|---|
| target | required | host or base URL the user owns | none (ask) |
| environment | optional | `staging`, `production` | `staging` preferred; production only if confirmed |
| probes | optional | `artifacts`, `cors`, `cache`, `headers`, `cookies`, `errors` | all except `cache` |
| external-scan | optional | `no`, `yes` | `no` |

**Worked example**

```
Target: staging.example.id (user-confirmed), 14 requests, cache probe skipped
 (isolation not proven: hit never observed on CB_A).
[MEDIUM] /.git/HEAD answers 200 and matches the ref signature (not printed)  (WEB-SEC lead)
[HIGH lead] CORS reflects https://probe.invalid + credentials on /api/me
   -> Needs validation: does /api/me return account data to a browser?
[ok] HSTS max-age=31536000; CSP lacks object-src (Hardening note)
Unverified by perimeter probing: authz, sessions, injection, logging.
```
