# Site migration — protect search traffic when addresses change

Search losses after a move nearly always trace back to three things:
addresses that changed without a redirect, titles and descriptions that did
not travel, and internal links still aimed at the old locations. The new
platform is seldom to blame. The lowest-risk move changes the platform and
keeps everything else identical, since each unchanged address is one fewer
redirect to get right. The redirect-testing loop is in `fix-recipes.md`;
page structure questions go to `information-architecture.md`.

## 1. Know what exists today

Gather the complete list of addresses the old site answers on, from several
sources at once: a crawl, the CMS export, the live sitemap, and server logs
if you can get them. A crawl alone misses pages only outside sites link to.

For each address note the response code, title, description, canonical, H1
and whether the sitemap lists it. Where data exists, add weight: search
clicks and impressions, visits, conversions and inbound links. Heavily
weighted pages deserve the most care and get checked first.

Then give every address a fate and keep the decisions in one table that
becomes the redirect map:

| Old address | Fate | New address | Reason |
|---|---|---|---|
| `/our-services/decks.html` | Carry over | `/services/decks` | Best performer in search |
| `/deck-staining` | Fold into another page | `/services/decks` | Thin page, same audience and purpose |
| `/2019-holiday-hours` | Retire | none | Stale, nobody links to it |

Also record what an automated import will not bring along (often addresses,
metadata, redirects, structured data, image descriptions) and plan to
rebuild those by hand. Collect any redirects the old site already has so they
can be merged into the new map instead of stacking.

## 2. Build the redirect map

- Send each old address to its closest equivalent with a permanent
  redirect. A folded page goes to the page that took over its content.
- Do not point everything at the home page; search engines may read that as
  a missing page and the visitor leaves. If no equivalent exists, answer
  404 or 410 and give the error page links to the main sections. Check the
  search engine's current guidance on this.
- Avoid chains: the old address goes straight to the final one. Re-aim old
  redirects left by earlier migrations.
- Decide how query strings behave. Tracking parameters should pass through;
  parameters that choose content (`?id=`, `?page=`) need explicit rules.
  Hosts treat these differently, so test on the real one.
- Variants (uppercase, trailing slash, `www` or not, `http`) should each
  reach the final address in one step.
- Test the whole map by script before launch and again right after the
  switch: for every redirected address expect one hop, a permanent
  redirect, and a target that answers 200.

## 3. Address rules for the new site

Lowercase; words separated by hyphens; short, in the visitor's vocabulary;
stable (describe the thing, not its date or database number); a path that
mirrors the hierarchy; one trailing-slash convention enforced by redirect.

## 4. Launch day

- Freeze content edits for the switch window.
- After switching, run the redirect test and inspect the most valuable
  pages for status, canonical, title and structured data. Check
  `robots.txt` first: a block left over from staging is the classic launch
  failure. Submit the new sitemap.
- Moving to a new domain? Use the search console's change-of-address
  tool for the old property once redirects are live, and verify both
  properties beforehand.
- Keep the old host's redirects running; never let the old domain or its
  certificate lapse.
- Update internal links to point at the new addresses rather than leaning on
  redirects.

## 5. The weeks after

Save a baseline before the move, then compare impressions, clicks, indexed
page counts and crawl errors against it for at least two weeks. Read new
404s daily at first and add redirects where real demand shows up. A dip
while pages get re-crawled is normal; escalate if valuable pages do not
recover or an entire section drops out of the index.

## When one path lives on another system

If a path such as `/blog` is served by a different application behind a
reverse proxy, make sure canonicals, sitemap entries and internal links use
the single public host, and that robots rules, cookies and redirects behave
the same on both sides.

## Finished when

- [ ] Every address has a fate, and each redirected one has a passing test
- [ ] Metadata, structured data and image text carried over
- [ ] `robots.txt`, sitemap and canonicals correct on production
- [ ] Baseline saved and a two-week review owned by someone

## Usage

**Loads when:** the user is moving a site: new platform, new domain, URL
restructure, or HTTP to HTTPS: "migrasi situs", "ganti domain", "pindah ke
Next.js", "takut ranking turun".

**Example invocations**

- "Rencanakan migrasi WordPress ke Next.js tanpa kehilangan ranking."
- "Build the redirect map for moving example.com to the new domain."
- "Cek hasil migrasi kemarin, trafik turun?"

| Parameter | Required | Values | Default |
|---|---|---|---|
| old site | required | domain or URL list | none (ask) |
| new site | required | new host or URL scheme | none (ask) |
| phase | optional | plan, map, launch check, post-launch watch | plan |
| data | optional | crawl export, analytics, search console | crawl what is reachable; state the gap |

**Worked example.** A 40-page CMS site moves to a static build. Crawl plus
sitemap show 43 addresses (three only appear in logs). The table carries over
31, folds 7 into 3 pages, and retires 5. The script finds two chains and one
redirect that lands on a 404; both are fixed before launch. After the switch
`robots.txt` still blocks everything (a staging leftover) and is corrected
within the hour; the two-week review shows impressions back to baseline.
