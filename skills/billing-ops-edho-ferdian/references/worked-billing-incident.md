# Worked incident: "ditagih dua kali"

Illustrative run of Steps 1-4 with `verification-recipes.md`. IDs and file
paths are placeholders; use test mode or a read-only key.

## The ask

"Pelanggan Rina (rina@example.com) bilang kena tagih dua kali bulan ini dan
minta refund salah satunya. Tolong cek."

## Step 1: classify (customer layer)

1. Find the customer cleanly, by exact email, never by a name fragment:
   `stripe customers search --query "email:'rina@example.com'"`. Result: two
   customer objects, `cus_A` and `cus_B`.
2. List active subscriptions on each:
   `stripe subscriptions list --customer cus_A --status active`, same for
   `cus_B`. One active subscription per customer, same price, quantity 1.
3. Compare timestamps and checkout sessions: both sessions completed 41 s
   apart. Signals match an accidental duplicate, not multi-seat (same
   quantity, minutes apart, and the app database shows seats used only on
   `cus_A`'s plan).

Class: duplicate subscription (accidental). Snapshot source: live Stripe
read, taken at the time of the check.

## Step 2: verify against the code

The pricing page says "one subscription per account". Trace it:

```bash
grep -rn "customers.create" src/billing/
```

`src/billing/checkout.ts` creates a new Stripe customer on every checkout
submit, with no lookup first and no idempotency key. So the duplicate is a
product defect, not a one-off: any double submit produces it. Duplicate
charge is confirmed; duplicate benefit is not (only one plan's seats are in
use), which is what the refund decision rests on.

## Step 3: diagnosis is not execution

Recommended action: cancel `sub_B` immediately and refund its first invoice.
This moves money, so it is marked EXPLICIT PERMISSION REQUIRED. Nothing is
executed until you say yes. A reply to Rina goes through
`counterparty-comms-edho-ferdian`.

## Step 4: handoff

```text
SNAPSHOT
- Stripe live read, same day; two customers, one active sub each, two paid invoices
CUSTOMER IMPACT
- charged twice 41 s apart; one subscription's seats unused
PRODUCT TRUTH
- code: new customer per checkout submit (checkout.ts); copy: one per account
RECOMMENDED ACTION
- cancel sub_B, refund its first invoice (NOT executed, needs go-ahead)
PRODUCT GAP
- look up the Stripe customer before create; add an idempotency key to session creation; disable the button after first submit
```

## Verify

Read-only re-check after the approved fix: the same `subscriptions list
--status active` command shows exactly one active subscription for the
email, and `invoices list` shows the refund.
