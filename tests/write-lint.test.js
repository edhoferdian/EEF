// Decision table for skills/safe-execution-edho-ferdian/hooks/write-lint.js.
// Each case pipes a PreToolUse payload through the real hook file. Findings
// arrive as stdout JSON (hookSpecificOutput.additionalContext); the hook never
// decides permission and always exits 0.
// Run: node --test tests/
const { test } = require("node:test");
const assert = require("node:assert");
const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const HOOK = path.join(__dirname, "..", "skills", "safe-execution-edho-ferdian", "hooks", "write-lint.js");
const lintLib = require(HOOK);

function run(payload, env = {}) {
  const input = typeof payload === "string" ? payload : JSON.stringify(payload);
  const r = spawnSync("node", [HOOK], { input, env: { ...process.env, CLAUDE_PLUGIN_ROOT: "", ...env }, encoding: "utf8" });
  let context = "";
  let parsed = null;
  if (r.stdout) {
    parsed = JSON.parse(r.stdout);
    context = parsed.hookSpecificOutput.additionalContext;
  }
  return { status: r.status, stdout: r.stdout, stderr: r.stderr, parsed, context };
}
const write = (file_path, content, env) => run({ tool_name: "Write", tool_input: { file_path, content } }, env);
const rules = (r) => [...r.context.matchAll(/\[([a-z-]+)\]/g)].map((m) => m[1]);

// [file, content, rule that must appear]
const HITS = [
  ["db/migrations/001.sql", "ALTER TABLE users ADD COLUMN age int NOT NULL;", "migration-not-null-no-default"],
  ["db/migrations/002.sql", "ALTER TABLE users DROP COLUMN age;", "migration-drop-column"],
  ["db/migrate/003.rb", "execute 'DROP TABLE legacy'", "migration-drop-table"],
  ["migrations/004.sql", "CREATE INDEX idx_a ON t (a);", "migration-index-not-concurrent"],
  ["migrations/005.sql", "ALTER TABLE t ADD CONSTRAINT c CHECK (a > 0);", "migration-check-not-valid"],
  ["alembic/versions/006.py", "op.execute(\"UPDATE users SET a = 1\")\n", "migration-dml"],
  ["V7__add_thing.sql", "ALTER TABLE t ADD COLUMN c text NOT NULL;", "migration-not-null-no-default"],
  ["src/versions/abc.py", "from alembic import op\nop.execute('ALTER TABLE t DROP COLUMN c')\n", "migration-drop-column"],
  ["src/pay.py", 'KEY = "sk_live_' + "a".repeat(24) + '"', "live-key"],
  ["src/cfg.py", 'URL = "postgres://app:S3cretValue99@db.prod.example.net/app"', "live-key"],
  ["src/cfg.py", 'api_key = "' + "Ab1".repeat(8) + '"', "live-key"],
  ["src/db.py", 'cur.execute(f"SELECT * FROM t WHERE id = {uid}")', "sql-concat"],
  ["src/db.js", "db.query(`SELECT * FROM t WHERE id = ${id}`)", "sql-concat"],
  ["src/db.js", "db.query('SELECT * FROM t WHERE id = ' + id)", "sql-concat"],
  ["src/db.py", 'cur.execute("SELECT * FROM t WHERE id = %s" % uid)', "sql-concat"],
  ["src/auth.py", 'logger.info("login", password)', "secret-in-log"],
  ["src/auth.py", 'logger.debug(f"got {token}")', "secret-in-log"],
  ["src/auth.js", "console.log('hdr', req.headers)", "secret-in-log"],
  ["src/auth.js", "log.error(err, authorization)", "secret-in-log"],
  ["src/http.py", "requests.get(url, verify=False, timeout=3)", "tls-off"],
  ["src/http.js", "new https.Agent({ rejectUnauthorized: false })", "tls-off"],
  ["src/run.py", "subprocess.run(cmd, shell=True)", "shell-eval"],
  ["src/run.js", "const v = eval(input)", "shell-eval"],
  ["src/pw.py", "h = hashlib.md5(password.encode())", "weak-hash"],
  ["src/tok.js", "const token = Math.random().toString(36)", "weak-random"],
  ["src/tok.py", "token = random.choice(chars)", "weak-random"],
  ["src/url.js", 'fetch("https://x.test/a?api_key=abcdef123456")', "token-in-url"],
  ["src/url.js", 'const u = "https://x.test/a?token=" + token', "token-in-url"],
  ["src/cors.js", "app.use(cors({ origin: '*' }))", "cors-wildcard"],
  ["src/x.py", "try:\n    f()\nexcept Exception:\n    pass\n", "swallowed-exception"],
  ["src/x.py", "try:\n    f()\nexcept Exception: pass\n", "swallowed-exception"],
  ["src/x.js", "try { f() } catch (e) {}", "swallowed-exception"],
  ["src/x.js", "try { f() } catch (e) {\n}\n", "swallowed-exception"],
  ["src/x.rb", "begin\n  f\nrescue\nend\n", "swallowed-exception"],
  ["src/net.py", "r = requests.get(url)", "missing-timeout"],
  ["src/net.go", "resp, err := http.Get(u)", "missing-timeout"],
  ["src/net.ts", "const r = await axios.get(url)", "missing-timeout"],
];
for (const [file, content, rule] of HITS) {
  test(`warns ${rule}: ${file} ${JSON.stringify(content.slice(0, 28))}`, () => {
    const r = write(file, content);
    assert.strictEqual(r.status, 0);
    assert.strictEqual(r.stderr, "");
    assert.ok(rules(r).includes(rule), `${rule} not in: ${r.context}`);
  });
}

