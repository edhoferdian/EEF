# Pricing and offers — reasoning about a price, shaping what you sell

A working guide for deciding what a customer is billed for, how plans are
cut, what an offer promises, and when an app asks for money. The client owns
the final number; this file supplies options and evidence, not a verdict.
Settle positioning first (`brand-voice-framework.md`,
`market-and-competitor-research.md`).

## The unit you bill on

Pick a unit that rises together with the benefit the customer gets. A quick
test: if they use more of it, are they better off? Common units and where
each shines:

- **Per user** works when the benefit comes from collaboration.
- **Per unit of usage** (messages, records, API calls) works when
  consumption differs widely between customers.
- **Per engagement** suits buyers who think in jobs, such as a quote or an
  installation.
- **One flat fee** suits simple products used about equally by everyone.

A sound unit can be explained in a sentence, scales with the customer and
resists gaming. Avoid one that taxes the very behaviour you want, such as
billing per invitation in a tool that only works with a team.

## Setting a first price

Early on a price is an experiment, not an optimum.

1. Decide the magnitude first: an individual's tool, a small team's, or a
   system a company depends on. Choose a round figure inside that band and
   refine once buyers react.
2. Do not go bargain-cheap. A very low price attracts people who would never
   pay a normal one, creates fake traction, and is painful to raise.
3. Land between the best alternative a buyer has and the value you deliver.
   Your cost to serve is the minimum, not the logic. Competitors' prices are
   evidence, not a target.

## Plan design

Keep it to three plans or fewer and mark the one that suits most buyers.
Every plan should be something a real customer would choose, with no
deliberately weak option placed to flatter a neighbour. Describe each plan's
audience in a line, state limits in words, and differ along one or two axes
such as volume, features, support or access.

## Reference prices and visibility

Compare only against something real and dated: a rival's published price,
what the same job costs by hand, or the tier above. No invented "regular
price" and no unsupported "worth X".

Put prices, limits and inclusions in readable page text, not just an image,
a script-only widget or "contact us". When one plan is quote-based, show a
starting figure or what the quote depends on. A quick sanity check: paste
the page text into an assistant and ask what the plans cost. A wrong answer
points to a real problem.

## Changing prices

Try the new price on new customers first. For existing customers, announce
in plain language what changes, from when, why, and their options: a grace
period on the old price, another plan, or leaving. Never alter a
current customer's price quietly or tucked into a renewal notice.

## Building an offer

An offer is an exchange that makes sense, not a markdown. Examine four
levers: the outcome promised, the chance of getting it, the time it takes,
and the effort asked of the customer. Improve those before cutting the
price. A guarantee is credible only if you will honour it without argument,
and its terms (period, conditions, how to claim) should be written down.
Urgency is acceptable only when real: an actual deadline, genuine capacity
limit or true launch window; never a timer that resets.

## Asking for money inside an app

Ask right after the user gains value or reaches a genuine limit, not before
the first win. Prefer gentle gates that explain and let them carry on a
little over hard blocks, and never hold a person's own data hostage. State
in one line what the paid tier adds and make declining painless. Keep such
prompts out of onboarding (`onboarding-and-retention.md`).

## Usage

**Loads when:** the user asks about price, plans, packages, a promotion or
an upgrade prompt: "berapa harganya", "bikin paket", "tier", "diskon",
"paywall".

**Example invocations**

- "Bantu tentukan harga dan paket untuk jasa pembuatan website UMKM."
- "Design three plans for our SaaS and the upgrade moment in the app."
- "Kenapa orang daftar gratis tapi gak bayar? Cek penawarannya."

| Parameter | Required | Values | Default |
|---|---|---|---|
| subject | required | product, service, existing price page | none (ask) |
| question | required | billing unit, first price, plans, offer, upgrade, price change | none (ask) |
| market evidence | optional | competitor prices, customer interviews | gather first |
| currency and locale | optional | IDR, USD, other | follow the audience |

**Worked example.** A monthly bookkeeping service for small shops bills by
transaction-volume band, since value grows with volume. Three plans each get
a one-line audience and written limits, with prices shown as text. The
reference point is the shop owner's own hours at a stated rate, labelled as an
assumption. The offer is a refund within 14 days of the first month, terms
spelled out. Open item for the owner: the actual figures, checked with five
shops.
