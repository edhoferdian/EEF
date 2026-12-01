# Language Lens — PHP (Symfony, WordPress, plain PHP)

**FOLD-M.** Medium-depth and plausible; not yet verified against a project
of Edho's own.

**Detect.** A `composer.json` with no `laravel/framework`, or any `.php` file
in scope with no `artisan` at the repo root. Sub-signals: `symfony/*` packages
or `config/bundles.php` → **Symfony** section; `wp-config.php`, `wp-content/`,
or a plugin header comment (`Plugin Name:`) → **WordPress** section; neither →
**Plain PHP** only. For Laravel use `laravel.md`; its `## Vanilla PHP` section
covers PSR-12/type items and is **not repeated here**; this file adds the
modern-PHP language items and the two non-Laravel frameworks.

**Boundary — read before flagging anything.** Generic injection, secrets,
nesting and magic numbers belong to `references/review-checklist.md`. PHP
security (SQL via concatenation, `unserialize`, file inclusion, XSS escaping,
nonce checks) lives in `security-review-edho-ferdian/references/
language-specific.md` §"PHP / Laravel"; the WordPress and Symfony specifics
there are thin, so name the gap rather than inventing criteria. This lens
covers **language semantics and framework conventions**.

**Code placement.** Findings land as **CQ-19 (PHP / Symfony / WordPress idiom
anti-patterns)** under Domain 1.

---

## Ground-truth commands

```bash
php -l path/to/file.php                         # syntax
composer validate --strict && composer audit
vendor/bin/phpstan analyse --level=max          # or: vendor/bin/psalm
vendor/bin/php-cs-fixer fix --dry-run --diff    # or phpcs --standard=PSR12
vendor/bin/phpunit --testdox                    # or: vendor/bin/pest
bin/console lint:container && bin/console debug:router   # Symfony
wp plugin check my-plugin                       # WordPress Plugin Check, when available
```

---

## Lens criteria — modern PHP (all stacks)

### HIGH

- **Loose comparison**: `==` between strings and numbers, `in_array($x, $list)`
  without the strict flag, `switch` on strings (which compares loosely),
  `strcmp`-style truthiness. Behaviour changed in PHP 8 but remains
  surprising; use `===` and `in_array(..., true)`. **CQ-19.**
- **Silent type coercion at boundaries**: no `declare(strict_types=1)`, or
  request values passed to typed functions without casting/validation.
  **CQ-19.**
- **Error suppression with `@`**, or `catch (\Throwable $e) {}` with no log or
  rethrow. **CQ-19.**
- **`empty()`/`isset()` as validation**: `empty("0")` is true, `empty([])` is
  true; used on an input where `0` or `"0"` is valid. **CQ-19.**
- **Mutable state shared by long-running workers** (Swoole, RoadRunner,
  FrankenPHP worker mode, Messenger consumers): static properties or services
  that keep per-request data. **CQ-19.**
- **Date handling with `date()`/`strtotime()` and the server timezone**; use
  `DateTimeImmutable` with an explicit zone. **CQ-19.**

### MEDIUM

- **Not using PHP 8 features that remove bug classes**: `match` instead of
  `switch` (no fallthrough, strict), enums instead of class constants,
  `readonly` properties, named arguments for boolean-flag calls, `never` and
  union types. Flag only when the project's PHP floor allows it. **CQ-19.**
- **Arrays as ad-hoc structs** passed through five layers; use a DTO/value
  object. **CQ-19.**
- **Static helpers and `new` inside business classes** that block testing;
  inject the dependency. **CQ-19.**
- **Autoload by `require_once` chains** in a Composer project. **CQ-19.**
- **`composer.lock` not committed for an application**, or `dev` stability
  constraints in `require`. **CQ-19.**

---

## Lens criteria — Symfony

### HIGH

- **Autowiring the container**: injecting `ContainerInterface` (service
  locator) instead of the concrete dependency. **CQ-19.**
- **Logic in controllers**: Doctrine queries and business rules inside an
  action; move to a service or repository, keep the controller to HTTP
  translation. **CQ-19.**
- **Doctrine N+1 and hydration cost**: lazy associations iterated in a loop
  without `JOIN FETCH`/`addSelect`, or full-entity hydration for a read-only
  list (use a DTO or `getArrayResult`). Confirm with the profiler or
  `doctrine:query:sql`. **CQ-19.**
- **`flush()` inside a loop**, or entities kept in the manager across a long
  console command without `clear()`. **CQ-19.**
- **Form/validation bypass**: reading `$request->request->all()` directly
  instead of a Form type or `#[MapRequestPayload]` with validator constraints.
  **CQ-19.**
- **Messenger handler not idempotent** while the transport retries. **CQ-19.**

### MEDIUM