// Ordinary code must stay quiet.
const CLEAN = [
  ["db/migrations/010.sql", "ALTER TABLE t ADD COLUMN c int NOT NULL DEFAULT 0;"],
  ["db/migrations/011.sql", "CREATE INDEX CONCURRENTLY idx ON t (a);"],
  ["db/migrations/012.sql", "ALTER TABLE t ADD CONSTRAINT c CHECK (a > 0) NOT VALID;"],
  ["db/migrations/013.sql", "ALTER TABLE t ADD CONSTRAINT c CHECK (a IS NOT NULL) NOT VALID;"],
  ["db/migrations/014.sql", "CREATE TABLE t (id int);\nCREATE INDEX idx_t_id ON t (id);"],
  ["alembic/versions/015.py", "def upgrade():\n    pass\n\ndef downgrade():\n    op.execute('DROP TABLE IF EXISTS t')\n"],
  ["src/notes/2024-notes.ts", "ALTER TABLE t DROP COLUMN c"],
  ["cmd/migrate/main.go", "resp := 1\n// DROP TABLE x\n"],
  ["src/auth.py", "def login(email, password):\n    return check(email, password)\n"],
  ["src/auth.py", 'logger.info("password reset email sent")'],
  ["src/auth.py", 'print("Enter your password:")'],
  ["src/auth.py", "catalog(token, items)"],
  ["src/auth.py", 'log.info("user %s signed in", user_id)'],
  ["src/http.py", "def fetch(url, verify=False, timeout=5):\n    return 1\n"],
  ["src/http.py", "def fetch(\n    url,\n    verify=False,\n):\n    return 1\n"],
  ["src/imp.py", "try:\n    import ujson\nexcept ImportError:\n    pass\n"],
  ["src/imp.py", "try:\n    import ujson\nexcept ImportError: pass\n"],
  ["src/rnd.py", "x = np.random.choice(items)"],
  ["src/rnd.py", "token = secrets.token_hex(16)"],
  ["src/cfg.py", 'URL = "postgres://postgres:postgres@localhost:5432/app"'],
  ["src/cfg.py", 'URL = "postgres://app:${DB_PASSWORD}@db.prod.example.net/app"'],
  ["src/cfg.py", 'password = "your-password-goes-here-xxxxxxxx"'],
  ["src/url.js", "const u = `https://x.test/a?token=${token}`"],
  ["src/url.py", 'u = f"https://x.test/a?token={tok}"'],
  ["src/ok.py", "requests.get(url, timeout=5)"],
  ["src/ok.py", "requests.get(\n    url,\n    headers=h,\n    timeout=5,\n)"],
  ["src/ok.py", "requests.get(url, **kw)"],
  ["src/ok.py", 'cur.execute("SELECT * FROM t WHERE id = %s", (uid,))'],
  ["src/ok.js", "db.query('SELECT * FROM t WHERE id = $1', [id])"],
  ["src/ok.js", "const t = crypto.randomBytes(32).toString('hex')"],
  ["src/ok.js", "const jitter = Math.random() * 100"],
  ["src/ok.js", "const m = /a/.exec(s); regex.exec(s)"],
  ["src/ok.py", "x = eval_score(a)"],
  ["src/ok.py", "try:\n    f()\nexcept ValueError:\n    log.warning('bad')\n"],
  ["src/ok.js", "try { f() } catch (e) { log.warn(e) }"],
  ["src/ok.js", "eval(x) // eef-lint-ok"],
  ["src/ok.py", "# verify=False is dangerous; do not use it"],
  ["src/ok.go", "client := &http.Client{Timeout: 5 * time.Second}"],
  ["README.md", "sk_live_" + "a".repeat(24)],
  ["src/data.csv", "AKIAABCDEFGHIJKLMNOP"],
];
for (const [file, content] of CLEAN) {
  test(`silent: ${file} ${JSON.stringify(content.slice(0, 34))}`, () => {
    const r = write(file, content);
    assert.strictEqual(r.status, 0);
    assert.strictEqual(r.stdout, "", `unexpected warning: ${r.context}`);
    assert.strictEqual(r.stderr, "");
  });
}

