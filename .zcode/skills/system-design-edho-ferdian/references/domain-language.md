# Domain language

Low-priority companion. A design goes wrong quietly when the code, the
tickets and the people use different words for one thing, or one word for two
things. This file keeps a small shared vocabulary per bounded area, so an ADR
or schema does not smuggle in a second meaning.

## The glossary

Keep one short glossary per bounded area, near the code (a markdown file in
that module's docs). Each entry: the term, one-sentence meaning, what it is
**not**, and the identifier used in code.

| Term | Meaning | Not | Code name |
|---|---|---|---|
| Order | a customer's confirmed purchase request | a cart (unconfirmed) | `Order` |
| Invoice | the billing document issued for an order | a receipt (proof of payment) | `Invoice` |

## Rules

- One term per concept and one concept per term. If two teams say "account"
  and mean user vs billing entity, split the terms before the schema.
- Code names follow the glossary; rename the code when the glossary changes,
  or note the legacy name explicitly.
- Terms are per bounded area; the same word may differ across areas, and the
  boundary (an adapter or mapping) is where the translation is written down.
- New ADRs and schemas use glossary terms and add missing ones in the same
  change.
- States and events are named from the business point of view, in past tense
  for events (`OrderConfirmed`).

## When to use it

Mixed vocabulary in review comments; two modules that disagree on a field's
meaning; onboarding a new person; before drawing module boundaries.

## Usage

**When it loads:** naming entities for a new design, resolving a
terminology clash, or writing the glossary for a module.

**Example invocations**

- "Bikin glosarium istilah untuk modul tagihan."
- "Why do 'account' and 'workspace' mean the same thing in two places?"
- "Cek istilah di ADR ini konsisten dengan kode."

**Parameters**

| Name | Required | Values | Default |
|---|---|---|---|
| area | required | the bounded area or module | - (ask if missing) |
| action | optional | create, reconcile, audit | create |
| location | optional | path for the glossary file | module docs folder |

**Worked example.** Billing says "customer", support says "account", the
schema says `tenant`. Decide: Customer is the paying party, Tenant is the data
owner scope, Account is retired. Update the glossary with all three, add the
"not" column, rename the two Account-named classes, and note the mapping
between support tickets and tenants in the adapter.
