# Information architecture — one job per page, a findable home per message

Structure decides whether a message is found and whether crawlers and people
reach it. Audit it when pages overlap, key messages sit in a paragraph
nobody reads, or a site grew without a plan. Technical checks live in
`technical-seo-checklist.md`; the words on a page in `marketing-edho-ferdian`.
Decide placement and hierarchy in prose first, then let the frontend skill
build it.

## Before structure: audience, then thesis

1. **Who is the audience and what do they need?** Not who you want to talk
   about, who is on the other end. Beginner, informed and expert visitors need
   different structures; decide whether to pitch to the middle or give
   advanced readers their own wing, and whether that wing is part of this
   site or separate.
2. **What is the thesis?** The whole project in one sentence, one level above
   per-page jobs. It points at what is coming without the detail.

## Principles

1. **People scan headings, not paragraphs.** A message that exists only
   inside a paragraph is not placed. Anything important (a differentiator, an
   offer, proof) needs its own section, heading, list item or card.
2. **Every page has one job**, stated in one sentence ("Home: turn a cold
   visitor into someone who explores Services"). Content that does not serve
   the job moves to another page, linked, not copied.
3. **Key messages follow the visitor's path.** What does a first-time
   visitor see in the first 30 seconds, in order? The most differentiating
   message appears on entry pages, not only on the deep page.
4. **Summary then detail, linked.** The full story lives on exactly one
   page; others carry a short teaser with an explicit link. Duplicated full
   explanations drift apart and compete in search; orphaned detail pages are
   never found.
5. **Funnels are explicit.** Each page names its next step. A page you
   cannot say where it sends people is a dead end.
6. **Navigation mirrors the visitor's mental model**, in their words, not
   internal jargon or code folders. Keep the main menu short; depth reachable
   within a few clicks of home.
7. **Opening and closing carry the weight.** The entry page is the
   introduction: after it, a first-time visitor knows what this is and can go
   deeper or stop satisfied.
8. **Consistent vocabulary.** Fix the handful of terms the site owns and use
   them from the entry page down, so pages read as one argument and match
   how people search.

## Audit procedure

1. List every page with its URL, its one-sentence job, and its next step.
2. Mark pages with no job, two jobs, or the same job as another page
   (merge or differentiate: overlap makes pages compete for the same query).
3. List every key message and where it is first-class. Missing home means a
   finding.
4. Check internal links: every page reachable from navigation or in-content
   links; no orphans; important pages linked from important pages.
5. Check URL structure: paths mirror the hierarchy, one parent per page type,
   lowercase and hyphenated, readable in the visitor's words.
6. Report findings with a proposed structure (a tree or table), ranked by
   impact: lost message, competing pages, orphan, naming.

## Usage

**Loads when:** the user asks to plan or fix site structure, navigation, page
purposes or internal linking: "struktur situs", "menu bingung", "halaman
saling bersaing", "sitemap konten".

**Example invocations**

- "Audit struktur situs ini, halaman mana yang tumpang tindih?"
- "Plan the page structure and navigation for a new services site."
- "Pesan utama kami cuma ada di paragraf 'tentang', taruh di mana?"

| Parameter | Required | Values | Default |
|---|---|---|---|
| site | required | URL, sitemap, or page list | none (ask) |
| audience | required | who visits and what they need | ask |
| mode | optional | audit, plan new | audit if a site exists |
| key messages | optional | what must be findable | derive and confirm |

**Worked example.** A plumbing business site has Home, About, Services and a
Blog; "24-hour emergency service" appears only in the About paragraph. The
audit: Home has two jobs (brand story and enquiries); the emergency message
has no first-class home. Proposal: Home gets a heading and call link for the
emergency service, Services splits into one page per service with one job
each, About keeps the story only. Two overlapping blog posts merge into one.