// Skipped locations: tests, fixtures, vendored and build output.
const SKIPPED = [
  "tests/test_pay.py", "src/pay.test.js", "src/pay.spec.ts", "src/fixtures/a.py", "src/__fixtures__/a.js",
  "e2e/login.js", "testdata/a.go", "node_modules/x/index.js", "C:\\proj\\tests\\a.py",
  "src/FooTest.java", "src/FooTests.cs", "Foo.Tests/Bar.cs", "app/foo_test.go", "spec/models/a_spec.rb", "src/__mocks__/a.js",
];
for (const file of SKIPPED) {
  test(`skipped: ${file}`, () => {
    const r = write(file, 'sk_live_' + "a".repeat(24) + "\neval(x)\nrequests.get(u)");
    assert.strictEqual(r.stdout, "");
  });
}

test("Windows-style migration path is recognized", () => {
  const r = write("C:\\proj\\db\\migrations\\001.sql", "ALTER TABLE a DROP COLUMN b;");
  assert.ok(rules(r).includes("migration-drop-column"), r.context);
});

test("output goes to stdout as additionalContext, with no permission decision", () => {
  const r = write("src/a.py", "os.system(c)");
  assert.strictEqual(r.status, 0);
  assert.strictEqual(r.stderr, "");
  assert.strictEqual(r.parsed.hookSpecificOutput.hookEventName, "PreToolUse");
  assert.strictEqual(r.parsed.hookSpecificOutput.permissionDecision, undefined);
  assert.match(r.context, /line 1 \[shell-eval\]/);
});

test("a detected secret is never echoed; only rule and line are reported", () => {
  const secret = "sk_live_" + "Zq9".repeat(8);
  const r = write("src/pay.py", `x = 1\nKEY = "${secret}"\n`);
  assert.ok(rules(r).includes("live-key"));
  assert.match(r.context, /line 2 \[live-key\]/);
  assert.ok(!r.stdout.includes("sk_live_"), r.stdout);
  assert.ok(!r.stdout.includes("Zq9"), r.stdout);
});

test("Edit lints new_string; MultiEdit lints every edit", () => {
  const e = run({ tool_name: "Edit", tool_input: { file_path: "src/a.py", old_string: "x", new_string: "os.system(c)" } });
  assert.ok(rules(e).includes("shell-eval"), e.context);
  const m = run({ tool_name: "MultiEdit", tool_input: { file_path: "src/a.py", edits: [{ old_string: "a", new_string: "ok = 1" }, { old_string: "b", new_string: "os.system(c)" }] } });
  assert.ok(rules(m).includes("shell-eval"), m.context);
});

