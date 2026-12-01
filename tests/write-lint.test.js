// Decision table for skills/safe-execution-edho-ferdian/hooks/write-lint.js.
// Each case pipes a PreToolUse payload through the real hook file.
// Run: node --test tests/
const { test } = require("node:test");
const assert = require("node:assert");
const { spawnSync } = require("node:child_process");
const path = require("node:path");

const HOOK = path.join(__dirname, "..", "skills", "safe-execution-edho-ferdian", "hooks", "write-lint.js");

function run(payload, env = {}) {
  const input = typeof payload === "string" ? payload : JSON.stringify(payload);
  const r = spawnSync("node", [HOOK], { input, env: { ...process.env, CLAUDE_PLUGIN_ROOT: "", ...env }, encoding: "utf8" });
  return { status: r.status, stdout: r.stdout, stderr: r.stderr };
}
const write = (file_path, content, env) => run({ tool_name: "Write", tool_input: { file_path, content } }, env);
const rules = (r) => [...r.stderr.matchAll(/\[([a-z-]+)\]/g)].map((m) => m[1]);

// [file, content, rule that must appear]
const HITS = [
  ["db/migrations/001.sql", "ALTER TABLE users ADD COLUMN age int NOT NULL;", "migration-not-null-no-default"],
  ["db/migrations/002.sql", "ALTER TABLE users DROP COLUMN age;", "migration-drop-column"],
  ["db/migrate/003.rb", "execute 'DROP TABLE legacy'", "migration-drop-table"],
  ["migrations/004.sql", "CREATE INDEX idx_a ON t (a);", "migration-index-not-concurrent"],
  ["migrations/005.sql", "ALTER TABLE t ADD CONSTRAINT c CHECK (a > 0);", "migration-check-not-valid"],
  ["alembic/versions/006.py", "op.execute(\"UPDATE users SET a = 1\")\n", "migration-dml"],
  ["V7__add_thing.sql", "ALTER TABLE t ADD COLUMN c text NOT NULL;", "migration-not-null-no-default"],
  ["src/pay.py", 'KEY = "sk_live_' + "a".repeat(24) + '"', "live-key"],
  ["src/db.py", 'cur.execute(f"SELECT * FROM t WHERE id = {uid}")', "sql-concat"],
  ["src/db.js", "db.query(`SELECT * FROM t WHERE id = ${id}`)", "sql-concat"],
  ["src/db.js", "db.query('SELECT * FROM t WHERE id = ' + id)", "sql-concat"],
  ["src/auth.py", 'logger.info("login", password)', "secret-in-log"],
  ["src/auth.js", "console.log('hdr', req.headers)", "secret-in-log"],
  ["src/http.py", "requests.get(url, verify=False, timeout=3)", "tls-off"],
  ["src/http.js", "new https.Agent({ rejectUnauthorized: false })", "tls-off"],
  ["src/run.py", "subprocess.run(cmd, shell=True)", "shell-eval"],
  ["src/run.js", "const v = eval(input)", "shell-eval"],
  ["src/pw.py", "h = hashlib.md5(password.encode())", "weak-hash"],
  ["src/tok.js", "const token = Math.random().toString(36)", "weak-random"],
  ["src/url.js", 'fetch("https://x.test/a?api_key=abcdef123456")', "token-in-url"],
  ["src/cors.js", "app.use(cors({ origin: '*' }))", "cors-wildcard"],
  ["src/x.py", "try:\n    f()\nexcept Exception:\n    pass\n", "swallowed-exception"],
  ["src/x.js", "try { f() } catch (e) {}", "swallowed-exception"],
  ["src/net.py", "r = requests.get(url)", "missing-timeout"],
  ["src/net.go", "resp, err := http.Get(u)", "missing-timeout"],
];
for (const [file, content, rule] of HITS) {
  test(`warns ${rule}: ${file}`, () => {
    const r = write(file, content);
    assert.strictEqual(r.status, 0);
    assert.ok(rules(r).includes(rule), `${rule} not in: ${r.stderr}`);
  });
}

const CLEAN = [
  ["db/migrations/010.sql", "ALTER TABLE t ADD COLUMN c int NOT NULL DEFAULT 0;"],
  ["db/migrations/011.sql", "CREATE INDEX CONCURRENTLY idx ON t (a);"],
  ["db/migrations/012.sql", "ALTER TABLE t ADD CONSTRAINT c CHECK (a > 0) NOT VALID;"],
  ["src/ok.py", "requests.get(url, timeout=5)"],
  ["src/ok.py", "requests.get(\n    url,\n    headers=h,\n    timeout=5,\n)"],
  ["src/ok.py", 'cur.execute("SELECT * FROM t WHERE id = %s", (uid,))'],
  ["src/ok.js", "const t = crypto.randomBytes(32).toString('hex')"],
  ["src/ok.js", "const jitter = Math.random() * 100"],
  ["src/ok.py", "x = eval_score(a)"],
  ["src/ok.py", "try:\n    f()\nexcept ValueError:\n    log.warning('bad')\n"],
  ["src/ok.js", "eval(x) // eef-lint-ok"],
  ["README.md", "sk_live_" + "a".repeat(24)],
  ["src/data.csv", "AKIAABCDEFGHIJKLMNOP"],
  // skipped locations
  ["tests/test_pay.py", 'KEY = "sk_live_' + "a".repeat(24) + '"'],
  ["src/pay.test.js", "eval(x)"],
  ["src/fixtures/a.py", "requests.get(url)"],
  ["node_modules/x/index.js", "eval(x)"],
  ["C:\\proj\\tests\\a.py", "requests.get(url)"],
];
for (const [file, content] of CLEAN) {
  test(`silent: ${file} ${JSON.stringify(content.slice(0, 30))}`, () => {
    const r = write(file, content);
    assert.strictEqual(r.status, 0);
    assert.strictEqual(r.stderr, "");
  });
}

test("Windows-style migration path is recognized", () => {
  const r = write("C:\\proj\\db\\migrations\\001.sql", "DROP TABLE a;");
  assert.ok(rules(r).includes("migration-drop-table"), r.stderr);
});

test("Edit lints new_string", () => {
  const r = run({ tool_name: "Edit", tool_input: { file_path: "src/a.py", old_string: "x", new_string: "os.system(c)" } });
  assert.ok(rules(r).includes("shell-eval"), r.stderr);
});

test("other tools are ignored", () => {
  const r = run({ tool_name: "Bash", tool_input: { command: "eval x" } });
  assert.deepStrictEqual([r.status, r.stderr], [0, ""]);
});

test("EEF_WRITE_LINT=off silences, warn and unknown values warn", () => {
  assert.strictEqual(write("src/a.py", "os.system(c)", { EEF_WRITE_LINT: "off" }).stderr, "");
  assert.ok(write("src/a.py", "os.system(c)", { EEF_WRITE_LINT: "warn" }).stderr.length > 0);
  assert.ok(write("src/a.py", "os.system(c)", { EEF_WRITE_LINT: "bogus" }).stderr.length > 0);
});

test("never blocks: bad JSON and empty input exit 0 silently", () => {
  for (const bad of ["{ not json", "", "null", "[]"]) {
    const r = run(bad);
    assert.deepStrictEqual([r.status, r.stdout, r.stderr], [0, "", ""], bad);
  }
});

test("a finding never produces a permission decision on stdout", () => {
  const r = write("src/a.py", "os.system(c)");
  assert.strictEqual(r.stdout, "");
  assert.strictEqual(r.status, 0);
});
