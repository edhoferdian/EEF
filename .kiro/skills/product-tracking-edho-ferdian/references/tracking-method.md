# Tracking method: model, audit, design, delta

## 1. Model the product (stage `model`)

Two steps, in this order.

**Silent scan (two or three minutes).** Infer the product's shape from names,
not from tracking code: README and docs, routes and pages, controllers and API
handlers, database models and migrations, background jobs, GraphQL mutations
or server actions, auth and role code, the package manifest. Build a
hypothesis: which entities exist, what the main feature areas are, what the
workflows are. Do not read every file, do not look at existing tracking calls
(that is the audit), and do not paste raw findings at the user.

**Conversation.** Lead with your hypothesis ("this looks like a scheduling
tool for clinics; right?") and cover: category and primary value action, core
features (deliver value) vs supporting features (enable them), how users,
accounts and groups relate, how deep the group hierarchy should go (two or
three levels pays off; deeper adds cost for little insight), the business model
and pricing tiers (billing code in the manifest hints at them), what tracking
exists, and where the data must go.

Write `docs/tracking/product.md` with: identity, value map, entity model,
business model, current state, integration targets, and **destination
constraints flagged early** (for example a destination that stores event names
only, which forbids encoding variants into names).

## 2. Audit (stage `audit`)

A census, not a judgement. For every tracking call found:

| Field | Meaning |
|---|---|
| event | name as sent |
| file:line | where it fires |
| status | LIVE (reachable from an entry point via the import chain) or ORPHANED |
| properties | names only; flag any that look personal |
| identity | which identify and group calls exist, and where |

Report counts first ("14 events across 6 files; 3 orphaned; identify in 2
places, group in 0"). Then list conventions in use (naming style, wrapper or
raw SDK calls). No recommendations yet; those belong to `design`. A greenfield
repo skips straight to `design`.

## 3. Design the plan (stage `design`)

For each candidate event capture: name, the **question it answers**, trigger
(the user or system action, in one sentence), properties with types, group
level (user, account, or both), and owner. Then run the coverage checklist over
eight categories: lifecycle (signup, activation, churn signals), core value
actions, supporting actions, configuration and setup, collaboration and
invites, billing and plan changes, errors that block a user, and integrations.
A category with nothing in it is a conscious "not needed", written down.

**Cost check** each row (see `anti-patterns.md`). Variants become properties of
one event, not new events.

### Delta rows

Compare the plan with the audit and emit one row per change:

| Action | Meaning |
|---|---|
| ADD | a new event |
| REMOVE | delete an orphaned or noisy event |
| RENAME | same behaviour, new name (migrate dashboards first) |
| KEEP | already right |
| CHANGE | same name, different properties or trigger |

Implementation works through the delta one row at a time.

## 4. Update on a feature change (stage `update`)

Start from the existing plan. For a diff: (1) does an existing event already
describe it? extend it with a property; (2) otherwise a mini-delta with at most
a few ADD rows; (3) add a changelog line with a semantic-version note (new
event = minor, renamed or removed = major for downstream consumers).

## Usage

| You say | Parameters |
|---|---|
| "bikin product model" | `focus` (default: whole product), `product_type` (asked once) |
| "audit tracking" | `scope` (default: repo), `include_tests` (default off) |
| "rancang plan" | `feature` (optional; default: whole product), `categories` (default: all eight) |

Worked example: `worked-tracking.md`.
