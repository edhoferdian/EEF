# Rails Deep Dive — where Rails apps actually get hurt

*Provenance: written for this skill in its own words (added 2026-12); it is an original method note, not a copy of another document.*

Load this after `language-specific.md` §Ruby / Rails when a Rails 7.1+ or 8.x
app is in scope and the work is more than a quick pass (an auth change, an
upload feature, an API, a production-config review). Rails is safe by
default in most places; incidents come from **opting out of a default**.
So the method is: find every opt-out, then ask what protection it removed.

## Opt-out sweep (run these first)

| Search for | What it removes | Ask |
|---|---|---|
| `skip_forgery_protection`, `protect_from_forgery with: :null_session` on cookie-auth actions, `verify_authenticity_token` skipped | CSRF defence | is the action cookie-authenticated and state-changing? |
| `html_safe`, `raw`, `<%==`, `sanitize` with wide `tags:` | output escaping | does any part of the string come from a user, a record or a param? |
| `Arel.sql`, `find_by_sql`, `where("... #{...}")`, `order(params[:x])`, `pluck(params[...])` | parameter binding | is the interpolated part an allowlisted column? |
| `params.permit!`, `to_unsafe_h`, `update(params[...])` | strong parameters | which attributes (role, admin, owner_id) become writable? |
| `skip_before_action :authenticate_user!` / `skip_authorization_check` / `skip_verify_authorized` | authn/authz | is each skipped action truly public, and listed explicitly? |
| `config.force_ssl = false`, missing `config.hosts`, `assume_ssl` without a TLS-terminating proxy | transport and host checks | what does the proxy actually enforce? |
| `render json: record`, `as_json`, `to_json` on a model | field allowlist | which columns (tokens, digests, internal flags) ship, including ones added later? |
| `send_file`/`File.open` with a param, `constantize`, `send`, `public_send`, `Marshal.load`, `YAML.load` on input | path, class and code boundaries | can a request pick the path, class or method? |

## Production configuration

Check `config/environments/production.rb` for: TLS forced; allowed hosts set
(a missing list invites Host-header abuse and poisoned reset links);
`log_level` not `debug`; cookies `SameSite` at least Lax. Check
`filter_parameters` covers passwords, tokens, secrets, keys, OTP codes and
card data, as partial matches. Credentials come from encrypted credentials or
the environment; `config/master.key` and `.env` files are untracked.

## Authentication and recovery

- Sign-in must not reveal which accounts exist: same message, same status,
  and **same cost** (hash a dummy password when the user is missing).
- Use `has_secure_password` or a vetted library; compare tokens with
  `ActiveSupport::SecurityUtils.secure_compare`, never `==`.
- Reset and magic-link tokens: random, single use, short expiry, stored
  hashed, invalidated on password change; reset responses identical whether
  or not the email exists; reset links built from a fixed host, not request
  headers.
- Reset the session on login (fixation) and on privilege change; sessions
  expire server-side, not just in the cookie.

## Authorization

The usual bug is a lookup that is not scoped to the caller:
`Invoice.find(params[:id])` serves any signed-in user. Scope through the
owner (`current_user.invoices.find`) or authorize the loaded record with the
project's policy layer, and make "authorize every action" fail closed so a
new action cannot ship unchecked. Check nested resources (parent scoped,
child not), `index` queries, bulk actions, and background-job arguments that
pass an id without the actor.

## Mass assignment

Permit an explicit list per action. Never permit role, admin, owner or
tenant keys from a public form; derive them server-side. Nested attributes
need the same list, and `accepts_nested_attributes_for` without `allow_destroy`
review lets a client delete children.

## SQL and output

Bind values (`where(email: x)`, `where("a = ?", x)`). Column and direction
names for `order` or `pluck` need an allowlist, because binding cannot
cover identifiers. In views, ERB escapes by default; every `html_safe`/`raw`
must be justified by the string being fully server-built or sanitized with a
tight allowlist. Check `link_to` with a user URL (`javascript:`) and JSON
embedded in script tags. CSP with nonces limits the damage of a miss.

## Uploads

Validate by content, not the client's content type or extension; cap size;
store outside the web root or on object storage with private ACLs; serve
with `Content-Disposition: attachment` and a fixed type for untrusted
files; generate the stored name, never reuse the client's. Direct-to-storage
uploads: the endpoint that issues the signed URL needs authentication, and
the record must verify the stored object (size, type, owner) before it
points at it. SVG and HTML uploads are script carriers.

## API surface

Token auth with scopes checked per action; rate limits on auth and
expensive endpoints; explicit serializers rather than `as_json`; pagination
caps; CORS allowlist (`rack-cors`) with no `*` plus credentials; webhook
receivers verify an HMAC over the raw body with a constant-time compare and
a timestamp window.

## Untrusted boundaries and dependencies

Outbound fetches of user URLs need the SSRF controls in
`general-checklist.md`. `Marshal.load` and unsafe `YAML.load` on input are
code execution. Run `bundler-audit` and Brakeman if available (Phase 2) and
treat their output as leads to confirm, not findings. Check `Gemfile.lock` is
committed, gems are not pulled from git branches or unknown sources.

## Done when

Every opt-out in the sweep is either justified in a comment or fixed;
every controller action is authenticated or listed as public; every model
lookup in a controller is scoped or authorized; production config items hold;
and each fix has a test that fails on the old code.

## Usage

**When it loads.** `Gemfile` requires `rails`, and the scope touches
`config/`, controllers, uploads, auth or serialization.

**Example invocations**

- "Review keamanan app Rails ini sebelum deploy."
- "Audit the Rails API: authz, mass assignment, uploads."
- "Is `html_safe` in this helper OK?"

**Parameters**

| Name | Required | Values | Default |
|---|---|---|---|
| focus | optional | `sweep`, `auth`, `authz`, `uploads`, `api`, `config`, `all` | `sweep` then the areas the diff touches |
| scanners | optional | `brakeman`, `bundler-audit`, `none` | whichever is installed |
| scope | optional | path or diff | the change set |

**Worked example**

```
Sweep hit: app/controllers/invoices_controller.rb:12
  @invoice = Invoice.find(params[:id])    (opt-out: unscoped lookup)
[HIGH] SEC-05 IDOR on invoices#show/update   [High confidence]
Path: signed-in user A -> GET /invoices/<B's id> -> record returned.
Fix: current_user.invoices.find(params[:id]); add a test where A requests
B's invoice and expects 404. Also checked: index is scoped, create sets
owner server-side.
```
