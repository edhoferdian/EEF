#!/usr/bin/env node
// Claude Code PreToolUse hook (Write + Edit) — a warn-only lint for content
// about to be written. It never blocks: every path exits 0 and findings go
// to stderr, so the model or the user sees them but the write proceeds.
//
// Two rule families:
//   - migration files (path under migrations/, alembic/, db/migrate/, or a
//     V12__ / 0001_ / 20260101_ file name): risky statements for live tables.
//   - source files (.py .js .ts .go .rb .java .php .cs .sql ...): everyday
//     security slips (live keys, SQL by concatenation, secrets in logs, TLS
//     verification off, shell/eval, weak hashing, Math.random tokens, tokens
//     in URLs, CORS *, swallowed exceptions, network calls with no timeout).
//
// Tests, fixtures, mocks, vendored and build output are skipped. A line that
// carries `eef-lint-ok` is never reported.
//
//
// Usage
//   Loads: on every Write or Edit when registered (see Install).
//   Examples: "tulis migration tambah kolom NOT NULL" -> warns about the
//     missing DEFAULT; "write a requests.get() helper" -> warns about the
//     missing timeout. EEF_WRITE_LINT=off node ... silences it for a session.
//   Switches (environment):
//     name            required  values        default
//     EEF_WRITE_LINT  optional  off | warn    warn
//   Input (stdin, Claude Code PreToolUse JSON):
//     {"tool_name":"Write","tool_input":{"file_path":"db/migrations/001.sql",
//      "content":"ALTER TABLE t ADD COLUMN c int NOT NULL;"}}
//     Edit reads tool_input.new_string. Other tools are ignored.
//   Worked example (stderr, exit code 0):
//     [eef write-lint] 1 warning(s) for db/migrations/001.sql
//       - [migration-not-null-no-default] ADD COLUMN ... NOT NULL without a
//         DEFAULT fails on a non-empty table ...
//         match: ALTER TABLE t ADD COLUMN c int NOT NULL
//   Rule ids: migration-not-null-no-default, migration-drop-column,
//     migration-drop-table, migration-index-not-concurrent,
//     migration-check-not-valid, migration-dml, live-key, sql-concat,
//     secret-in-log, tls-off, shell-eval, weak-hash, weak-random,
//     token-in-url, cors-wildcard, swallowed-exception, missing-timeout.
//
// Switch: EEF_WRITE_LINT=off|warn (default warn; any other value = warn).
// Fails open: unparsable input or any internal error exits 0 silently.
//
// Install: `npx eef-install --target claude-hooks --only write-lint`, or copy
// to ~/.claude/hooks/ and register under hooks.PreToolUse with matcher
// "Write|Edit" and command `node <path-to-this-file>`.

const fs = require("fs");
const os = require("os");
const path = require("path");

const SOURCE_EXT = new Set([
  ".py", ".js", ".jsx", ".mjs", ".cjs", ".ts", ".tsx", ".go", ".rb", ".rs",
  ".java", ".kt", ".cs", ".php", ".sql",
]);
const SKIP_PARTS = [
  "/test/", "/tests/", "/__tests__/", "/spec/", "/fixtures/", "/fixture/",
  "/mocks/", "/__mocks__/", "/node_modules/", "/.git/", "/dist/", "/build/",
  "/vendor/", "/__pycache__/", "/coverage/",
];
const SKIP_NAME = /(^test_|_test\.|\.test\.|\.spec\.|_spec\.|^conftest\.)/i;
const MAX_SCAN = 500000;

const norm = (p) => String(p || "").replace(/\\/g, "/");

function isSkippable(filePath) {
  const p = "/" + norm(filePath).toLowerCase().replace(/^\/+/, "");
  if (SKIP_PARTS.some((s) => p.includes(s))) return true;
  return SKIP_NAME.test(path.posix.basename(p));
}

