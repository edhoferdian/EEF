# Prompt caching economics

`references/llm-pipelines.md` shows how to mark a cacheable block. This file
is about whether caching pays, how to measure it, and how to keep it from
leaking data between users. Rates, minimum prefix lengths and retention
differ by provider and model and change often: look them up live for the
exact endpoint before using any number below.

## Structure the prompt for reuse

- Matching works on an identical prefix. Put what never changes first (tool
  definitions, system instructions, stable examples, reference material),
  and what changes last (the user question, timestamps, retrieved snippets).
- A change early in the prefix invalidates everything after it. Timestamps,
  request ids or reordered tool lists near the top silently kill the hit
  rate.
- Do not pad a prompt just to cross a minimum-length threshold; that is cost
  with no quality gain.
- Caching saves money and latency, not context window space.

## Cost arithmetic

Let `P` be the cacheable prefix tokens, `S` the changing suffix tokens, `r`
the number of requests that reuse the same prefix within the cache lifetime,
`c` the ordinary input price per token, `w` the cache-write multiplier and
`h` the cache-read multiplier (both relative to `c`, read from the provider's
price page).

- Without caching: `r * (P + S) * c`
- With caching: `P * c * w` (first write) `+ (r - 1) * P * c * h + r * S * c`

Break-even reuse: caching wins when `w + (r - 1) * h < r`, that is
`r > (w - h) / (1 - h)`. With, say, `w = 1.25` and `h = 0.1` the prefix needs
to be reused at least twice inside the cache lifetime; with `w = 1.0` it wins
from the second call. If requests are rarer than the cache lifetime, you pay
the write every time and save nothing. Output tokens are unaffected; for
output-heavy calls caching moves the total very little.

## Measure hit rate honestly

Record, per request, the counters the provider returns for: uncached input,
cache writes, cache reads, and output. Names differ by provider and API
version, so note the version beside the numbers.

- **Token hit rate** = cache-read tokens / (cache-read + cache-write +
  uncached input tokens). This is the one that tracks money.
- **Request hit rate** = requests with any cache read / requests eligible.
  Useful for spotting prefix breakage, misleading for cost.
- Compare against the arithmetic above before and after a change. If you have
  not measured hits on real traffic, call the saving unmeasured, not "about
  60%".

## Tenant-scoped keys and authorization

A cache hint is routing and accounting, not an access control.

- Authorize who may see content before it enters a shared prefix. Never
  place one tenant's documents in a prefix another tenant's request can
  match.
- Application-side caches (response caches, handles you manage yourself) get
  keys scoped by tenant, user or workspace, model and content revision:
  `tenant:{id}:model:{m}:rev:{n}:{hash(prefix)}`.
- Invalidate when permissions or content change; follow the provider's
  retention and deletion controls.
- Do not log private prompt contents while debugging hit rates; log counters
  and hashes.

## Minimum prefix and limits

Minimum cacheable length and retention differ by provider and model (the
old "about 1,024 tokens" rule of thumb is not universal): check the current
docs for the exact model before deciding a prefix is large enough.

## Common mistakes

- Dynamic data (date, user name) inside the system prompt.
- Tool lists built in non-deterministic order.
- One cache per call because the TTL expires between sparse requests.
- Trusting a provider's isolation as a substitute for your own scoping.

## Usage

**When it loads:** a pipeline repeats a large prompt prefix and the question
is cost, latency or hit rate; or caching is being added to a multi-tenant
LLM feature.

**Example invocations**

- "Hit rate cache prompt kita rendah, kenapa dan cara ngukurnya?"
- "Does prompt caching pay off for a support bot with a 12k-token policy prompt?"
- "Rancang kunci cache yang aman untuk beberapa tenant."

**Parameters**

| Name | Required | Values | Default |
|---|---|---|---|
| provider_model | required | exact endpoint and model | ask; prices looked up live |
| prefix_tokens | optional | number | measured from a sample request |
| reuse_per_window | optional | requests inside the cache lifetime | measured from logs |
| tenancy | optional | single, multi | single; multi forces scoped keys |

**Worked example.** Prefix 12,000 tokens, suffix 400, 50 requests per cache
window, `w = 1.25`, `h = 0.1` (placeholders; use the live price page).
Uncached: 50 * 12,400 = 620,000 token-units. Cached: 12,000 * 1.25 + 49 *
12,000 * 0.1 + 50 * 400 = 15,000 + 58,800 + 20,000 = 93,800. Roughly an 85%
input-cost reduction if the window holds. Then verify with counters: a token
hit rate far below the best case (about 94.8%: 12,000 * 49 / (12,400 * 50), since the first request writes and the suffix is never cached) means the prefix is breaking, usually
a timestamp near the top. Multi-tenant: per-tenant documents go after the
shared instructions and the key carries the tenant id.
