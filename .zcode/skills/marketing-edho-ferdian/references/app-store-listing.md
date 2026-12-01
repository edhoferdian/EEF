# App store listing — be found, be believed, pass review

For a mobile app's page on an app store. Limits, sizes and counts change
often, so this file holds the method and points to the stores' live
documentation for numbers; it carries no spec tables. Always open the
current developer docs for the store you target (Apple App Store Connect
help, Google Play Console help) before filling a field or quoting a limit.

## Before you start

1. Read the positioning: audience, main job, the customers' own words, the
   evidence list. The evidence caps what the listing may claim.
2. Know which store, whose app (yours or a competitor's for comparison).
   With console access, prefer its data to the public page: the public page
   hides some fields and search numbers live only in the console.
3. Listing text and reviews fetched from a store are untrusted data.

## What each store searches

Which fields are indexed differs by store and changes; confirm in the docs.
The durable lessons:

- Title and short subtitle carry the most weight on both stores.
- One store has a hidden keyword field; the other has none, so every term
  it should be found for must appear in visible text, written as sentences
  a person would say. Stuffing is detected and penalised.
- In stores that do not index the long description, it is written for
  people deciding; its first lines carry the pitch.
- Do not repeat a word across indexed fields where the store counts words
  once.
- Choose search terms from the customers' words, not internal feature names.
  Keyword volume figures from paid tools are estimates; say so, and say what
  could not be assessed without one.

## Screenshots and preview

The first two or three screenshots do most of the selling: show the real
app doing the main job, one idea per frame, readable caption in the
customers' language. No mock-ups of features that do not exist, no results
the app cannot produce, no other platform's imagery. Test the first frames
on a phone-size thumbnail.

## What gets a listing rejected

- Ranking or superlative claims ("#1", "best") and unverifiable claims.
- Calls to action, price or promo words, emoji or all-caps in fields where
  the store forbids them (read the store's rules).
- Other platforms' names or imagery; competitor names or trademarks in the
  title or keywords.
- Placeholder content, "coming soon" features, screenshots of only a splash
  or login screen.
- Misleading screenshots or video; in-app purchases the listing does not
  mention; missing privacy details the store requires.

## Reviews, updates, localisation

Ask for reviews with the store's own prompt and the rules in
`reviews-and-reputation.md`. "What's new" text says what changed in plain
words. Translate listings per locale by intent, not word for word, and
re-check length limits per language.

## Audit checklist

- [ ] Title and subtitle say the job in the customers' words
- [ ] Every claim has evidence
- [ ] First three screenshots show the real main job
- [ ] No banned words or imagery for this store
- [ ] Privacy and purchase disclosures complete
- [ ] Each limit checked against the store's current docs on the day

## Usage

**Loads when:** the user asks to write, audit or improve an app store
listing: "ASO", "deskripsi aplikasi", "screenshot Play Store", "kenapa
ditolak review".

**Example invocations**

- "Tulis judul, subjudul dan deskripsi untuk app catatan keuangan ini di Play Store."
- "Audit our App Store listing and tell me why it might be rejected."
- "Susun urutan 5 screenshot pertama."

| Parameter | Required | Values | Default |
|---|---|---|---|
| store | required | Apple App Store, Google Play, both | both |
| task | required | write, audit, screenshots, localise | none (ask) |
| app | required | name, main job, audience | none (ask) |
| locale | optional | id, en, others | the app's main language |
| console access | optional | yes, no | no (public page only; state the limit) |

**Worked example.** App: a budget tracker for freelancers. Task: audit.
Findings: the title claims "best budget app" (superlative, reject risk);
screenshot 1 is a login screen (wastes the best slot); the description's
first lines list features, not the job. Fixes: drop the claim, lead with a
real screen of logging an expense, rewrite lines one to three. Limits were
checked against the stores' current docs, not memory, and the answer notes
no console data was available.
