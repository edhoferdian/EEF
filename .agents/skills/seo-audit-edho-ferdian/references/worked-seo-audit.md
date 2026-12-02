# Worked Example — "situs hilang dari Google setelah rilis"

## The ask

"Setelah rilis minggu lalu, halaman produk kami hilang dari Google. Tolong
cek penyebabnya."

## Step 1 — scope (Phase 0)

Repo access is available, so the repo is the ground truth. The site is
Next.js App Router. Sampled page types: home, `/produk` listing,
`/produk/[slug]` detail, one blog article. Not available: Search Console
data, so any ranking or CTR claim stays low confidence.

## Step 2 — check and prove it from outside

Read `app/robots.ts`, `app/sitemap.ts`, the layout's `metadata` and the
detail page. Then confirm against the live site with the checks in
`fix-recipes.md`:

```text
curl -sI https://example.com/produk/kopi-arabika
curl -s  https://example.com/robots.txt
```

Illustrative result: the response carries `x-robots-tag: noindex` and
`robots.txt` has `Disallow: /produk`. Both are traced to a staging flag
that the release copied into production.

## Step 3 — ranked findings (Phase 2) and reflection (Phase 3)

```text
[CRITICAL] Product pages send noindex
Location: next.config.js:18 (headers), live response header
Issue: x-robots-tag: noindex on /produk/*; Google drops these pages.
Fix: remove the header rule or gate it on the staging environment.
Confidence: High confidence (response header read directly)

[CRITICAL] robots.txt disallows /produk
Location: app/robots.ts:9
Fix: drop the disallow; keep it for /admin only.
Confidence: High confidence

[MEDIUM] Detail pages share one title
Location: app/produk/[slug]/page.tsx:12
Fix: generateMetadata with the product name.
Confidence: High confidence
```

Reflection: the `/terima-kasih` page is also noindex, which looks
intentional, so it is not listed as a defect.

## Step 4 — fix and verify

After the user approves the change, redeploy and repeat the two `curl`
checks: the header is gone and `robots.txt` no longer lists `/produk`.
Recovery in Google depends on recrawling and cannot be verified in one
session; the report says to request indexing and watch Search Console.

## Step 5 — report

Saved as `./seo-audit-site.md` with the fix-priority list (both Critical
items touch every product URL, so they come first), the reflection notes,
and "not checked: Search Console data, ranking positions".