- Parameters and env vars read through `$_ENV` instead of `%env()%`/typed
  parameters; services left public without need; missing
  `#[IsGranted]`/voter for an authorization decision that is hand-coded in
  the controller (security read goes to the security lens). **CQ-19.**

---

## Lens criteria — WordPress

### HIGH

- **Unescaped output / unsanitized input / missing nonce or capability check**
  on admin actions and AJAX/REST handlers: report as CQ-19 *and* route the
  security reading to `security-review-edho-ferdian`. Look for `echo $var`
  without `esc_html`/`esc_attr`/`wp_kses`, `$_POST` without `sanitize_*`,
  `wp_ajax_*` without `check_ajax_referer` and `current_user_can`, REST routes
  with `permission_callback => '__return_true'` on a write route. **CQ-19.**
- **Direct SQL without `$wpdb->prepare`**, or `$wpdb->query` with interpolated
  variables. **CQ-19.**
- **Queries in a loop / `posts_per_page => -1`** on a large site; unbounded
  `WP_Query`, `meta_query` on unindexed meta. **CQ-19.**
- **Enqueueing assets on every page** (`wp_enqueue_scripts` without a
  condition), or loading jQuery plugins globally. **CQ-19.**
- **Global namespace pollution**: unprefixed function, class, option or hook
  names in a plugin; no `ABSPATH` guard on direct file access. **CQ-19.**
- **Activation/uninstall hygiene**: schema changes outside
  `register_activation_hook`/`dbDelta`, options not removed on uninstall,
  cron events left scheduled. **CQ-19.**

### MEDIUM

- Hard-coded text domain or untranslatable strings (`__()` missing); direct
  `file_get_contents`/`curl` instead of `wp_remote_get`; transients used where
  an object cache group is appropriate; editing core or a parent theme
  instead of a child theme/hook. **CQ-19.**

---

## Testing lens

- PHPUnit/Pest with the framework's test kernel (`KernelTestCase`,
  `WebTestCase`; `WP_UnitTestCase` through `wp-env` or `wp scaffold
  plugin-tests`).
- Mutation testing (`infection`) on pure domain code, where it is cheap.
- Do not mock Doctrine's `EntityManager` wholesale; use a SQLite/test-database
  integration test for repository logic.

---

## False-positive traps

- `==` against `null` or between two values of the same declared type is
  safe; flag the mixed-type cases.
- `@` before a call whose failure is checked on the next line (`@unlink`
  followed by an existence check) is a documented idiom, though `try` is
  cleaner.
- `isset()` on an array key or property is the correct existence check.
- A Symfony `ContainerInterface` in a compiler pass, a bundle extension or a
  service-subscriber is the framework's own pattern.
- WordPress `permission_callback => '__return_true'` on a genuinely public
  read-only route is intended; verify the route does not write.

## Escalate to general domain when…

- Anything touches user input rendered, queried, unserialized or included:
  `security-review-edho-ferdian`.
- Slow queries or page weight need measurement: `performance-audit-edho-ferdian`.
- The project is Laravel: `laravel.md`.

---

## Usage

**When it loads.** `composer.json` without Laravel, `.php` files in scope,
`config/bundles.php` (Symfony), `wp-config.php` or a plugin header
(WordPress).

**Example invocations.**

- ID: "review plugin WordPress ini sebelum dirilis"
- ID: "cek controller Symfony ini, banyak query ya?"
- EN: "review this plain PHP script for type and coercion bugs"
- EN: "audit this Symfony service layer and Doctrine usage"

**Parameters.**

| Name | Required | Values | Default |
|---|---|---|---|
| `flavor` | optional | `symfony`, `wordpress`, `plain` | auto-detected |
| `php_floor` | optional | e.g. `8.1`, `8.3`; gates the "use newer feature" findings | read from `composer.json` |
| `scope` | optional | `diff`, path, `repo` | `diff` |

**Worked example.**

```php
add_action('wp_ajax_save_note', function () {
    global $wpdb;
    $id = $_POST['id'];
    $wpdb->query("UPDATE {$wpdb->prefix}notes SET body = '{$_POST['body']}' WHERE id = $id");
    echo "saved " . $_POST['body'];
    wp_die();
});
```

- **[HIGH, CQ-19]** Handler has no `check_ajax_referer` and no
  `current_user_can`; any logged-in user can rewrite any note. Security
  detail goes to `security-review-edho-ferdian`.
- **[HIGH, CQ-19]** `$wpdb->query` with interpolated `$_POST` values; use
  `$wpdb->prepare` with `%d`/`%s` placeholders.
- **[HIGH, CQ-19]** `echo` of raw input; `esc_html()` it. Confirm all three
  with a Plugin Check or PHPCS `WordPress-Extra` run.
