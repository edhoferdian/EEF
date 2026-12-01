# Pricing and offers — frame a price, build an honest offer

Helps choose what to charge for, shape plans, write an offer and design an
upgrade moment. A client's price is the client's call: this file frames the
options and the evidence, it does not set the number for them. Positioning
comes first (`brand-voice-framework.md`, `market-and-competitor-research.md`).

## What to charge for: the value metric

Charge on the thing that grows when the customer gets more value. Test: "if
they use more of this, do they get more out of it?"

| Metric | Fits when |
|---|---|
| Per seat | Value comes from people working together |
| Per use (records, sends, calls) | Use varies a lot between customers |
| Per job or project | The customer thinks in jobs (a quote, an install) |
| Flat fee | Simple product, similar use for everyone |

A good metric explains in one sentence, grows with the customer and is hard
to game. A metric that taxes the behaviour you want (a price per invite in a
tool that needs teams) is the wrong one.

## The first price

On day one there is a bet to learn from, not a price to optimise.

- Pick the **order of magnitude** first (a personal tool, a small team's
  tool, something a business runs on), then fine-tune inside the bucket.
- Avoid the **too-cheap trap**: a very low price brings signups who would
  never pay a real price, looks like traction, and is hard to raise later.
- Price between the next-best alternative and the value delivered. Cost to
  serve is a floor; a competitor's price is a data point, not a target.

## Plans

- At most three plans for most products, one marked for most customers.
- Every plan is one a real customer would pick. No decoy plan built to be
  bad value so a neighbour looks good.
- One line says who each plan is for; limits are stated in words; plans
  differ on one or two clear axes.

## Anchoring and price as text

Anchor only against something real and dated: a competitor's published
price, the cost of doing the job by hand, or the plan above. Never an
inflated "was" price or "worth $X" with nothing behind it.

Prices, limits and what each plan includes live in page text, not only in an
image, a script-only render or "contact us". If one plan is quote-only, show
a starting price or what the quote depends on. Quick check: give the page
text to an assistant and ask "what are the plans and prices?"; a wrong
answer is a finding.

## Changing a price

1. Test on new customers first.
2. Give existing customers notice in plain words: new price, date, why, and
   their options (keep the old price for a stated period, switch, cancel).
3. Never change an existing customer's price silently or inside a renewal
   email.

## Offers

An offer is a clear exchange, not a discount. Check it with a value
diagnostic: what outcome, how likely, how soon, how much effort for the
customer. Raise value by improving those, not by cutting the price first.

- **Guarantees** are only honest if you will honour them without a fight.
  State the terms in words (period, conditions, how to claim).
- **"Why now"** is allowed only when true: a real deadline, a real capacity
  limit, a real launch window. No countdowns that reset, no fake scarcity.

## Upgrade moments in an app

Ask when the user has just got value or hit a real limit, not before the
first win. Soft gates (explain, let them continue a little) over hard gates
where possible; never hold the user's own data hostage. Say what the paid
plan adds in one line and make declining easy. No upgrade prompts inside
onboarding (`onboarding-and-retention.md`).

## Usage

**Loads when:** the user asks about price, plans, packages, a promo or an
upgrade prompt: "berapa harganya", "bikin paket", "tier", "diskon", "paywall".

**Example invocations**

- "Bantu tentukan harga dan paket untuk jasa pembuatan website UMKM."
- "Design three plans for our SaaS and the upgrade moment in the app."
- "Kenapa orang daftar gratis tapi gak bayar? Cek penawarannya."

| Parameter | Required | Values | Default |
|---|---|---|---|
| subject | required | product, service, existing price page | none (ask) |
| question | required | metric, first price, plans, offer, upgrade, price change | none (ask) |
| market evidence | optional | competitor prices, customer interviews | gather first |
| currency and locale | optional | IDR, USD, other | follow the audience |

**Worked example.** Service: monthly bookkeeping for small shops. Metric:
per month by transaction volume bucket (value grows with volume). Three
plans, each with a one-line audience and stated limits, prices shown as
text. Anchor: the shop owner's own hours at a stated rate, labelled as an
assumption. Offer: first month refundable within 14 days, terms written.
Open item for the owner: the actual numbers, validated with five shops.
