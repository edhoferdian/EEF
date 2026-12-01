# Onboarding and retention — from signup to first real value

How a new user gets from "I signed up" to "this works for me" in as few
steps as possible, and how they try the product before paying. Use it for
"they signed up but did not stick". Measurement questions go to the
project's analytics; price and upgrade shape go to `pricing-and-offers.md`.

## Minimum path to value

The shortest route to a moment convincing enough to decide "this is for me".
Not the fastest path to any value, not the full tour.

1. Name the **value moment** (the first real result: first invoice sent,
   first project created and shared).
2. List every step between signup and that moment: screens, fields, clicks,
   confirmations, permission prompts, empty pages. Count honestly.
3. For each step ask: must they do this now to reach value? If not, cut,
   defer, pre-fill or make it skippable. Profile fields, settings, invites
   and "how it works" screens rarely belong before first value.
4. Rebuild the path from what survived, value first. Watch where people
   still stop and cut again.

Also: one goal for the first session; doing beats watching (let them make
the real thing); no dead ends (an empty page says what goes there and offers
the one action that fills it, or shows clearly labelled example data).

## Choosing how people try it

Choose the model before designing the flow.

| Model | Fits when | Watch for |
|---|---|---|
| Free plan | Useful alone; growth naturally needs more | Paid plans add value, not withheld basics |
| Trial, no card | Value shows inside the window | Say what happens when it ends |
| Trial, card first | Serious buyers, fast setup | Remind before the first charge; one-step cancel |
| Paid with refund | Value is quick, refunds are honoured | Plain refund terms |
| Done with you | High price or complex setup, local services | Does not scale; use where it pays |

Judge a card-first trial on **visitor to paid**, not trial to paid: asking
for a card cuts starts, so trial-to-paid flatters it. Compare visitor to
trial times trial to paid over the same traffic and period, including
refunds. A free plan must not be built to be deliberately unsatisfying, and
a trial must never end with the user's own data held back.

## Finding the value moment

It is an early action that predicts people stay. Find it by comparing
cohorts: measure the early action in a window that ends before the retention
window, include only signups old enough to count, and treat the result as a
hypothesis until a change confirms it.

## Checklists, tours, signup

- Checklist: three to seven items, value first, always dismissible and
  staying dismissed. Mark a step done only if it was done.
- Tours: few steps, skippable at any point, not repeated for returning users.
- Signup: show value before asking for an account where you can; ask only
  what is needed to start; say what happens next; let people explore while
  email verification is pending, requiring it only for the action that needs
  it (sending, paying, inviting).
- Reminder emails for stalled users repeat the next in-app step, one idea
  each, with an easy way out.

## Retention after the first win

People stay when the product keeps delivering the value they came for.
Look at where active users drop off after week one, ask the ones who left
(a short, optional, honest question), fix the first cause that repeats, and
resurface unused value in context rather than nagging.

## Left out on purpose

Streaks, leaderboards and similar pressure mechanics (they bring people back
for the streak, not the value); benchmark numbers from other products (use
your own measurements); upgrade prompts before the first real value.

## Usage

**Loads when:** the user says people sign up but do not return, asks for an
onboarding flow, a trial design, a welcome checklist or an activation plan.

**Example invocations**

- "Rancang onboarding aplikasi ini, user daftar tapi gak lanjut."
- "Should we use a free plan or a 14-day trial? Walk me through it."
- "Audit the first-session flow and cut it to the shortest path."

| Parameter | Required | Values | Default |
|---|---|---|---|
| product | required | what it does and who uses it | none (ask) |
| goal | required | map path, choose trial model, checklist, retention diagnosis | map path |
| value moment | optional | the action that signals first value | derive with the user |
| funnel numbers | optional | visits, signups, activations | ask; never invent |

**Worked example.** Product: an invoicing app. Value moment: first invoice
sent. Current path: seven steps (profile, logo, tax settings, invite team,
tour, create client, create invoice). Cut to three: sign up with email,
create client, send invoice; logo and tax become later prompts. Model:
free plan up to five invoices a month. Checklist of four items, dismissible.
Success is read from the share of signups sending an invoice in week one.
