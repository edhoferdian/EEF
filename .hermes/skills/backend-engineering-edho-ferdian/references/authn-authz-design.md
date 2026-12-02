# AuthN / AuthZ design

Authentication says who is calling. Authorization says what that caller may
touch. Treat them as two systems; most auth holes come from letting one stand
in for the other ("the token is valid, so the handler trusts the body").

Review-side checks live in `security-review-edho-ferdian`; this file is the
design side, used while choosing the mechanism. Boundary: designing the
mechanism and model is here; auditing policies, tokens and the perimeter is
`security-review-edho-ferdian`.

## Five questions for any auth change

1. **AuthN:** how does the system know the caller, and what does it trust to
   know that (cookie, bearer token, mTLS, signed request)?
2. **AuthZ:** what may this principal do, to which resources, in which scope
   (tenant, project, row)?
3. **Enforcement point:** middleware, service, data layer, or several, chosen
   on purpose.
4. **Failure direction:** a missing rule denies. It never allows.
5. **Audit:** each decision records principal, scope, outcome and trace id.

Vague answers to any of these mean a hole is being shipped.

## AuthN: match the mechanism to the relationship

| Caller | Default | Watch for |
|---|---|---|
| Person in a web app | server-side session, sliding plus absolute expiry | logout must delete the session row, not just the cookie |
| Mobile app or SPA | session cookie with CSRF protection, or short-lived bearer token with refresh rotation | refresh tokens never in localStorage |
| Service to service | mTLS or short-lived signed tokens with audience | validate issuer, audience, expiry every time |
| Third-party webhook | HMAC or provider signature, constant-time compare, timestamp window | replay protection |
| Operator CLI | per-person credential, every action logged | no shared service account |

Tokens are bearer credentials: whoever holds one is the principal. Keep them
short-lived, never put them in URLs (proxies, logs and Referer headers leak
them), and keep a revocation path. For third-party login use authorization
code with PKCE, a single-use random `state`, and an exact-match redirect
allowlist.

## AuthZ: choose the model

| Model | Fits when | Cost |
|---|---|---|
| RBAC (roles to permissions) | few, stable roles: admin, editor, viewer | role explosion once "editor in project A, viewer in B" appears |
| ABAC (policy over attributes of subject, resource, action, context) | rules depend on context: approvals, environment, time, region | policy engine becomes its own system; hard to audit |
| ReBAC (permissions follow a relationship graph) | shared documents, teams, nested ownership | needs a relationship store and evaluator |

Default: RBAC plus a per-resource ownership check in the data layer. Move to
ReBAC when role count starts to track resource count. Reach for ABAC only when
a real policy (regulatory, contextual) cannot be said any other way.

## Enforcement points: layer them

- **Middleware:** rejects unauthenticated requests and attaches the principal.
  Coarse by design.
- **Service/handler:** knows the business action ("may this person refund this
  order?"). Centralize the checks in one policy module; scattered
  `if user.is_admin` is unauditable.
- **Data layer:** the floor. Row-level security or a non-bypassable tenant
  filter, so a service bug cannot leak across tenants. Caveat for Postgres RLS:
  policies do not bind the table owner, superusers or roles with BYPASSRLS. Use
  `FORCE ROW LEVEL SECURITY`, connect the application as a non-owner role
  without BYPASSRLS, set the tenant with `SET LOCAL` inside each transaction,
  and remember that a transaction-mode pooler makes session-level settings
  unreliable. The policy review itself belongs to `security-review-edho-ferdian`.

The route guard checking a role and the handler then loading
`Order.find(body.id)` with no ownership check is the classic broken-object
authorization bug. Every lookup by caller-supplied id is scoped by the
principal.

## Tenancy

- Tenant id NOT NULL on every tenant-owned row.
- Tenant comes from the authenticated principal, never from the request body.
- Cross-tenant operations are admin operations: explicit, scoped, time-boxed,
  audited. Impersonation tags every action with the real operator and the
  impersonated tenant.
- Do not trust role claims in a token as permanent truth; re-check against
  current user state for sensitive actions, or a demoted user keeps power
  until expiry.

## Anti-patterns

- Throttling login per IP only (credential stuffing spreads across IPs;
  throttle per account too).
- Password-reset flow weaker than login (long-lived tokens, account
  enumeration through responses).
- One service account for everything.
- Wide-open CORS combined with credentials, "fixed" by going wider instead of
  an allowlist.

## Usage

**When it loads:** designing or changing login, sessions, tokens, roles,
permissions, tenant scoping or an admin path; also step 4 of the component
design gate.

**Example invocations**

- "Rancang auth untuk API multi-tenant: role, session, dan scoping tenant."
- "Which authorization model fits shared folders with per-user access?"
- "Cek desain izin untuk endpoint refund sebelum ditulis."

**Parameters**

| Name | Required | Values | Default |
|---|---|---|---|
| caller | required | web-user, mobile-spa, service, webhook, operator | - (ask if missing) |
| tenancy | optional | single, multi | single |
| model | optional | rbac, abac, rebac, auto | auto (recommend per the table) |
| enforcement | optional | middleware, service, data-layer, all | all |

**Worked example.** A project tool where users belong to workspaces and
share documents with individuals. Caller: web user, multi-tenant. Roles alone
cannot express "can edit this one document", so the recommendation is RBAC
for workspace roles plus a `document_share(document_id, user_id, level)` table
checked in one policy function, with workspace id on every row and a
row-level policy on `workspace_id` (with the RLS caveats above). Revisit ReBAC only if shares start to
nest (folders inside folders). Enforcement: session middleware attaches the
principal and workspace; handlers call `can(principal, 'edit', document)`;
the database policy is the backstop. Audit line per denial.
