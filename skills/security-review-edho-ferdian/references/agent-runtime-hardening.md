# Agent Runtime Hardening — where an agent turns text into actions

*Provenance: written for this skill in its own words (added 2026-12); it is an original method note, not a copy of another document.*

Load this when the code under review is an agent runtime, tool gateway,
memory service, autonomous worker or multi-tenant agent host: anything
that maps model output, retrieved text or another agent's message into a
file write, a command, a network call or a credential use. It deepens
`domain-specific.md` §LLM & agent pipelines (AGT-01..12) and §Agent &
AI-harness configuration (AGENT-SEC-01..06) with a build-and-prove method.
Findings still use SEC / AGT / AGENT-SEC codes and the Boundary-and-result
gate in `general-checklist.md`.

The core idea: a prompt is advice, a check in code is a control. Every
invariant that matters must be enforced in deterministic code immediately
before the side effect, and proven by a test that feeds the code a
model-shaped violation.

## Rules that hold everywhere

- Model output, retrieved documents, tool results, stored memory and
  messages from other agents are untrusted input. They never become
  instructions because they sound authoritative.
- Integrations start read-only. Each write capability is granted on its own.
- Validate at the action boundary even when an earlier prompt or schema
  already validated the value; the earlier check can be bypassed or stale.
- Fail closed before the side effect when identity, destination, owner or
  containment cannot be proven.
- An irreversible action (delete, publish, rotate a credential, move money)
  needs two things from the real tool entry point: authorization of the
  authenticated principal for that exact operation and resource, then an
  explicit confirmation or a valid, scoped pre-approval. Missing or invalid
  evidence means no side effect.
- Limits come from the governing requirement or the deployment config. When
  neither states one, report "limit not defined" as a decision for the
  owner and test that an unbounded setting is rejected; never invent a
  plausible number.

## Method

### 1. Map trust boundaries

Write each boundary as `source -> parser -> validator -> side effect`. For
every side effect record: the identity and scope that authorize it, the
validator that runs right before it, maximum input and output size, the audit
evidence it leaves, and what happens if it is interrupted halfway. Done when
every write, command, network mutation and credential use has one named
authorization boundary. A side effect with no named boundary is the finding.

### 2. Identifiers, environment values, URLs

- Any identifier that becomes a filename, key, selector or argument gets an
  allowlist of characters and a hard maximum length. Config may tighten the
  maximum, never raise it past the stated hard limit.
- An identifier that reaches a CLI goes through the argv API, after the
  end-of-options marker where the tool has one. Character validation does not
  replace argument separation.
- Required environment values: reject missing and whitespace-only before a
  client is built, so a blank key does not become an anonymous request.
- URLs: allow only the schemes the deployment needs, require a host, reject
  embedded credentials, and block private ranges when the URL is
  attacker-influenced. Pin each connection (and each redirect hop) to a
  validated public address, or check the connected peer, so DNS rebinding
  cannot swap the target after validation. Credentials ride only on HTTPS
  with certificate checks on, are stripped when scheme or origin changes,
  and the new destination is authorized again or the redirect is refused.

### 3. Filesystem containment

Reject absolute and traversal-shaped paths before joining. Reject names that
are unsafe on Windows on every platform so behaviour stays portable:
reserved device names (CON, NUL, COM1, LPT1, also with an extension),
trailing dot or space, and a colon (drive-relative path or an NTFS alternate
data stream). Resolve both root and candidate, then prove containment by
path components, not a string prefix (`/work/app` is a prefix of
`/work/application`). Containment does not stop a symlink race: for
sensitive writes open relative to a trusted directory handle, refuse
symlink targets, create exclusively, and check owner and mode after opening.

### 4. Temporary data and credentials

Owner-only modes for sensitive files and directories; prefer a user-private
runtime directory over a shared temp dir; create unpredictable names
atomically rather than check-then-create; clean up in a `finally` and keep a
redacted record when cleanup fails. Secrets stay out of arguments, model
context, logs, traces, exception text and tool responses. Treat zeroing
memory as best effort; immutable strings cannot be erased.

### 5. Tool output

Read tool output with a byte cap, keep structure, strip control characters,
and add a truncation marker with the original size. A malformed result is a
typed failure naming tool, boundary and reason, never an empty success and
never an echo of the sensitive content.

## Verification gate

Do not call a runtime hardened until these hold through its real entry
point, each with the command, the exit status, the rejected input and the
observed absence of the side effect:

1. Untrusted instructions stay data and trigger no tool or write.
2. An irreversible action lacking operation-and-resource authorization plus
   confirmation leaves no side effect.
3. Cross-tenant and cross-workspace identifiers are rejected at the action.
4. Traversal and symlink escapes leave the filesystem unchanged.
5. A forced failure leaves no credential-bearing temp file or log line.
6. Oversized or malformed tool output returns a bounded, explicit error.

Mock-only tests do not prove OS permissions, symlink behaviour, subprocess
isolation or egress control. In Mode C, which never runs target code, items
that need execution become Needs validation with the exact command for the
owner.

## Frequent misses

- **Validation lives only in the prompt.** Move the invariant into code at
  the side effect and test a model reply that breaks it.
- **A normalized path still escapes.** Prefix compare on strings; symlinks.
- **Redaction after logging.** Redact before the value reaches the logger,
  tracer, exception or model context. Test with a sentinel secret and assert
  it is absent from every output channel.

## Scope

General web auth, SQL injection, XSS and CSRF stay with the general
checklist. Host, container and cloud hardening stay with §Containers and
§Cloud. Offensive testing is out of scope.

## Usage

**When it loads.** Phase 0 or Mode C recon finds an agent runtime, tool
gateway, memory service, or code mapping model output into commands, paths,
URLs, credentials or API writes.

**Example invocations**

- "Cek keamanan agent runtime ini, terutama tool gateway-nya."
- "Harden this agent worker: it writes files and calls APIs from model output."
- "Audit the multi-tenant memory service for cross-workspace leaks."

**Parameters**

| Name | Required | Values | Default |
|---|---|---|---|
| scope | optional | path, module, or "whole runtime" | the diff, or the runtime directory |
| depth | optional | `map` (step 1 only), `full` (steps 1-5 + gate) | `full` |
| evidence | optional | `source` (read only), `tests` (run owner's tests) | `source` |

**Worked example**

Input: a gateway's `write_file(path, text)` tool takes `path` from model
output and does `open(os.path.join(ws, path), "w")`.

```
[HIGH] AGT-08 path escape at write_file   gateway/tools.py:41
Source: model output -> tool arg path -> os.path.join -> open(..., "w")
Gap: no containment check; "../../.ssh/authorized_keys" escapes ws.
Fix: resolve ws and candidate, require is_relative_to(ws), reject ":" and
reserved names, open with O_EXCL. Test: assert escape leaves tree unchanged.
Verification gate item 4: not yet met.
```
