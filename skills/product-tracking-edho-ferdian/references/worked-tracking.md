# Worked Example: tracking for a small invoicing app

## The ask

"Kami punya app invoicing B2B. Analytics-nya berantakan. Tolong rapikan dan
tambahkan tracking untuk fitur invoice berulang."

## Step 1: model

Silent scan finds `Organization`, `User`, `Invoice`, `Customer`, a billing
module with three plans, and a `RecurringInvoice` model (the new feature).
Conversation confirms: category invoicing for small agencies; **primary value
action: an invoice is sent and paid**; accounts are organizations; two group
levels (organization, then none); destination PostHog. Output
`docs/tracking/product.md`.

## Step 2: audit (census)

"22 track calls in 9 files. 5 orphaned (screens removed in the last redesign).
Identify is called in 3 places, group nowhere. Names mix `Invoice Sent`,
`invoice_sent` and `sentInvoice`. Two events carry `customer_email`."

## Step 3: design

Plan rows (excerpt):

| event | question | trigger | properties | group level | owner |
|---|---|---|---|---|---|
| `invoice.sent` | how many invoices do accounts send? | server confirms send | `source` (manual, recurring), `item_count` | account | growth |
| `invoice.paid` | does sending lead to payment? | payment webhook | `days_to_pay` | account | finance |
| `recurring.created` | is the new feature adopted? | server saves schedule | `interval` | account | product |

Delta: ADD `recurring.created`; RENAME `Invoice Sent`, `invoice_sent`,
`sentInvoice` to `invoice.sent` (with `source` replacing a separate
`recurring_invoice_sent`); REMOVE 5 orphaned events; CHANGE the two events that
carry `customer_email` (drop the property); KEEP the rest.

## Step 4: implement

One wrapper module, central constants, environment gate, validation against the
plan. One commit per delta row (`ADD recurring.created`, `RENAME invoice.sent`,
and so on). Identify moved to sign-in; group call added when a user joins an
organization.

## Step 5: verify and report

Wrapper test passes (disabled in tests, swallows SDK errors, rejects unknown
properties). In a dev build each new event appears once in the destination's
live view with the account id. Ringkasan: 22 event menjadi 12, 5 yatim
dihapus, data pribadi dihapus dari 2 event, metrik "activation rate" kini bisa
dihitung.
