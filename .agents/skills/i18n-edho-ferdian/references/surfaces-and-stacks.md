# Where strings hide, and stack mechanics

"We missed a field" almost always means a whole **kind** of surface was never
on the list. In `plan` mode walk every section against the codebase and record
each hit as a row (surface, location, owner, phase). In review, ask which row a
new string belongs to.

## A. In UI code

1. Template text: headings, labels, buttons, table headers, empty states.
2. Attributes: `placeholder`, `title`, `alt`, `aria-label`, `<option label>`,
   submit `value`. Raw-text lints usually skip these.
3. Strings built in script: toasts, `confirm()`, chart titles and axes,
   tooltips formatted in callbacks, client-built CSV or clipboard text.
4. Validation messages: client form libraries ship English defaults. Native
   browser validation bubbles follow the browser's language, not the app's.
5. Document metadata: `<title>`, breadcrumbs, meta description, Open Graph,
   web-app manifest.
6. Third-party widgets: date pickers, editors, data tables ("Showing 1 to 10"),
   uploaders, maps, payment elements. Each has its own locale switch.
7. Static assets with text: images, SVGs, linked PDFs, uncaptioned video.
8. Secondary bundles: embeds, iframes, a second entry point. Each loads
   translations separately, or not at all.
9. Error and fallback pages: 404, 500, offline, maintenance pages served by the
   proxy rather than the app.
10. Fonts must cover every shipped script, and `lang` must be right for Han
    glyph variants.
11. Hard-coded fallbacks: `|| 'Text'`, English default props, `v-if` branches
    that print a literal when data is missing.

## B. In data (missed most often)

Enum and status labels, categories and taxonomies, seeded reference data with
English `name` columns (brand names stay, category names do not), imported
free text, config-as-data (plan tables, FAQ, onboarding steps), computed labels
("3 days ago", units appended in code).

**Store codes in data, translate at the edge.** Never store an English label as
the value and translate by matching the string. Vocabularies used for matching
or filtering stay separate from display labels. Text a user agrees to (terms,
consent) is versioned per locale, and the accepted locale and version are
stored.

## C. From the server

API messages shown verbatim (prefer stable codes plus parameters rendered by
the client), server-side validator defaults, server-rendered pages, generated
documents (PDF, invoices, `.ics`, CSV headers and enum cells), background-job
output (needs the recipient's stored locale), raw infrastructure errors that
reach the screen, and non-ASCII download filenames (`filename*=UTF-8''…`).

## D. Out of the app

Email templates (often in a third-party tool), SMS and push (a single
non-Latin character can halve an SMS because of the encoding), store listings
and legal pages (legal text needs legal review per language), support macros,
hosted identity pages (they have their own locale parameter), outbound webhooks
rendered in a customer's tool, link-preview cards.

## E. Formatting (not strings, still locale)

Dates, times, time zones, numbers, currency, units, phone and address formats,
name order, list joining, sorting and collation, search stemming, first day of
the week, pluralised counts.

- Format through the locale-aware formatter (`Intl.*` in JS, CLDR-backed
  libraries elsewhere) with the resolved locale passed explicitly. Never
  assemble a date by hand.
- Store **instants** in UTC and format at the edge with an explicit IANA zone.
  Store **future local events** (appointments) as local datetime plus zone id,
  because a UTC instant shifts when zone rules change.
- Currency is a business fact, not a locale fact.
- SSR hydration: server and browser can format the same call differently (ICU
  data, default zone). Pass the zone explicitly or format on the client only,
  and treat hydration warnings as failures in the sweep.

## Grep starters

- literal text between tags; `placeholder="`, `title="`, `alt="`, `aria-label="`
- `alert(`, `confirm(`, `toast(`, `.message =`, `throw new Error('` that reaches the UI
- `|| '`, `?? '`, `%||% "` next to a lookup call
- `toFixed(`, `+ '%'`, `'$' +`, month-name arrays, `n === 1 ?`, `count > 1 ?`
- reference-table columns named `name`, `label`, `title`, `description`

## Stack mechanics

Confirm each point against the library's current docs before relying on it
(use the live docs lookup in `skill-authoring-edho-ferdian` §9); library
defaults change.

| Stack | Named argument | Plurals | Gotchas |
|---|---|---|---|
| vue-i18n | `{name}` | `a \| b \| c` by count; default rule is English-like, register `pluralRules` for Russian, Arabic, Polish | `{ } @ $ \|` are syntax; a literal `@` is `{'@'}`; use component interpolation, not `v-html` |
| nestjs-i18n | `{name}` | object keyed by CLDR category | a miss can return the key silently unless `throwOnMissingKey` is on; never pass a per-call `defaultValue` literal; give every validator rule a message key |
| go-i18n | `{{.Name}}` | per-category fields | template syntax errors appear at runtime, so parse every message in CI |
| `x/text/message` | printf verbs | `plural.Selectf` | use explicit indexes `%[1]s`; Go's `time` has no localized month names |
| ICU MessageFormat | `{name}` | `{n, plural, one {…} other {…}}` | apostrophe escaping; translators break nested braces, so parse in CI |

**Server-rendered or per-request frameworks:** create the i18n instance **per
request**, never as a module singleton, or one request's locale leaks into
another's render. Set `<html lang dir>` from the resolved locale in the server
entry. Each separate build (an embed, a second entry point) needs the i18n
plugin and its own locale loading.

**JS dates:** prefer `Intl.DateTimeFormat` and `Intl.RelativeTimeFormat`. If a
date library is used for arithmetic, check its locale-code casing, whether each
locale must be imported, and that locale selection is per instance, not global.

**PostgreSQL:** translatable reference data as a side table
`(entity_id, locale, field, value)` (a parity query is a `GROUP BY … HAVING`) or
a per-field `jsonb` map; ICU collation per locale for user-visible sorts, applied
in the database for paginated lists; after an ICU or OS upgrade, `REINDEX`
text indexes on that collation and refresh its version; full-text search config
chosen from the registry, not hard-coded `'english'`; UTF-8 everywhere.

**Pack layout:** one file per locale (`locales/<code>.json`), nested by feature,
the source file being the schema. Translator metadata goes in a sidecar because
JSON has no comments. Encoding is declared at every ingest boundary (file reads,
CSV, DB connection, HTTP `charset`, email MIME), with a fixture holding accented
Latin, CJK, Arabic and an emoji; verify the built artifact contains every
registry locale.

## Usage

| You say | Do | Parameters |
|---|---|---|
| "string apa saja yang belum kita terjemahkan?" | walk A to E against the repo, list rows | `scope` (default: whole repo), `output` (default: table in the reply) |
| "kenapa tanggal beda di server dan browser?" | section E, hydration | `timezone` (default: from config) |
| "pakai vue-i18n atau apa?" | stack table, then hand off | `stack` (default: detected) |

Worked example: `worked-i18n.md`.
