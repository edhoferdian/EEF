# Worked Example: simplifying one order-pricing function

## The ask

"Sederhanakan `price_order()` di `orders/pricing.py`. Nesting-nya kebanyakan
dan ada wrapper yang gak ngapa-ngapain."

## Step 1: Phase 0, safety net

`pytest tests/test_pricing.py -q` runs and passes (14 tests). A quick look
shows no test for the loyalty-discount branch. Choice put to the user:
write two characterization tests that lock in today's output for that branch
(done, they pass on the untouched code), or accept trivial-only changes. The
user picks the tests.

Baseline after the new tests: `16 passed`.

## Step 2: Phase 1, targets

| # | Hotspot | Direction | Evidence |
|---|---|---|---|
| 1 | `price_order()` nests 5 levels | under-factored | two `if` pyramids, one `else` that only returns |
| 2 | `compute_tax_wrapper()` | over-factored | one caller, calls `compute_tax()` and returns it unchanged |
| 3 | `DiscountStrategy` base class | candidate | 2 call sites, same shape: left alone |

## Step 3: Phase 2, one pattern at a time

1. Guard clauses in `price_order()`: depth 5 to 2.
   `pytest tests/test_pricing.py -q` gives `16 passed`.
2. Inline `compute_tax_wrapper()` at its single caller and delete it.
   `pytest tests/test_pricing.py -q` gives `16 passed`.

Each step is its own commit, so either reverts alone:
`refactor(pricing): flatten price_order with guard clauses`, then
`refactor(pricing): inline compute_tax_wrapper`.

## Step 4: report (excerpt)

| Hotspot | Change | Tests |
|---|---|---|
| `price_order()` | nesting 5 to 2, 38 to 29 lines | pass |
| `compute_tax_wrapper()` | inlined, 1 layer removed | pass |
| `DiscountStrategy` | kept: only 2 call sites, not 3+ that diverge | n/a |

Safety net: the loyalty branch is covered by characterization tests that
record current behaviour, not intended behaviour. The tax-rounding path has
no test; step 2 only moved a call and changed no condition.

## What to check yourself

`git diff --stat` shows only `orders/pricing.py` and the new test file, and
no step mixed in a bug fix. If one had surfaced, it would be listed in the
report and left for its own change.
