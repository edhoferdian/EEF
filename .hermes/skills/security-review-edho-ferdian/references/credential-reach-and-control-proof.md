# Credential Reach and Control Proof

*Provenance: written for this skill in its own words (added 2026-12); it is an original method note, not a copy of another document.*

Load this when a change adds or widens authentication, scopes, tokens,
service credentials, or a restriction ("only admins", "read-only token",
"tiered access"), and whenever a reviewer is about to say "this control
looks fine". It targets the mistakes a competent default pass still makes:
judging new code instead of what the credential reaches, and trusting a
control nobody tried to break. Generic advice (parameterize queries, hash
passwords) lives in `general-checklist.md`.

## 1. Credential reach comes before the restriction

Before defending a restriction, list everything the credential already
reaches. The risk is rarely the new code; it is what the new code now
touches.

- **Scope widening.** Minting an existing scope through a new authentication
  path changes the privilege surface. List what that scope already allows in
  every other place before approving the path.
- **A decorator without its guard is inert.** Removing the annotation that
  enforces a scope can leave a suite green if nothing tests it.
- **A tier with a hole is worse than none**, because people believe it. If a
  restriction can be bypassed through another path the same credential
  holds, close every path or drop the tier and document the gap.

Record the enumeration in the finding: credential, scopes, endpoints and
data it reaches today, what the change adds.

## 2. One derivation point for authority

- The UI reads the same authority source the server guard enforces. Two
  derivations drift: users see buttons that return 403, or miss ones they
  may use.
- Authority copied into a long-lived token or session must be backfilled
  whenever the underlying grant changes, or old credentials keep old power.
  Look for a migration or role edit with no matching token invalidation.
- Opaque denial is right for attackers, costly for debugging. Log which
  check failed server-side and keep the response generic.

## 3. Prove the control holds

A control you never tried to break is a guess. For each control in scope
ask for the break attempt, not the happy path.

| Claim | Proof that counts |
|---|---|
| authn and authz are enforced | separate tests: valid credential with the **wrong scope** is denied; removing the guard turns a test red |
| the guard works and is not over-tight | a negative test (default or foreign credential → 401/403) **and** a positive one (real credential → 200) |
| a new scope is not over-scoped | mint a minimal, short-lived token with only that scope; it reads what it must and is denied on a neighbour's resource |
| no user enumeration | message, status and **cost** match: a dummy hash on the not-found path so a miss takes as long as a hit |
| a destructive guard works | run on a disposable target with seeded rows, never production; a tool blocking a mutating probe on production is correct |
| a hash or token verifies | use the consuming service's own library; mismatched verifiers reject valid values (a `$2y$` bcrypt hash against a stricter verifier) |

In Mode C the target's code is not executed, so a proof you cannot run
becomes a **Needs validation** item that names the test, the fixture and the
expected red/green result.

## 4. Topology facts the code cannot tell you

These belong to the running deployment; reading source gives the wrong
answer, so mark the finding Needs validation until the owner confirms them.

- **Proxy hop count.** A wrong `trust proxy` setting makes the client IP an
  edge address, so IP rate limits and audit logs are wrong. Read the real
  value from the deployed process.
- **Defaults are live credentials.** A tool deployed with its default admin
  login, or with no password setting at all, is deployed with a default
  credential. Anonymous access plus a default admin compounds.
- **Hardening auth breaks health checks.** Once anonymous access ends, `/`
  redirects to login and orchestrator checks flap; point checks at the
  vendor's unauthenticated health endpoint before enabling auth.

## 5. Secrets in the review itself

Never print or partially reveal a secret: no prefix, suffix, length or hash.
Report `file:line` and the rule that matched, and run scanners in redacted
mode. A value found in history is exposed: rotate first, then purge. A
range check against a base ref that does not exist can report "no findings";
verify the base before trusting a clean range.

## 6. Dependency intake and pins (quick form)

For a new package: check the exact name against the registry page, read
install scripts before the first install, look at maintainers, age and
downloads, ask why the standard library or an existing dependency cannot do
it, and require a committed lockfile with a pinned version. Pin CI actions
by commit SHA and container bases by digest on a supported line.

## Usage

**When it loads.** The diff touches auth, scopes, tokens, service accounts,
guards, secret scanning, or adds a dependency or an MCP/hook with network
reach.

**Example invocations**

- "Token baru ini punya scope apa saja? Aman gak?"
- "Prove the new read-only API key can't write."
- "We added SSO login that mints the existing `admin:read` scope; review."

**Parameters**

| Name | Required | Values | Default |
|---|---|---|---|
| credential | optional | the token, role or service account under review | inferred from the diff |
| proof-mode | optional | `plan` (list tests to run), `run` (owner's tests, outside Mode C) | `plan` |
| include-intake | optional | `yes`, `no` | `no` unless a dependency was added |

**Worked example**

```
Change: POST /sso/callback now mints a session carrying scope `admin:read`.
Reach today: `admin:read` also allows GET /exports/* and /users?include=email.
[HIGH] SEC-03 scope widening via new auth path   [Medium confidence]
Gap: SSO users are not admin-vetted; the existing scope grants exports.
Proof needed: token with only `admin:read` from the SSO path must be denied
on a neighbouring tenant's export (negative) and allowed on its own (positive).
Not executed: Needs validation, owner runs the two tests on a seeded DB.
```
