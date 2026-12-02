# Onboarding and retention — get people to their first win quickly

For the situation "they signed up and then vanished", and for designing the
first session, the trial and the early nudges. Billing shape and upgrade
timing belong to `pricing-and-offers.md`; how to measure results belongs
to the project's analytics.

## Shorten the road to value

The goal is the earliest moment where a newcomer thinks "yes, this fits me"
— not the quickest trivial success and not a complete tour.

1. Decide what that moment is (a first invoice sent, a first project shared).
2. Walk the real journey from signup to that moment and write down every
   screen, field, tap, confirmation, permission request and blank page.
   The honest count is usually higher than the team believes.
3. Challenge each item: does the person need it before the first win? If
   not, drop it, postpone it, pre-fill it or allow skipping. Profile
   details, preferences, invitations and explainer screens seldom belong
   in front of the first win.
4. Reassemble the journey from what is left, value first, then watch where
   people still stall and trim again.

Related habits: give the first session one purpose, let people do the real
thing rather than watch a demo, and leave no dead ends. A blank screen
should say what will live there and offer the single action that fills it,
or show data clearly marked as an example.

## How people get to try it

Choose the trial model before drawing the flow, since it shapes everything
after. Options and their cautions:

- **A free plan** is right if it is useful by itself and growth naturally
  needs more. Paid tiers should add value, not hold back the basics.
- **A trial without a card** suits products whose value appears inside the
  window. Say plainly what happens at the end.
- **A trial that takes a card** suits serious buyers and quick setup. Warn
  before the first charge and allow cancelling in one step.
- **Pay first with a refund promise** suits quick value and a refund
  policy you honour without friction.
- **Hands-on setup** suits expensive, complex or local services; it does
  not scale, so use it where it earns its cost.

Evaluate a card-first trial by how many visitors end up paying, not by how
many trial users convert: requiring a card reduces starts, which makes the
trial-to-paid figure look better than it is. Multiply visitor-to-trial by
trial-to-paid for each option over the same traffic and period, refunds and
early cancellations included. A free plan must not be crippled on purpose,
and a trial must never end by locking away the user's own data.

## Locating the value moment with data

It is an early action that predicts who stays. Compare cohorts: count the
action inside a window that finishes before the retention window opens,
include only signups old enough to be judged, and treat the finding as a
hypothesis until a change confirms it.

## Checklists, tours and signup

- A checklist stays between three and seven items, ordered by value with a
  quick win first, can be dismissed for good, and ticks an item only when
  it really happened.
- A tour is short, skippable at any step and never replayed to returning
  users.
- At signup, show value before demanding an account where possible, ask only
  what is needed to begin, say what happens next, and let people look around
  while email verification is pending, requiring it only for sending, paying
  or inviting.
- Nudge emails for stalled users repeat the next in-app step, one idea each,
  with an easy exit.

## Staying power after the first win

People remain when the product keeps delivering what they came for. Look at
where active users fade after the first week, ask people who left with one
short optional question, fix the first cause that repeats, and surface
unused value in context instead of nagging.

## Deliberately excluded

Streaks, leaderboards and other pressure devices (they bring people back for
the streak, not the benefit); other products' benchmark numbers (use your own
measurements); and payment prompts before real value has been delivered.

## Usage

**Loads when:** the user says people sign up but do not return, or asks for
an onboarding flow, trial design, welcome checklist or activation plan.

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

**Worked example.** An invoicing app currently asks seven things before first
use (profile, logo, tax settings, team invites, tour, create client, create
invoice). The first win is "invoice sent", so the path becomes three steps:
sign up with email, add a client, send the invoice, with logo and tax
setup offered later. Model: a free plan capped at five invoices a month.
A four-item dismissible checklist is added, and success is read as the share
of signups who send an invoice in week one.
