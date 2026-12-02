# Language Lens — R

**FOLD-M.** Medium-depth and plausible; no evidence of an R project of
Edho's own yet.

**Detect.** `.R`/`.r`/`.Rmd`/`.qmd` files, a `DESCRIPTION` file (package), an
`renv.lock`, `NAMESPACE`, or a `shiny` app (`app.R`, `ui.R`/`server.R`) in
scope. **Package** items apply when `DESCRIPTION` exists; **analysis script**
items apply to `.R`/`.Rmd`/`.qmd` outside a package; **Shiny** items when
`shiny` is imported.

**Boundary — read before flagging anything.** Generic injection, secrets,
nesting and magic numbers belong to `references/review-checklist.md`. This
lens covers **R semantics, vectorization, data-frame idiom, reproducibility,
package hygiene and Shiny reactivity**. Statistical validity is out of scope
for a code review unless the code contradicts its own stated method.

**Code placement.** Findings land as **CQ-27 (R idiom and reproducibility
anti-patterns)** under Domain 1.

---

## Ground-truth commands

```r
lintr::lint_dir("R")                       # style and many correctness lints
styler::style_dir("R", dry = "on")         # formatting diff without writing
devtools::check()                          # R CMD check for a package
testthat::test_dir("tests/testthat")       # or devtools::test()
renv::status()                             # lockfile vs library drift
covr::package_coverage()                   # coverage
```

```bash
Rscript -e 'rmarkdown::render("report.Rmd")'   # confirms the document knits from a clean session
```

---

## Lens criteria

### HIGH

- **Non-reproducible state**: `setwd()` with an absolute path, `rm(list =
  ls())` at the top of a script, reliance on the workspace image
  (`.RData`), no seed before random operations (`set.seed()`), no `renv`
  lockfile for a project others must reproduce. Use project-relative paths
  (`here::here()`). **CQ-27.**
- **Silent recycling and coercion**: arithmetic between vectors of unequal
  length recycles with only a warning; `c()` coerces to the widest type;
  `ifelse` drops attributes (dates become numbers); `sapply` returns
  inconsistent types (use `vapply` or `purrr::map_*`). **CQ-27.**
- **`1:length(x)` and `1:n` loops** that run `c(1, 0)` when `x` is empty; use
  `seq_along(x)`/`seq_len(n)`. **CQ-27.**
- **`T`/`F` instead of `TRUE`/`FALSE`** (both reassignable); `==` against `NA`
  (always `NA`; use `is.na()`); `&&`/`||` with vectors (error in R ≥ 4.3).
  **CQ-27.**
- **Growing objects in a loop** (`result <- c(result, x)`, `rbind` per
  iteration): quadratic; preallocate or collect in a list and bind once.
  **CQ-27.**
- **Row-by-row loops over data frames** where a vectorized or grouped
  operation (`dplyr`, `data.table`) is the idiom. **CQ-27.**
- **Non-standard evaluation hazards**: `subset()`/`with()` inside functions,
  `library()` of a package that masks a base function without an explicit
  `pkg::fn`, column names as strings vs symbols in `dplyr` (use `.data[[col]]`
  or `{{ }}`). **CQ-27.**
- **`eval(parse(text = ...))`** on any non-constant string, `source()` of a
  remote or user-provided file. Route to `security-review-edho-ferdian`.
  **CQ-27.**
- **Package: `library()`/`require()` inside package code** instead of
  `Imports` plus `pkg::fn`; undeclared dependency; missing `@importFrom`;
  `<<-` modifying package globals. `R CMD check` confirms. **CQ-27.**
- **Shiny: expensive work inside a `reactive` that re-runs on every input**,
  missing `req()`/validation so the app errors on an empty input, reactive
  values mutated in an observer without isolation (`isolate`), no
  `bindCache`/`debounce` on heavy inputs, global mutable state shared across
  sessions. **CQ-27.**

### MEDIUM