test("NotebookEdit and other tools are ignored", () => {
  for (const tool_name of ["Bash", "NotebookEdit"]) {
    const r = run({ tool_name, tool_input: { command: "eval x", new_source: "eval(x)", file_path: "a.py" } });
    assert.deepStrictEqual([r.status, r.stdout, r.stderr], [0, "", ""]);
  }
});

test("EEF_WRITE_LINT=off silences, warn and unknown values warn", () => {
  assert.strictEqual(write("src/a.py", "os.system(c)", { EEF_WRITE_LINT: "off" }).stdout, "");
  assert.ok(write("src/a.py", "os.system(c)", { EEF_WRITE_LINT: "warn" }).stdout.length > 0);
  assert.ok(write("src/a.py", "os.system(c)", { EEF_WRITE_LINT: "bogus" }).stdout.length > 0);
});

test("never blocks: bad JSON and empty input exit 0 silently", () => {
  for (const bad of ["{ not json", "", "null", "[]"]) {
    const r = run(bad);
    assert.deepStrictEqual([r.status, r.stdout, r.stderr], [0, "", ""], bad);
  }
});

test("plugin copy stays silent when an eef-install copy is registered; speaks otherwise", () => {
  const root = path.join(__dirname, "..");
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "eef-wl-"));
  fs.mkdirSync(path.join(home, ".claude"));
  const env = { CLAUDE_PLUGIN_ROOT: root, HOME: home, USERPROFILE: home };
  const payload = { tool_name: "Write", tool_input: { file_path: "src/a.py", content: "os.system(c)" } };
  assert.ok(run(payload, env).stdout.length > 0, "no global copy: the plugin copy speaks");
  fs.writeFileSync(path.join(home, ".claude", "settings.json"), JSON.stringify({ hooks: { PreToolUse: [{ matcher: "Write|Edit|MultiEdit", hooks: [{ type: "command", command: "node ~/.claude/hooks/write-lint.js" }] }] } }));
  assert.strictEqual(run(payload, env).stdout, "", "eef-install copy registered: the plugin copy is silent");
});

// ReDoS and size guards: pathological input must finish quickly.
const timed = (fn) => {
  const t = Date.now();
  const out = fn();
  return { ms: Date.now() - t, out };
};
const PATHOLOGICAL = [
  ["python except + spaces", "src/a.py", "except" + " ".repeat(20000)],
  ["python except pass spaces", "src/a.py", "except " + " ".repeat(20000) + "pass"],
  ["js catch + spaces", "src/a.js", "catch" + " ".repeat(20000) + "{"],
  ["ruby rescue repeats", "src/a.rb", "rescue\n".repeat(5000)],
  ["blank lines in a migration", "db/migrations/1.sql", "\n".repeat(100000) + "UPDATE"],
  ["unterminated strings", "src/a.py", 'cur.execute(f"' + "SELECT ".repeat(20000)],
  ["many parens", "src/a.py", "requests.get(" + "(".repeat(50000)],
  ["long minified line", "src/a.js", "a=" + "x+".repeat(200000)],
  ["many statements", "db/migrations/2.sql", "ALTER TABLE t ADD c int;".repeat(20000)],
  ["many log calls", "src/a.py", 'logger.info("a" ' .repeat(20000)],
  ["huge file", "src/a.py", "x = 1\n".repeat(400000)],
];
for (const [name, file, content] of PATHOLOGICAL) {
  test(`ReDoS guard: ${name}`, () => {
    const { ms } = timed(() => lintLib.lint(file, content));
    assert.ok(ms < 2500, `${name} took ${ms} ms`);
  });
}

test("a stopped scan says so", () => {
  const r = lintLib.lint("src/a.py", "x = 1\n".repeat(400000));
  assert.strictEqual(r.truncated, true);
  const text = lintLib.report("src/a.py", { findings: [{ rule: "r", why: "w", line: 1 }], truncated: true });
  assert.match(text, /scan stopped early/);
});

test("whole hook finishes quickly on a pathological stdin payload", () => {
  const t = Date.now();
  const r = write("src/a.py", "except" + " ".repeat(200000));
  assert.strictEqual(r.status, 0);
  assert.ok(Date.now() - t < 5000);
});
