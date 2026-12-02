# Language Lens — Elixir (OTP, Phoenix, Ecto)

**FOLD-M.** Medium-depth and plausible; no evidence of an Elixir project of
Edho's own yet.

**Detect.** `mix.exs` at the repo root, or any `.ex`/`.exs`/`.heex` file in
scope. `phoenix` in `mix.exs` deps → **Phoenix** items; `ecto`/`ecto_sql` →
**Ecto** items; `oban` → **Oban** items.

**Boundary — read before flagging anything.** Generic injection, secrets,
nesting and magic numbers belong to `references/review-checklist.md`. This
lens covers **BEAM/OTP process design, pattern-matching idiom, Ecto query
correctness and Phoenix conventions**.

**Code placement.** Findings land as **CQ-25 (Elixir / OTP / Ecto
anti-patterns)** under Domain 1.

---

## Ground-truth commands

```bash
mix compile --warnings-as-errors
mix format --check-formatted
mix credo --strict                  # idiom and consistency
mix dialyzer                        # success typing; slow first run
mix test --cover
mix deps.audit && mix sobelow       # dependency and Phoenix security scan
mix xref graph --label compile-connected   # compile-time dependency tangles
```

---

## Lens criteria

### HIGH

- **Unsupervised or wrongly supervised processes**: `spawn`/`Task.start`
  for work that must survive, `GenServer.start` instead of `start_link` under
  a supervisor, a restart strategy that hides crash loops
  (`max_restarts` too high), a worker holding state that cannot be rebuilt.
  **CQ-25.**
- **GenServer as a bottleneck or global lock**: heavy computation or blocking
  I/O inside `handle_call`, so every caller queues behind it. Do the work in
  the caller or a `Task`, keep the server for state. Unbounded mailbox growth
  from `cast` faster than it is consumed. **CQ-25.**
- **Using processes to organize code**: a GenServer where plain functions and
  a struct would do. **CQ-25.**
- **Atom exhaustion**: `String.to_atom/1` on external input; use
  `String.to_existing_atom/1` or keep strings. **CQ-25.**
- **Ecto N+1 and missing preloads**: associations accessed in a loop,
  `Repo.all` then `Enum.map(&Repo.get...)`; use `preload`/joins; check with
  the query log or `Ecto.Adapters.SQL.Sandbox` counters. **CQ-25.**
- **`Repo.insert`/`update` multi-step without `Ecto.Multi`/`Repo.transact`**,
  leaving partial state on failure. **CQ-25.**
- **Changeset bypass**: `Ecto.Changeset.change/2` or `Repo.insert!` on
  external params instead of `cast/4` with an explicit permitted-field list
  and validations. **CQ-25.**
- **Raising for expected failure** (bang functions in request flow) instead of
  `{:ok, _}`/`{:error, _}` tuples and `with`; or a `with` whose `else` swallows
  unmatched errors. Let it crash applies to unexpected faults, not validation.
  **CQ-25.**
- **Blocking the Phoenix request or LiveView process**: slow external calls in
  `mount`/`handle_event`; large assigns pushed over the socket; `assign` of
  whole collections instead of `stream/3`. **CQ-25.**

### MEDIUM

- **Pattern matching and guards**: long `if/else` or `cond` that should be
  function-clause matching; catch-all `_` clause hiding a new variant; map
  access with `map.key` where `Map.get`/pattern match is meant (the former
  raises `KeyError`). **CQ-25.**
- **Pipe misuse**: piping into a function whose first argument is not the
  subject, single-step pipes, or pipelines that start with a bare function
  call instead of a value. **CQ-25.**
- **List performance**: `++` in a loop, `length(list)` in a guard on long
  lists, `Enum` over a large collection that should be `Stream`; `Enum.at` on
  linked lists. **CQ-25.**
- **Typespecs and docs**: public functions without `@spec`/`@doc`, `@moduledoc
  false` left everywhere, a struct without `@enforce_keys` for required
  fields. **CQ-25.**
- **Application config read at compile time** (`Application.get_env` in a
  module attribute) where runtime config is needed; secrets in `config.exs`
  instead of `runtime.exs`. **CQ-25.**
- **Oban jobs not idempotent**, no `unique` or `max_attempts` thought through,
  large args blobs instead of ids. **CQ-25.**
- **Telemetry and logging**: `IO.inspect`/`dbg` left in committed code,
  `Logger` with string interpolation instead of lazy macros for expensive
  values. **CQ-25.**

---

## Testing lens

- ExUnit with `async: true` where tests share nothing; Ecto sandbox in
  `:manual` mode with `Sandbox.checkout`; avoid `Process.sleep` and use
  `assert_receive` with a timeout.
- Property tests (`StreamData`) for parsers and pure transformations.
- Mox for behaviours, and only for behaviours; do not mock modules ad hoc.

---

## False-positive traps

- `spawn_link`/`Task.async` inside a function that awaits it is fine.
- `String.to_atom` on a compile-time constant or a closed, validated set is
  fine.
- A GenServer owning a socket, an ETS table or a rate-limit window is the
  intended use.
- `Repo.insert!` in seeds and tests is normal.

## Escalate to general domain when…

- Raw SQL fragments (`fragment/1`) take user input or `Code.eval_string` is
  used: `security-review-edho-ferdian`.
- Throughput claims need load measurement (`:observer`, Benchee):
  `performance-audit-edho-ferdian`.
- Schema design beyond Ecto idiom: `data-layer-patterns-edho-ferdian`.

---

## Usage

**When it loads.** `mix.exs` present or `.ex`/`.exs` files in scope.

**Example invocations.**

- ID: "review modul Elixir ini, GenServer-nya sudah benar?"
- ID: "cek query Ecto ini, ada N+1?"
- EN: "review this Phoenix context for Ecto and changeset issues"
- EN: "audit the supervision tree"

**Parameters.**

| Name | Required | Values | Default |
|---|---|---|---|
| `layer` | optional | `otp`, `phoenix`, `ecto`, `all` | `all` |
| `scope` | optional | `diff`, path, `repo` | `diff` |

**Worked example.**

```elixir
def handle_call({:report, user_id}, _from, state) do
  user = Repo.get!(User, user_id)
  rows = Enum.map(user.orders, fn o -> Repo.preload(o, :items) end)
  {:reply, build_pdf(rows), state}
end
```

- **[HIGH, CQ-25]** PDF generation runs inside `handle_call`; every other
  caller waits. Do the work in a `Task` and reply from the caller side.
- **[HIGH, CQ-25]** `user.orders` is not preloaded (this raises
  `Ecto.Association.NotLoaded`) and `Repo.preload` per order is an N+1; use
  one `preload: [orders: :items]` query.
- **[MEDIUM, CQ-25]** `Repo.get!` raises for an expected miss; return
  `{:error, :not_found}`. Confirm with `mix test` and the Ecto query log.
