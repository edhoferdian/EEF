# Information architecture — pages with a purpose, messages with a home

How a site is organised decides whether its main messages get noticed and
whether crawlers and visitors can reach them. Review it when pages overlap,
the key point is buried in body text, or the site simply accreted. Crawl and
markup checks live in `technical-seo-checklist.md`; wording lives in
`marketing-edho-ferdian`. Settle placement in plain prose before anyone
touches markup, then pass the build to the frontend skill.

## Two questions before any structure

1. **Who arrives, and what do they want?** Newcomers, informed readers and
   experts need different layouts. If one site must serve several, decide
   explicitly: aim at the middle, or give advanced material its own section
   (or its own site), and write that decision down.
2. **What is the whole site saying in one sentence?** That thesis sits above
   the individual pages, hints at what follows and keeps detail back.

## Working principles

- Visitors skim headings and rarely read paragraphs, so a point stated only
  inside a paragraph is effectively missing. Anything strategic (a
  differentiator, an offer, evidence) needs its own heading, section, list
  item or card.
- Give each page a single purpose that fits in one sentence, for instance
  "Home: move a stranger toward Services." Material that does not serve it
  belongs elsewhere, linked rather than duplicated.
- Order content by what a first-time visitor meets in their first half
  minute. The sharpest differentiator must show on entry pages, not only on
  the deep page that proves it.
- Keep the complete explanation on one page. Elsewhere, use a short teaser
  with a clear link. Copied full explanations drift apart and compete for the
  same search queries, while unlinked detail pages go unseen.
- Every page points onward to something. If you cannot say where a page
  sends people next, it is a dead end.
- Name navigation items in the visitor's words and group them the way
  visitors think about the problem, not by how the code is arranged. Keep
  the main menu short and the important pages within a few clicks of home.
- Entry pages double as introductions: afterwards a newcomer should know what
  this is and be able to go deeper or stop content.
- Pick the handful of terms the site owns and repeat them consistently from
  the entry page downward; this makes the site read as one argument and
  matches how people search.

## Running an audit

1. Make an inventory: address, one-sentence purpose, next step, per page.
2. Flag pages with no purpose, two purposes, or the same purpose as another
   page. Merge or differentiate them, because overlap makes pages compete.
3. List the key messages and check that each has a prominent home. A message
   with none is a finding.
4. Verify internal links: every page reachable from navigation or from
   content, no orphans, important pages linked from other important pages.
5. Review address structure: paths echo the hierarchy, one parent per page
   type, lowercase, hyphenated, in the visitor's language.
6. Write the report with a proposed structure (tree or table), sorted by
   impact: lost message, competing pages, orphans, naming.

## Usage

**Loads when:** the user asks to plan or fix site structure, navigation,
page purposes or internal linking: "struktur situs", "menu bingung",
"halaman saling bersaing", "sitemap konten".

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

**Worked example.** A plumbing firm's site has Home, About, Services and a
Blog, and "24-hour emergency service" appears only in a paragraph on About.
Findings: Home does two jobs (brand story and enquiries) and the emergency
message has no prominent place. Proposal: Home gets a heading and call link
for emergencies, Services becomes one page per service with one purpose
each, About keeps only the story, and two overlapping blog posts merge.