function isMigration(filePath) {
  const p = norm(filePath);
  if (/\/(migrations?|migrate|alembic|knex\/migrations)\//i.test("/" + p)) return true;
  return /^(V\d+__|\d{4,14}[_-])/.test(path.posix.basename(p));
}

// ---------------------------------------------------------------- migrations

// Each statement (split on ;) is tested on its own so NOT NULL ... DEFAULT in
// the same statement is understood.
const MIGRATION_STATEMENT_RULES = [
  {
    id: "migration-not-null-no-default",
    test: (s) => /\bALTER\s+TABLE\b/i.test(s) && /\bADD\s+(?:COLUMN\s+)?[^;]*\bNOT\s+NULL\b/i.test(s) && !/\bDEFAULT\b/i.test(s),
    why: "ADD COLUMN ... NOT NULL without a DEFAULT fails on a non-empty table or rewrites it under lock. Add nullable, backfill in batches, then SET NOT NULL.",
  },
  {
    id: "migration-drop-column",
    test: (s) => /\bALTER\s+TABLE\b[^;]*\bDROP\s+COLUMN\b/i.test(s),
    why: "DROP COLUMN breaks any running version still reading it. Stop reads, stop writes, then drop in a later deploy.",
  },
  {
    id: "migration-drop-table",
    test: (s) => /\bDROP\s+TABLE\b/i.test(s),
    why: "DROP TABLE is irreversible without a backup. Confirm nothing references it and write the rollback in the PR.",
  },
  {
    id: "migration-index-not-concurrent",
    test: (s) => /\bCREATE\s+(UNIQUE\s+)?INDEX\b/i.test(s) && !/\bCREATE\s+(UNIQUE\s+)?INDEX\s+CONCURRENTLY\b/i.test(s),
    why: "CREATE INDEX blocks writes while it builds. Use CREATE INDEX CONCURRENTLY on any table that already has rows (outside a transaction).",
  },
  {
    id: "migration-check-not-valid",
    test: (s) => /\bADD\s+(CONSTRAINT\s+\S+\s+)?CHECK\s*\(/i.test(s) && !/\bNOT\s+VALID\b/i.test(s),
    why: "Adding a CHECK scans every row under lock. Add it NOT VALID, then VALIDATE CONSTRAINT in a later step.",
  },
];
const MIGRATION_DML = /(?:^|["\x27`(])\s*(?:UPDATE\s+\S+\s+SET\b|INSERT\s+INTO\b|DELETE\s+FROM\b)/im;

function lintMigration(content) {
  const out = [];
  for (const stmt of content.split(";")) {
    for (const r of MIGRATION_STATEMENT_RULES) {
      if (r.test(stmt)) out.push({ rule: r.id, why: r.why, match: firstLine(stmt) });
    }
  }
  const dml = content.match(MIGRATION_DML);
  if (dml) {
    out.push({
      rule: "migration-dml",
      why: "Data changes inside a schema migration hold locks for as long as they run. Move them to a separate, batched, restartable script.",
      match: firstLine(dml[0]),
    });
  }
  return out;
}

// -------------------------------------------------------------------- source

const LOGGER = String.raw`(?:\w*log\w*|console|pino|winston|structlog|slog|zap|zerolog|print|puts|println)`;
const LOG_CALL = String.raw`\b${LOGGER}\s*(?:\.\s*(?:log|debug|info|warn|warning|error|critical|fatal|trace)\s*)?\(`;

const SOURCE_RULES = [
  // live keys and credentials
  ["live-key", /sk_live_[0-9a-zA-Z]{16,}|rk_live_[0-9a-zA-Z]{16,}/, "Stripe live key in source. Read it from the environment and rotate this one."],
  ["live-key", /\bAKIA[0-9A-Z]{16}\b/, "AWS access key id in source. Use a role or secret store and rotate it."],
  ["live-key", /\bxox[baprs]-[0-9a-zA-Z-]{10,}/, "Slack token in source. Move it to a secret store and rotate it."],
  ["live-key", /\bghp_[0-9a-zA-Z]{30,}|\bgithub_pat_[0-9a-zA-Z_]{30,}/, "GitHub token in source. Revoke it and read the new one from the environment."],
  ["live-key", /-----BEGIN [A-Z ]*PRIVATE KEY-----/, "Private key block in source. Keep keys out of the repository."],
  ["live-key", /\b(?:postgres|postgresql|mysql|mongodb|redis):\/\/[^/\s'"@:]+:[^@\s'"]+@/i, "Connection string with embedded credentials. Build it from environment values."],
  ["live-key", /\b(?:api[_-]?key|secret[_-]?key|access[_-]?token|auth[_-]?token|password)\s*[:=]\s*["'][A-Za-z0-9_\-/+=]{20,}["']/i, "Hard-coded secret literal. Read it from the environment or a secret store."],

  // SQL assembled from strings
  ["sql-concat", /(?:\.execute|\.query|\.exec|\.raw|executeQuery|executeUpdate)\s*\(\s*f["']\s*(?:SELECT|INSERT|UPDATE|DELETE|MERGE)\b/i, "SQL built with an f-string. Use bound parameters."],
  ["sql-concat", /(?:\.execute|\.query|\.exec|\.raw|executeQuery|executeUpdate)\s*\(\s*`[^`]*\b(?:SELECT|INSERT|UPDATE|DELETE)\b[^`]*\$\{/i, "SQL built from a template literal with interpolation. Use bound parameters."],
  ["sql-concat", /(?:\.execute|\.query|\.exec|\.raw|executeQuery|executeUpdate)\s*\(\s*["'](?:SELECT|INSERT|UPDATE|DELETE|MERGE)\b[^"'\n]*["']\s*(?:\+|%|\.format\()/i, "SQL built by concatenation or formatting. Use bound parameters."],

  // secrets in logs
  ["secret-in-log", new RegExp(`${LOG_CALL}[^)\\n]*\\b(?:password|passwd|token|secret|api[_-]?key|authorization|cookie|credit[_-]?card|cvv|bearer)\\b`, "i"), "Sensitive field in a log call. Redact it or log an identifier instead."],
  ["secret-in-log", new RegExp(`${LOG_CALL}[^)\\n]*\\b(?:req(?:uest)?\\.(?:body|headers)|request\\.json|request\\.data)\\b`, "i"), "Whole request body or headers in a log call; they often carry credentials. Log named fields."],

  // TLS verification off
  ["tls-off", /\bverify\s*=\s*False\b/, "TLS verification disabled (verify=False)."],
  ["tls-off", /\brejectUnauthorized\s*:\s*false\b/i, "TLS verification disabled (rejectUnauthorized: false)."],
  ["tls-off", /\bInsecureSkipVerify\s*:\s*true\b/, "TLS verification disabled (InsecureSkipVerify: true)."],
  ["tls-off", /_create_unverified_context\s*\(|NODE_TLS_REJECT_UNAUTHORIZED\s*=\s*["']?0/, "TLS verification disabled. Fix the certificate chain instead."],

  // shell and eval
  ["shell-eval", /\bsubprocess\.\w+\([^)\n]*shell\s*=\s*True\b/, "subprocess with shell=True. Pass an argument list and drop the shell."],
  ["shell-eval", /\bos\.system\s*\(/, "os.system runs through a shell. Use subprocess with an argument list."],
  ["shell-eval", /(?<![\w.$])eval\s*\(/, "eval on a dynamic string executes arbitrary code. Parse explicitly."],
  ["shell-eval", /(?<![\w.$])exec\s*\(\s*(?:f?["']|\w+\s*\))/, "exec on a dynamic string executes arbitrary code."],
  ["shell-eval", /\bRuntime\.getRuntime\(\)\.exec\s*\(/, "Runtime.exec with built-up input is command injection."],

  // weak hashing and weak randomness
  ["weak-hash", /\bhashlib\.(?:md5|sha1)\s*\([^)\n]*(?:password|passwd|pwd)/i, "MD5/SHA-1 for a password. Use argon2, bcrypt or scrypt."],
  ["weak-hash", /\bcreateHash\s*\(\s*["'](?:md5|sha1)["']\s*\)[^;\n]*(?:password|passwd|pwd)/i, "MD5/SHA-1 for a password. Use argon2, bcrypt or scrypt."],
  ["weak-hash", /\b(?:md5|sha1)\s*\(\s*\$?\w*(?:password|passwd|pwd)/i, "MD5/SHA-1 for a password. Use password_hash, argon2 or bcrypt."],
  ["weak-random", /\bMath\.random\s*\(\)[^\n]*\b(?:token|nonce|secret|session|otp|csrf|password|reset)/i, "Math.random is predictable. Use crypto.randomBytes / crypto.getRandomValues for tokens."],
  ["weak-random", /\b(?:token|nonce|secret|session|otp|csrf|password|reset)\w*\s*[:=][^\n]*\bMath\.random\s*\(\)/i, "Math.random is predictable. Use crypto.randomBytes / crypto.getRandomValues for tokens."],
  ["weak-random", /\b(?:token|nonce|secret|session|otp|csrf|password|reset)\w*\s*=[^\n]*\brandom\.(?:random|choice|randint|choices)\s*\(/i, "random is not cryptographically secure. Use the secrets module."],

  // tokens in URLs
  ["token-in-url", /[?&](?:token|api[_-]?key|access[_-]?token|auth[_-]?token|password|secret)=[^&\s"'<>]{6,}/i, "Credential in a URL leaks to logs, proxies and referrers. Send it in a header."],

  // CORS wildcard
  ["cors-wildcard", /access[_-]?control[_-]?allow[_-]?origin["']?\s*[:,=]\s*["']?\*/i, "CORS origin * . Use an explicit allowlist, never with credentials."],
  ["cors-wildcard", /\bcors\s*\(\s*\{[^}]*origin\s*:\s*["']\*["']/i, "CORS origin * . Use an explicit allowlist."],
  ["cors-wildcard", /\ballow_origins\s*=\s*\[\s*["']\*["']/i, "CORS origin * . Use an explicit allowlist."],

  // swallowed exceptions
  ["swallowed-exception", /\bexcept(?:\s+[\w.,() ]+?)?\s*:\s*(?:pass|\.\.\.)\s*(?:#.*)?$/m, "Exception swallowed with pass. Log it or handle it; silent failure hides attacks and bugs."],
  ["swallowed-exception", /\bcatch\s*(?:\(\s*\w*\s*\))?\s*\{\s*\}/, "Empty catch block swallows the error. Handle or log it."],
  ["swallowed-exception", /\brescue(?:\s+[\w:]+)?\s*(?:=>\s*\w+)?\s*;?\s*\n\s*(?:nil\s*)?\n?\s*end\b/, "Empty rescue swallows the error. Handle or log it."],
];

// Calls that must carry a timeout. Checked on the full call text so a
// timeout on a later line still counts.
const TIMEOUT_CALLS = [
  { re: /\brequests\.(?:get|post|put|patch|delete|head|request)\s*\(/g, ok: /\btimeout\s*=/, why: "requests call without timeout= can hang forever. Always set a timeout." },
  { re: /\burllib\.request\.urlopen\s*\(/g, ok: /\btimeout\s*=/, why: "urlopen without timeout= can hang forever." },
  { re: /\bhttp\.(?:Get|Post|Head)\s*\(/g, ok: /(?!)/, why: "Go http.Get/Post uses the default client with no timeout. Use an http.Client with Timeout." },
  { re: /\baxios(?:\.(?:get|post|put|patch|delete|head|request))?\s*\(/g, ok: /\btimeout\s*:/, why: "axios call without timeout: can hang forever. Set a timeout." },
];

function callText(content, from) {
  // Text from the opening paren to its matching close, capped.
  let depth = 0;
  for (let i = from; i < Math.min(content.length, from + 600); i++) {
    const c = content[i];
    if (c === "(") depth++;
    else if (c === ")" && --depth === 0) return content.slice(from, i + 1);
  }
  return content.slice(from, from + 600);
}

function firstLine(s) {
  const line = String(s).trim().split("\n")[0];
  return line.length > 90 ? line.slice(0, 87) + "..." : line;
}

function lineOf(content, index) {
  const start = content.lastIndexOf("\n", index - 1) + 1;
  let end = content.indexOf("\n", index);
  if (end < 0) end = content.length;
  return content.slice(start, end);
}

function lintSource(content) {
  const out = [];
  const seen = new Set();
  const add = (rule, why, idx, text) => {
    if (/eef-lint-ok/.test(lineOf(content, idx))) return;
    const key = rule + "|" + firstLine(text);
    if (seen.has(key)) return;
    seen.add(key);
    out.push({ rule, why, match: firstLine(text) });
  };
  for (const [rule, re, why] of SOURCE_RULES) {
    const g = new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g");
    let m;
    while ((m = g.exec(content))) {
      add(rule, why, m.index, m[0]);
      if (m[0].length === 0) g.lastIndex++;
    }
  }
  for (const t of TIMEOUT_CALLS) {
    const g = new RegExp(t.re.source, "g");
    let m;
    while ((m = g.exec(content))) {
      const text = callText(content, m.index + m[0].length - 1);
      if (!t.ok.test(text)) add("missing-timeout", t.why, m.index, m[0]);
    }
  }
  return out;
}

// ---------------------------------------------------------------------- main

function lint(filePath, content) {
  if (!filePath || !content || !content.trim() || isSkippable(filePath)) return [];
  const text = content.length > MAX_SCAN ? content.slice(0, MAX_SCAN) : content;
  const ext = path.posix.extname(norm(filePath)).toLowerCase();
  const findings = [];
  if (isMigration(filePath) && (ext === ".sql" || SOURCE_EXT.has(ext))) findings.push(...lintMigration(text));
  if (SOURCE_EXT.has(ext)) findings.push(...lintSource(text));
  return findings;
}

function contentOf(input) {
  const ti = input.tool_input || {};
  if (input.tool_name === "Write") return ti.content || "";
  if (input.tool_name === "Edit") return ti.new_string || "";
  return "";
}

function format(filePath, findings) {
  const lines = ["", `[eef write-lint] ${findings.length} warning(s) for ${filePath}`];
  for (const f of findings) {
    lines.push(`  - [${f.rule}] ${f.why}`, `    match: ${f.match}`);
  }
  lines.push("  Warn-only; the write proceeds. Silence a line with `eef-lint-ok`, or set EEF_WRITE_LINT=off.", "");
  return lines.join("\n");
}

module.exports = { lint, isMigration, isSkippable };

if (require.main === module) {
  let raw = "";
  process.stdin.on("data", (c) => (raw += c));
  process.stdin.on("end", () => {
    try {
      if ((process.env.EEF_WRITE_LINT || "warn").toLowerCase() === "off") return process.exit(0);
      // Plugin copy stays silent when an eef-install copy is registered too.
      if (process.env.CLAUDE_PLUGIN_ROOT && path.resolve(__dirname).startsWith(path.resolve(process.env.CLAUDE_PLUGIN_ROOT))) {
        try {
          const settings = fs.readFileSync(path.join(os.homedir(), ".claude", "settings.json"), "utf8");
          if (settings.includes(path.basename(__filename))) return process.exit(0);
        } catch (_) {
          // no global settings: the plugin copy is the only one
        }
      }
      const input = JSON.parse(raw);
      if (input.tool_name !== "Write" && input.tool_name !== "Edit") return process.exit(0);
      const filePath = (input.tool_input && input.tool_input.file_path) || "";
      const findings = lint(filePath, contentOf(input));
      if (findings.length) process.stderr.write(format(filePath, findings));
    } catch (_) {
      // fail open
    }
    process.exit(0);
  });
}
