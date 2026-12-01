# Locale registry, fallback and copy-change policy

## One registry

One module or JSON file is the only list of supported locales. Server, client,
every service, the gate, the build config and the language switcher all read
it. Each entry carries:

- the BCP 47 code, plus a per-library mapping where libraries disagree
  (`pt-BR` in BCP 47, `pt-br` in dayjs, `pt_BR` in ICU and Postgres);
- the endonym (the language's name in itself), shown by the switcher;
- text direction and expected script(s), which the gate's script rule uses;
- the fallback chain;
- release status (`live`, `beta`, `hidden`, `pseudo`) and review record
  (`reviewedBy`, `reviewedAt`).

Rules:

- **Fallback chains stay inside one language.** `es-419 → es → source` is fine.
  A creole falling back to its European lexifier, or a Chinese variety falling
  back to a different script, shows the reader another language. Better: the
  source language plus a reported gap.
- **The switcher shows endonyms, not flags.** A flag is a country. Add regional
  qualifiers where variants coexist ("Português (Brasil)").
- **Resolution order is fixed:**
  1. Public, indexable routes: the URL locale wins. A request without one is
     redirected to the best match (cookie, then `Accept-Language`, then
     default). A saved profile never overrides the URL, or `/es/page` renders
     another language and gets indexed wrong.
  2. Signed-in app routes: saved profile, then URL or `?lang=`, then cookie,
     then `Accept-Language`, then default. Changing language writes both the
     profile and the cookie.
  3. Name the cookie once in the registry module. Do not invent a second one.
- **Cache keys carry the locale** (SSR cache, CDN rules, HTTP cache `Vary`), or
  one user's language is served to the next.
- **Pass the resolved locale explicitly** through request context, every
  downstream call (one header defined in the shared contract), queued jobs and
  event payloads. Anything sent later (email, reminder) reads the recipient's
  stored locale, not the locale of whoever triggered it.

## One lookup, one fallback policy

All string resolution goes through one function per runtime. The missing-key
behaviour is configured there, once:

| Environment | Missing key |
|---|---|
| dev and test | loud: throw, or render a visible marker and log |
| production | fall back along the chain to the source language **and report** (log or metric with key and locale) |

Never blank, never the raw key, never silent. Check what the chosen library
does by default; some return the key with no log.

**Banned: call-site fallbacks that carry a user-facing literal**
(`t('x') || 'English text'`, `t('x') ?? 'Text'`, a per-call `defaultValue`).
They defeat the parity gate, hide the gap from reviewers, and make two layers
of one app disagree about what a miss does. Enforce with a lint.

**Never render a translation as raw HTML.** Translators and MT are input you
do not control; use component interpolation instead.

**Message format.** Whole sentences, named arguments where the syntax allows
(so translators can reorder), explicit indexes for printf-style (`%[1]s`).
Plurals use CLDR categories for the target language. Dynamic keys go through a
typed map (`Record<Status, Key>`), never `t(`status.${s}`)`.

## Changing source copy

A reworded source string silently invalidates every translation of it. Default
policy: **new meaning means a new key**, and the old key is deleted, so parity
forces every pack to be revisited. Typo and punctuation fixes keep the key.

For churn-heavy projects, track staleness instead, but only with all of this:
a sidecar `sourceHash` (sha256 of the trimmed, NFC-normalised source) per
translation; a check that fails when the current hash differs; one documented
command a reviewer runs to re-stamp a translation that still holds. The
re-stamp is the record that the language was looked at, not skipped. The gate
shipped here does not check hashes, so a staleness policy needs its own step.

## Usage

| You say | Do | Parameters |
|---|---|---|
| "bikin registry locale" | write the registry module, then wire it into the gate config | `source` (required), `locales` (required), `fallback` per locale (default: source) |
| "kenapa halaman /id tampil Inggris?" | audit resolution order and cache keys against this file | `route` (required), `stack` (default: detected) |
| "ubah teks tombol ini" | decide new key vs typo fix | `old`, `new` (required) |

Worked example: `worked-i18n.md`.
