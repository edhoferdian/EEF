# Site migration — keep the traffic when URLs change

Most traffic lost in a migration comes from URLs that changed with no
redirect, metadata that did not come across, and internal links still
pointing at old addresses; the new platform itself is rarely the cause. The
safest migration changes the platform and nothing else: every URL you keep
is one you do not have to redirect. Fix recipes for the redirects
themselves are in `fix-recipes.md`; page structure in
`information-architecture.md`.

## Before: inventory every live URL

1. **Export every URL the old site serves** by combining a crawl, the CMS
   export, the current sitemap and, if available, server logs. A crawl alone
   misses pages that only other sites link to.
2. **Record per URL**: status code, title, meta description, canonical, H1,
   whether it is in the sitemap.
3. **Add weight** where you can: search impressions and clicks, visits and
   conversions, inbound links. Heavy pages get the most care and the first
   spot-checks.
4. **Decide each URL's fate** in one table; it becomes the redirect map.

| Old URL | Decision | New URL | Why |
|---|---|---|---|
| `/our-services/decks.html` | Keep (moves as is) | `/services/decks` | Top page by clicks |
| `/deck-staining` | Merge | `/services/decks` | Thin, same reader and job |
| `/2019-holiday-hours` | Drop | none | Out of date, no inbound links |

5. **Check what the import carries.** Many imports move body content but not
   URLs, metadata, redirects, structured data or image alt text. List what
   must be rebuilt by hand.
6. **Collect the old site's existing redirects** and fold them into the new
   map so nothing chains.

## The redirect map

- **One-to-one permanent redirects** from each old URL to its closest
  equivalent. A merged page goes to the page that absorbed it.
- **Never send everything to the home page.** Search engines may treat that
  as a missing page and the visitor is lost. A dropped page with no
  equivalent returns 404 or 410, with a useful 404 page that links to the
  main sections. Confirm current behaviour in the search engine's docs.
- **No chains**: old A goes to final C directly. Re-point older redirects.
- **Query strings**: tracking tags pass through untouched; parameters that
  select content (`?id=`, `?page=`) need their own rule. Test on the real
  host, platforms differ.
- **Variants**: uppercase, trailing slash, `www`/bare and `http` forms reach
  the final URL in one hop.
- **Test with a script** before launch and again right after: for every old
  URL, one hop, a permanent redirect whose target returns 200. Write it as
  a short `curl` loop over an `old,new` list (see `fix-recipes.md`).

## URL rules for the new scheme

Lowercase; hyphens between words; short and readable in the visitor's words;
stable (name the thing, not its date or database id); path mirrors the
hierarchy; one trailing-slash policy enforced by redirect.

## Launch

- Freeze content changes during the switch window.
- Switch, then immediately run the redirect test and spot-check the heaviest
  pages: status, canonical, title, structured data, `robots.txt` (a leftover
  staging block is the classic launch failure), sitemap submitted.
- Keep the old host's redirects alive; never let a domain or certificate
  lapse.
- Update internal links to the new URLs instead of relying on redirects.

## After: watch for two weeks at least

Compare impressions, clicks, indexed pages and crawl errors to the baseline
you saved before. Review new 404s daily at first and add redirects for real
demand. Expect a dip while pages are re-crawled; escalate when heavy pages
do not recover or a section vanishes from the index.

## A section on another host

When one path (such as `/blog`) is served by a different system through a
reverse proxy, check that canonical, sitemap entries and internal links use
the one public host, and that cookies, `robots.txt` and redirects behave
the same on both sides.

## Done means

- [ ] Every old URL has a decision and a tested redirect or a deliberate 404/410
- [ ] Metadata, structured data and alt text carried over
- [ ] `robots.txt`, sitemap and canonicals correct on production
- [ ] Baseline saved, two-week watch scheduled with an owner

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

**Worked example.** Old site: 40 pages on a CMS; new site: a static build.
The crawl plus sitemap lists 43 URLs (three only in logs). The table keeps
31, merges 7 into 3 pages, drops 5. The script finds two chains and one
redirect to a 404; fixed before launch. After launch, `robots.txt` still
blocks all, a leftover from staging, and is corrected within the hour; the
two-week watch confirms impressions recovered.
