# Language Lens — Scala

**FOLD-M.** Medium-depth and plausible; no evidence of a Scala project of
Edho's own yet.

**Detect.** `build.sbt`, `build.sc` (Mill), `project/build.properties`, or any
`.scala`/`.sc` file in scope. Read the Scala version first (`scalaVersion`):
**Scala 2.13** and **Scala 3** differ (`implicit` vs `given`/`using`, braces
vs indentation, `enum`, union types). State which you assume. `akka`/`pekko`,
`cats-effect`/`zio`, `play`, `spark` in dependencies add the matching items.

**Boundary — read before flagging anything.** Generic injection, secrets,
nesting and magic numbers belong to `references/review-checklist.md`. This
lens covers **Scala's type system, effect handling, collections and
concurrency idiom**.

**Code placement.** Findings land as **CQ-26 (Scala idiom anti-patterns)**
under Domain 1.

---

## Ground-truth commands

```bash
sbt -batch compile "Test/compile"          # or: mill __.compile
sbt -batch scalafmtCheckAll scalafixAll --check
sbt -batch "set scalacOptions += \"-Wunused:all\"" compile   # 2.13/3 warnings, adjust per version
sbt -batch test coverage                   # with sbt-scoverage
sbt -batch dependencyUpdates               # with sbt-updates
```

---

## Lens criteria

### HIGH

- **`null`, `.get`, `.head`, `.asInstanceOf`**: `Option.get`, `List.head` on a
  possibly empty list, `Try.get`, `.asInstanceOf` instead of pattern matching
  or `getOrElse`/`headOption`. **CQ-26.**
- **Exceptions for control flow** or `throw` inside code that otherwise returns
  `Either`/`Try`/effects; swallowing `Throwable` (catches `OutOfMemoryError`,
  `InterruptedException`); use `NonFatal`. **CQ-26.**
- **Blocking inside a `Future`/effect pool**: `Await.result` in request code,
  blocking JDBC/file calls on the default `ExecutionContext` (starves it), no
  dedicated blocking pool (`blocking {}` or the effect library's blocker).
  **CQ-26.**
- **Future mistakes**: a `Future` created eagerly where laziness is required
  (a `val f = Future {...}` runs immediately and is memoized), fire-and-forget
  futures whose failure is lost, `for`-comprehension sequencing futures that
  could run in parallel (started before the `for`). **CQ-26.**
- **Mutable state shared across threads**: `var` or mutable collections in a
  class used by several threads/actors, `scala.collection.mutable` in a public
  API. **CQ-26.**
- **Resource leak**: `Source.fromFile`/streams/connections not closed; use
  `Using`, `Resource`, or `bracket`. **CQ-26.**
- **Actor misuse (Akka/Pekko)**: closing over `sender()` in a `Future`
  callback, `ask` without timeout handling, mutable state escaping an actor in
  messages, non-serializable messages in cluster code. **CQ-26.**
- **Spark**: collecting a large dataset to the driver (`collect`, `toPandas`
  equivalents), UDFs where built-in functions exist, shuffles from careless
  `groupByKey`, non-serializable closures. **CQ-26.**

### MEDIUM

- **Implicit/given abuse**: broad implicit conversions, implicit parameters
  of common types (`String`, `Int`), orphan instances, import-order-dependent
  resolution. Prefer explicit type class instances in companion objects.
  **CQ-26.**
- **Pattern-match non-exhaustiveness**: a `match` on a non-sealed hierarchy,
  or a wildcard `case _` that swallows a new case; ADTs should be `sealed`.
  **CQ-26.**
- **Case class hazards**: array or mutable field in a case class (equality is
  reference-based), very large case classes (`copy` ceiling), inheritance from
  a case class. **CQ-26.**
- **Collection performance**: `List` indexed by position, `++` in a loop,
  `Seq` as a public type hiding `List` vs `Vector`, `.toList` repeatedly,
  strict collections where a `view`/`LazyList`/iterator avoids intermediates.
  **CQ-26.**
- **Over-clever code**: deeply nested `flatMap` chains, symbolic operators
  (`|+|`, `<*>`) used without team familiarity, point-free style that hides
  the types. **CQ-26.**
- **String formatting**: `+` concatenation in logs; use string interpolation
  and a logger with lazy arguments. **CQ-26.**
- **Missing `final`/`sealed`/`private[this]`** on classes not designed for
  extension; public `var`. **CQ-26.**

---

## Testing lens

- ScalaTest/MUnit/specs2 with ScalaCheck property tests for pure logic;
  `TestControl`/`TestContext` for time rather than real sleeps.
- For Akka/Pekko use the typed `ActorTestKit`; assert on messages, not on
  internals.
- Run the cross-build matrix when the library publishes for 2.13 and 3.

---

## False-positive traps

- `.get`/`.head` right after an explicit emptiness check on an immutable value
  is safe, if inelegant.
- A `var` confined to one method (a local accumulator) is not shared state.
- `implicit` conversions inside a clearly bounded DSL package are deliberate.
- `Await.result` in `main`, tests or a start-up hook is acceptable.
- `case _` after exhaustively listing a Java enum or an external, open type is
  required.

## Escalate to general domain when…

- Deserialization, `Runtime.exec` or unchecked input reaches the JVM APIs:
  `security-review-edho-ferdian` (see its Java section for JVM overlap).
- Throughput or GC claims: `performance-audit-edho-ferdian`.
- Shared JVM/Spring parts of a mixed project: `java-spring.md`, `kotlin.md`.

---

## Usage

**When it loads.** `build.sbt`/`build.sc` or `.scala` files in scope.

**Example invocations.**

- ID: "review kode Scala ini, banyak `.get` dan Future-nya aneh"
- ID: "cek job Spark ini, kenapa lambat?"
- EN: "review this Scala service for effect and Future handling"
- EN: "audit this Akka actor for mutable state"

**Parameters.**

| Name | Required | Values | Default |
|---|---|---|---|
| `scala_version` | recommended | `2.13`, `3` | read from `build.sbt` |
| `effects` | optional | `future`, `cats-effect`, `zio`, `none` | detected |
| `scope` | optional | `diff`, path, `repo` | `diff` |

**Worked example.**

```scala
def total(userId: Long): Int = {
  val orders = Await.result(repo.orders(userId), 5.seconds)
  orders.head.amount + orders.tail.map(_.amount).sum
}
```

- **[HIGH, CQ-26]** `Await.result` blocks a request thread on the shared
  `ExecutionContext`; return `Future[Int]` and map it.
- **[HIGH, CQ-26]** `orders.head` throws on an empty list; use
  `orders.map(_.amount).sum`, which also removes the `head`/`tail` split.
- **[MEDIUM, CQ-26]** `Int` for money overflows and loses cents; use a
  `BigDecimal` or minor units in `Long`. Confirm with `sbt test` on an empty
  result.
