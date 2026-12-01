# The completeness gate

The gate is a script that fails CI when any locale is incomplete. It ships with
this skill: `scripts/locale-gate.mjs` (Node 20+, no packages). It reads one
config file, flattens every pack, and prints one `FAIL <rule> <locale> <key>:
<why>` line per problem, then `GREEN` or `RED` and a count.

Exit codes: `0` clean, `1` problems found, `2` bad usage or unreadable input
(the file is named in the message).

## Config

```json
{
  "source": "en",
  "packs": "locales/{code}.json",
  "locales": [
    { "code": "en", "scripts": ["Latin"], "status": "live" },
    { "code": "id", "scripts": ["Latin"], "status": "live",
      "reviewedBy": "A. Reviewer", "reviewedAt": "2026-11-01",
      "sameAsSource": ["Menu"] },
    { "code": "ar", "scripts": ["Arabic"], "status": "beta" },
    { "code": "en-XA", "status": "pseudo" }
  ]
}
```

`status` is `live`, `beta`, `hidden` or `pseudo`. A `pseudo` locale is exempt
from parity rules and must not appear in a production run.
`scripts` are Unicode script names (`Latin`, `Cyrillic`, `Arabic`, `Han`,
`Devanagari`, `Hiragana`, `Katakana`). List more than one where a language
needs it (Japanese: `Han`, `Hiragana`, `Katakana`).

Pack files may be nested or flat JSON. A **plural message** is an object whose
keys are all CLDR categories (`zero one two few many other`) and that contains
`other`.

## The rules

| Rule | Fails when |
|---|---|
| `registry` | no locales are registered (an empty list must not pass), the source is not registered, a registered locale has no pack, or a `pseudo` locale is present with `--production` |
| `parity` | a locale lacks a source key, or has a key the source does not (an extra key is usually a typo of a missing one) |
| `shape` | one pack has a plural where the other has a plain string |
| `empty` | a value is empty or whitespace |
| `tokens` | placeholders (`{x}`, `{{x}}`, `%{x}`, printf verbs) or markup tags differ from the source |
| `plural` | a plural message lacks a CLDR category the locale needs (Russian needs `one few many other`; passing token parity with only `one other` is not enough) |
| `untranslated` | a value is byte-identical to the source and is on neither the `--keep-as-is` list nor the locale's `sameAsSource` |
| `script` | under half the letters (after removing placeholders, keep-as-is terms, digits, punctuation) belong to the locale's scripts: transliteration |
| `length` | a value exceeds `maxLength` from the `--meta` sidecar (counted in code points) |
| `required` | a key demanded by `--required` is absent (how enum labels and API error codes get covered: the project generates that list) |
| `review` | a `live` locale has no `reviewedBy` and `reviewedAt` |

A `WARN plural` line means this runtime has no CLDR data for that code, so
categories were not checked for it.

Token extraction is a regex, not a per-stack parser. Keep the stack's own
message-compile step in CI as well (see `surfaces-and-stacks.md`).

## Usage

```bash
node skills/i18n-edho-ferdian/scripts/locale-gate.mjs --self-test
node skills/i18n-edho-ferdian/scripts/locale-gate.mjs --config locales.config.json
node skills/i18n-edho-ferdian/scripts/locale-gate.mjs --config locales.config.json \
  --required required-keys.txt --keep-as-is keep-as-is.txt --meta locales/_meta.json --production
```

| Flag | Required | Meaning | Default |
|---|---|---|---|
| `--config <file>` | yes (unless `--self-test`) | registry and pack path template | — |
| `--required <file>` | no | one dotted key per line, `#` comments | none |
| `--keep-as-is <file>` | no | brand and product terms never translated, one per line | none |
| `--meta <file>` | no | `{ "dotted.key": { "maxLength": 40 } }` | none |
| `--production` | no | also fail on a `pseudo` locale | off |
| `--self-test` | no | prove each rule can turn red; run once per machine and in CI | — |

Put the gate in **every** service's CI job (UI, API, workers), so no codebase
can drift.

## Prove it can fail

A parity check that loops over an empty list is green forever. The self-test
covers the main mutations (missing key, extra key, empty value, dropped
placeholder, dropped plural category, untranslated copy, transliteration,
empty registry, live locale without a review record). On a real project also do
it by hand once: delete one key from one pack and watch the run go red.

## Pseudo-locale sweep (the check that finds missed strings)

The gate sees only keys that exist. A string that was never extracted is
invisible to it. The sweep finds those:

1. Generate a `pseudo` locale (for example `en-XA`) from the source pack:
   accent the letters, pad about 35%, wrap each value in markers such as
   `⟦…⟧`. Leave placeholders, plural syntax and tags untouched.
2. Read `<html lang>` back to confirm the pseudo-locale is actually active. A
   knob that did not move proves nothing.
3. Drive every route from the router table (use `e2e-testing-edho-ferdian`)
   and fail on any visible text node, `placeholder`, `title`, `alt`,
   `aria-label` or `document.title` that lacks the markers.
4. Allow-list seed data and user content by selector rather than loosening the
   rule. A clipped marker means a layout that will not survive expansion.
5. Render every non-UI channel (email, PDF, SMS, generated documents) in the
   pseudo-locale and check the **rendered output**, not the template.

Also add per-stack source lints: no raw text in templates, no missing keys, no
unused keys, no call-site literal fallbacks.

## Worked run

```text
$ node scripts/locale-gate.mjs --config locales.config.json --production
FAIL parity id nav.billing: missing (present in source)
FAIL tokens id cart.total: placeholders or tags differ from source ({amount} vs none)
FAIL plural ru inbox.unread: missing CLDR category "many"
FAIL untranslated ms home.title: identical to source and not on a keep-as-is list
RED: 4 problem(s), 0 warning(s), 4 locale(s)
```

Fix order: parity first (it hides the rest), then tokens, plurals, then
untranslated and script.
