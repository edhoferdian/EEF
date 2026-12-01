# Tracking anti-patterns, with detection

Use while auditing code or reviewing a plan. Each row has a quick `rg` probe;
confirm by reading before reporting.

| # | Anti-pattern | Why it hurts | Probe |
|---|---|---|---|
| 1 | Personal data in properties (email, name, free text, token) | privacy risk, destination clean-up | `rg -n "track\(.*(email|name|phone|token)" ` |
| 2 | Page-view events for every route | volume with no question behind it | `rg -n "page_?view"` |
| 3 | Button clicks as proxies for outcomes | clicks fire without the outcome happening | `rg -n "(clicked|click)_"` |
| 4 | Variant in the name (`_v2`, `_pro`, `_mobile`) | splits one behaviour into many series | `rg -n "track\([^)]*_(v\d|pro|mobile|web)"` |
| 5 | Scattered raw SDK calls, no wrapper | no single place for naming, validation or kill switch | count of SDK imports outside one module |
| 6 | Event names as inline strings | typos create silent new events | `rg -n "track\(['\"]"` |
| 7 | Derived counts sent as events (`user_count_changed`) | computable from other events | review names ending in `_count` |
| 8 | Same property, different meaning or type | breaks every report that joins on it | compare property names across events |
| 9 | No owner and no question per event | nobody can retire it | plan rows missing `owner` or `question` |
| 10 | Identify called on every page load | duplicate profile writes | `rg -n "identify\("` |
| 11 | Blocking sends, uncaught errors in the wrapper | analytics outage breaks the product | wrapper without try/catch or without async dispatch |
| 12 | Group or account context missing on B2B events | cannot report by customer | events lacking account id in a B2B product |
| 13 | Tracking fired from tests or local dev | polluted production data | no environment gate in the wrapper |
| 14 | Orphaned events (code path removed, event stays in dashboards) | dashboards that never move | audit LIVE/ORPHANED status |
| 15 | Free-text enumerations | unbounded cardinality | property values coming straight from user input |
| 16 | Tracking added with no plan row | the plan is already out of date | events found in code, absent from plan |

## Usage

| You say | Parameters |
|---|---|
| "cek anti-pattern tracking di repo ini" | `scope` (default: repo), `fix` (default off: report only) |

Report each hit as `#<number> file:line`, with the rule and one suggested
replacement. Do not rewrite code during an audit.