- **Factors and strings**: `stringsAsFactors` assumptions (default changed in
  R 4.0), `as.numeric(factor)` returning level codes, factor levels dropped
  silently by `droplevels`/joins. **CQ-27.**
- **Join and merge cardinality** not checked (`merge`/`left_join` duplicating
  rows on non-unique keys); use `relationship =` in `dplyr` ≥ 1.1 or assert
  uniqueness. **CQ-27.**
- **Missing-value policy implicit**: `na.rm = TRUE` sprinkled everywhere with
  no comment on why NA appears. **CQ-27.**
- **Date/time zones**: `as.POSIXct` with the session time zone, `Sys.Date()`
  inside functions (not testable). **CQ-27.**
- **Reading with guessed types** (`read.csv` defaults), no `col_types`
  (`readr`) for a file whose schema matters. **CQ-27.**
- **Style**: mixed `<-` and `=`, camelCase and snake_case mixed, deep pipe
  chains with side effects, no `roxygen2` docs on exported functions.
  **CQ-27.**
- **Plots**: base `plot` state changes (`par`) not restored with `on.exit`;
  hard-coded dimensions in saved figures. **CQ-27.**

---

## Testing lens

- `testthat` 3e with snapshot tests for printed/plot output
  (`expect_snapshot`, `vdiffr`) and `withr` to scope options, env vars and
  seeds.
- Test the document or pipeline end to end from a clean session
  (`targets::tar_make()`, `rmarkdown::render`), not only functions.
- Data fixtures small and committed; never read the real warehouse in tests.

---

## False-positive traps

- `T`/`F` in an interactive scratch script is style, not a defect.
- `sapply` returning a guaranteed-atomic result on a fixed-type input is
  acceptable, though `vapply` documents it.
- `<<-` inside a closure that builds a counter or memoizer is intended.
- Loops that are inherently sequential (each step depends on the last) are
  not vectorization misses.
- `library()` in an analysis script or app entry point is normal; the rule is
  for package code.

## Escalate to general domain when…

- Credentials sit in `.Rprofile`, `.Renviron` committed, or a connection
  string: `security-review-edho-ferdian`.
- Model evaluation, leakage or metric choice: `code-review-edho-ferdian/
  references/mle-lens.md`.
- Slow code needing a profile (`profvis`, `bench`): `performance-audit-edho-ferdian`.

---

## Usage

**When it loads.** `.R`/`.Rmd`/`.qmd` files, a `DESCRIPTION`, or `renv.lock`
in scope.

**Example invocations.**

- ID: "review skrip R analisis ini, bisa direproduksi gak?"
- ID: "cek app Shiny ini, kenapa lambat setiap ganti input"
- EN: "review this R package for CRAN-style issues"
- EN: "audit this R Markdown report for reproducibility"

**Parameters.**

| Name | Required | Values | Default |
|---|---|---|---|
| `kind` | optional | `package`, `analysis`, `shiny`, `report` | detected |
| `style` | optional | `tidyverse`, `base`, `data.table` | detected from imports |
| `scope` | optional | `diff`, path, `repo` | `diff` |

**Worked example.**

```r
setwd("C:/Users/ed/project")
res <- c()
for (i in 1:length(files)) {
  d <- read.csv(files[i])
  res <- rbind(res, d[d$score == NA, ])
}
```

- **[HIGH, CQ-27]** `setwd()` with an absolute path breaks on every other
  machine; use `here::here()`.
- **[HIGH, CQ-27]** `d$score == NA` is always `NA`, so the filter returns
  rows of `NA`; use `!is.na(d$score)` or `is.na()` as intended.
- **[HIGH, CQ-27]** `1:length(files)` misbehaves for an empty vector and
  `rbind` in a loop is quadratic; use `seq_along(files)` and
  `purrr::map(files, read_csv) |> list_rbind()`. Confirm with `lintr`
  (`seq_linter`, `equals_na_linter`).
