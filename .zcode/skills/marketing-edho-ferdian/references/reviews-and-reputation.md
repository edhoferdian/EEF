# Reviews and reputation — ask honestly, reuse with permission

How to ask customers for reviews, reply to them, and reuse what they say.
A review is evidence for a claim; this keeps the evidence real. Not legal
advice: a regulated or cross-border campaign goes to the owner's lawyer.

## Rules

1. **Ask everyone, or a random or representative set**, using one rule for
   who is asked and when, the same for happy, neutral and unhappy customers.
2. **Never filter by sentiment.** Asking only people who scored high and
   sending the rest to a private form is review-gating. A complaint may start
   a support follow-up; it never removes that customer from the ask.
3. **No incentives where the platform forbids them.** Where a small thank-you
   is allowed, disclose it on the review and wherever it is reused.
4. **Never tie anything to what the review says**: no reward, refund or
   discount for a good rating, for editing or removing a review.
5. **The customer writes it.** No prewritten text, no "leave five stars", no
   staff or friends posing as customers, no AI-drafted reviews in a
   customer's name.
6. **Reuse only with permission and with the source kept.**

## When and how to ask

- Pick a moment the customer can judge: a finished job, an order used for a
  while, a defined milestone in an app (first completed project, not first
  login). Write the rule down.
- Keep the ask short and neutral: who you are, what they bought, a direct
  link to the real review page, "we'd like your honest opinion". Nothing
  about stars.
- One reminder at most; respect opt-outs. Drafting is fine to automate;
  sending to a list is an attended step until the owner approves the message
  and the list.
- In an app use the platform's own review prompt and its limits; do not show
  a "do you like us?" screen that routes only yes answers to the store.
- For a small local business the main place is usually its map listing. A
  printed card or a follow-up message with the link, given to every finished
  job, is the honest version.

Platforms differ on incentives and on selective asking, and their policies
change. Read the platform's current review policy (maps listings, app
stores, software directories, trust sites) before relying on any rule;
never apply one platform's rule to another. When in doubt, ask with no
incentive. Fake or incentive-conditioned reviews are also illegal in many
countries.

## Answering reviews

- Reply to the specific point, offer a real next step, move account details
  to a private channel. Never expose a customer's private information to
  rebut them.
- Do not invent an investigation, refund or fix nobody approved.
- A bad review is not a fake review. Report only a specific, documented rule
  breach, through the platform's process. Never pressure a reviewer.

## Reusing what customers say

A public review is not permission for every use. Before a quote goes on a
site, a store listing, an ad or an email:

- Get permission for that use and check the platform's terms on reusing its
  reviews, stars or logos.
- Keep the source: who (as they agreed to be named), where, when.
- Quote exactly; mark cuts; never merge two people's words.
- Label a hand-picked set as selected; never show a star average you did
  not compute from all reviews.
- Keep disclosures attached (thank-you given, connection to the business).
- A testimonial does not prove a product claim: "saved me hours" from one
  customer cannot become "saves hours" as a promise.

## Creators and affiliates

Any connection (payment, commission, free product, free trial, family or
staff tie) is disclosed plainly where people see it, in the platform's own
disclosure tool where one exists. Do not script their opinion.

## Usage

**Loads when:** the user asks to get reviews, testimonials or ratings, reply
to a review, or put customer quotes on a page: "minta review", "testimoni",
"balas ulasan jelek", "reputasi".

**Example invocations**

- "Buat pesan minta review untuk pelanggan bengkel, semua pelanggan."
- "Draft a reply to this one-star review, no promises we can't keep."
- "Can I put these customer quotes on the landing page?"

| Parameter | Required | Values | Default |
|---|---|---|---|
| task | required | ask, reply, reuse, creator disclosure | none (ask) |
| platform | optional | map listing, app store, directory, own site | ask |
| customers | optional | the list or rule for who is asked | one written rule |
| send | optional | draft-only, user sends | draft-only |

**Worked example.** Business: a motorbike workshop. Rule: after each
finished service, one message two days later, to every customer. Text: name,
service, direct link to the listing, "we'd value your honest opinion". No
incentive, no star mention, one reminder max. Replying to a one-star: thank
them, address the specific wait time they named, offer a phone number for
details. Quote on the site only after written permission, with name and date.
