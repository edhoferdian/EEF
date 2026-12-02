#!/usr/bin/env node
// Claude Code PreToolUse hook (Write, Edit, MultiEdit) — a warn-only lint of
// content about to be written. It never blocks and never decides permission:
// every path exits 0. Findings reach the model as
// hookSpecificOutput.additionalContext on stdout (the same channel as
// config-hygiene's skill-guard); stderr of an exit-0 hook is not delivered to
// the model, so nothing is written there.
//
// Two rule families:
//   - migration files: risky statements for live tables.
//   - source files (.py .js .ts .go .rb .java .php .cs .sql ...): everyday
//     security slips (live keys, SQL by concatenation, secrets in logs, TLS
//     verification off, shell/eval, weak hashing, Math.random tokens, tokens
//     in URLs, CORS *, swallowed exceptions, network calls with no timeout).
//
// The report names the rule and the line number only. It never echoes matched
// text, because the matched text may be the secret.
//
// Safety of the hook itself: input is capped, every line is capped, regexes
// use bounded quantifiers, and a time budget stops the scan early. A scan
// that stops early says so.
//
// Skipped: tests, fixtures, mocks, vendored and build output (directory and
// file-name conventions below). A line carrying `eef-lint-ok` is never
// reported. NotebookEdit is not linted (notebook JSON is not source text);
// MultiEdit is: every edit's new_string is scanned.
//
// Usage
//   Loads: on every Write, Edit or MultiEdit when registered (see Install).
//   Examples: "tulis migration tambah kolom NOT NULL" -> a warning about the
//     missing DEFAULT; "write a requests.get() helper" -> a warning about the
//     missing timeout. EEF_WRITE_LINT=off silences it for a session.
//   Switches (environment):
//     name            required  values        default
//     EEF_WRITE_LINT  optional  off | warn    warn
//   Input (stdin, Claude Code PreToolUse JSON):
//     {"tool_name":"Write","tool_input":{"file_path":"db/migrations/001.sql",
//      "content":"ALTER TABLE t ADD COLUMN c int NOT NULL;"}}
//     Edit reads tool_input.new_string; MultiEdit reads edits[].new_string.
//   Worked example (stdout, exit code 0):
//     {"hookSpecificOutput":{"hookEventName":"PreToolUse","additionalContext":
//      "EEF write-lint: 1 warning for db/migrations/001.sql (warn-only; the
//       write proceeds).\n- line 1 [migration-not-null-no-default] ADD
//       COLUMN ... NOT NULL without a DEFAULT ..."}}
//   Rule ids: migration-not-null-no-default, migration-drop-column,
//     migration-drop-table, migration-index-not-concurrent,
//     migration-check-not-valid, migration-dml, live-key, sql-concat,
//     secret-in-log, tls-off, shell-eval, weak-hash, weak-random,
//     token-in-url, cors-wildcard, swallowed-exception, missing-timeout.
//
// Fails open: unparsable input or any internal error exits 0 silently.
//
// Install: `npx eef-install --target claude-hooks --only write-lint`, or copy
// to ~/.claude/hooks/ and register under hooks.PreToolUse with matcher
// "Write|Edit|MultiEdit" and command `node <path-to-this-file>`.

const fs = require("fs");
const os = require("os");
const path = require("path");

const SOURCE_EXT = new Set([
  ".py", ".js", ".jsx", ".mjs", ".cjs", ".ts", ".tsx", ".go", ".rb", ".rs",
  ".java", ".kt", ".cs", ".php", ".sql",
]);
const CODE_MIGRATION_EXT = new Set([".py", ".js", ".ts", ".rb", ".mjs", ".cjs", ".java", ".kt", ".cs", ".php", ".sql"]);

const MAX_SCAN = 100000; // characters
const MAX_LINE = 2000; // characters kept per line
const MAX_STATEMENT = 3000;
const TIME_BUDGET_MS = 800;
const MAX_REPORTED = 10;

const norm = (p) => String(p || "").replace(/\\/g, "/");

// ------------------------------------------------------------------- skipping

const SKIP_DIRS = [
  "test", "tests", "__tests__", "spec", "specs", "e2e", "fixtures", "fixture",
  "__fixtures__", "testdata", "mocks", "__mocks__", "__snapshots__", "cypress",
  "node_modules", ".git", "dist", "build", "vendor", "__pycache__", "coverage",
];
const SKIP_FILE = [
  /^test_/i, /^conftest\./i, /_test\.[a-z]+$/i, /\.test\.[a-z]+$/i, /\.spec\.[a-z]+$/i, /_spec\.[a-z]+$/i,
  /[a-z0-9]Tests?\.(?:java|kt|cs|scala|php)$/, // FooTest.java, FooTests.cs
  /\.Tests?\.[a-z]+$/, // Foo.Tests.cs
];

function isSkippable(filePath) {
  const parts = norm(filePath).split("/").filter(Boolean);
  const file = parts.pop() || "";
  for (const dir of parts) {
    const d = dir.toLowerCase();
    if (SKIP_DIRS.includes(d)) return true;
    if (/\.tests?$/.test(d)) return true; // Foo.Tests/ project folders
  }
  return SKIP_FILE.some((re) => re.test(file));
}

// ----------------------------------------------------------- migration detect

function isMigrationPath(filePath) {
  const p = "/" + norm(filePath).replace(/^\/+/, "");
  if (/\/(?:migrations|alembic|db\/migrate|knex\/migrations)\//i.test(p)) return true;
  const base = path.posix.basename(p);
  // A bare file-name convention is only trusted for .sql files.
  return /\.sql$/i.test(base) && /^(?:V\d+__|\d{4}_|\d{8,14}_)/.test(base);
}

function looksLikeCodeMigration(content) {
  const head = content.split("\n", 40).join("\n");
  return /^[ \t]*(?:from alembic import|import alembic)\b/m.test(head) ||
    /\bmigrations\.Migration\b/.test(head) ||
    /\bActiveRecord::Migration\b/.test(head) ||
    /\bexports\.up\s*=/.test(head);
}

// ------------------------------------------------------------------ utilities

function lineNumberAt(content, index) {
  let n = 1;
  for (let i = content.indexOf("\n"); i !== -1 && i < index; i = content.indexOf("\n", i + 1)) n++;
  return n;
}

const isCommentLine = (t) => /^(?:#|\/\/|\*|\/\*|--)/.test(t);

// -------------------------------------------------------------------- migrations

const STMT_NOT_NULL_ADD = (s) => {
  if (!/\bALTER\s+TABLE\b/i.test(s) || /\bADD\s+CONSTRAINT\b/i.test(s)) return false;
  const stripped = s.replace(/\bCHECK\s*\([^)]{0,500}\)/gi, "");
  return /\bADD\s+(?:COLUMN\s+)?[^;]{0,500}?\bNOT\s+NULL\b/i.test(stripped) && !/\bDEFAULT\b/i.test(stripped);
};

function lintMigration(content, deadline) {
  const out = [];
  const created = new Set();
  const createRe = /\bCREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?([\w."`]{1,80})/gi;
  let c;
  while ((c = createRe.exec(content))) created.add(c[1].replace(/["`]/g, "").toLowerCase());
  const pyCreate = /\bcreate_table\(\s*["']([\w.]{1,80})["']/g;
  while ((c = pyCreate.exec(content))) created.add(c[1].toLowerCase());

  const down = content.search(/\bdef\s+downgrade\b|\bexports\.down\b|\+migrate\s+Down|\+goose\s+Down|^[ \t]{0,8}--[ \t]{0,3}down\b/im);

  let offset = 0;
  for (const raw of content.split(";")) {
    const start = offset;
    offset += raw.length + 1;
    if (Date.now() > deadline) break;
    const s = raw.length > MAX_STATEMENT ? raw.slice(0, MAX_STATEMENT) : raw;
    const inDown = (idx) => down !== -1 && start + Math.max(idx, 0) >= down;
    const at = (idx) => lineNumberAt(content, start + Math.max(idx, 0));
    const add = (rule, why, idx) => out.push({ rule, why, line: at(idx) });

    if (STMT_NOT_NULL_ADD(s)) {
      add("migration-not-null-no-default", "ADD COLUMN ... NOT NULL without a DEFAULT fails on a non-empty table or rewrites it under lock. Add it nullable, backfill in batches, then SET NOT NULL.", s.search(/\bALTER\s+TABLE\b/i));
    }
    {
      const dc = s.search(/\bALTER\s+TABLE\b[^;]{0,300}?\bDROP\s+COLUMN\b/i);
      if (dc !== -1 && !inDown(dc)) add("migration-drop-column", "DROP COLUMN breaks any running version still reading it. Stop reads, stop writes, then drop in a later deploy.", dc);
      const dt = s.search(/\bDROP\s+TABLE\b/i);
      if (dt !== -1 && !inDown(dt)) add("migration-drop-table", "DROP TABLE is irreversible without a backup. Confirm nothing references it and write the rollback in the PR.", dt);
    }
    const ci = s.search(/\bCREATE\s+(?:UNIQUE\s+)?INDEX\b/i);
    if (ci !== -1 && !/\bCREATE\s+(?:UNIQUE\s+)?INDEX\s+CONCURRENTLY\b/i.test(s)) {
      const on = s.match(/\bON\s+(?:ONLY\s+)?([\w."`]{1,80})/i);
      const table = on ? on[1].replace(/["`]/g, "").toLowerCase() : "";
      if (!created.has(table)) add("migration-index-not-concurrent", "CREATE INDEX blocks writes while it builds. Use CREATE INDEX CONCURRENTLY on a table that already has rows (outside a transaction).", ci);
    }
    const ck = s.search(/\bADD\s+(?:CONSTRAINT\s+[\w"`]{1,80}\s+)?CHECK\s*\(/i);
    if (ck !== -1 && !/\bNOT\s+VALID\b/i.test(s)) {
      add("migration-check-not-valid", "Adding a CHECK scans every row under lock. Add it NOT VALID, then VALIDATE CONSTRAINT in a later step.", ck);
    }
  }

  // DML, one line at a time.
  const lines = content.split("\n");
  for (let i = 0; i < lines.length && Date.now() <= deadline; i++) {
    const l = lines[i].length > MAX_LINE ? lines[i].slice(0, MAX_LINE) : lines[i];
    if (/(?:^|["'`(])[ \t]{0,40}(?:UPDATE[ \t]{1,10}[\w."`]{1,80}[ \t]{1,10}SET\b|INSERT[ \t]{1,10}INTO\b|DELETE[ \t]{1,10}FROM\b)/i.test(l)) {
      out.push({ rule: "migration-dml", why: "Data changes inside a schema migration hold locks for as long as they run. Move them to a separate, batched, restartable script.", line: i + 1 });
    }
  }
  return out;
}

// --------------------------------------------------------------------- source

const SENSITIVE = /\b(?:password|passwd|pwd|token|secret|api[_-]?key|authorization|cookie|credit[_-]?card|cvv|bearer|private[_-]?key)\b/i;
const WHOLE_REQUEST = /\b(?:req(?:uest)?\.(?:body|headers)|request\.json|request\.data)\b/;
const LOG_CALL = /\b(?:\w{0,40}[Ll]ogger|log|logging|console|slog|zap|zerolog|winston|pino|structlog)\.(?:debug|info|warn|warning|error|critical|fatal|trace|log|exception)\(/;
const PLACEHOLDER = /(?:your|example|changeme|placeholder|dummy|sample|xxxx|\*\*\*|<[^>]{0,40}>|\$\{|\{\{|%s|redacted)/i;

// Text that is code, not string content; interpolated expressions inside
// f-strings and template literals count as code.
function codeOnly(s) {
  let out = "";
  let i = 0;
  while (i < s.length) {
    const q = s[i];
    if (q === '"' || q === "'" || q === "`") {
      let j = i + 1;
      while (j < s.length && s[j] !== q) {
        if (s[j] === "\\") j++;
        j++;
      }
      const body = s.slice(i + 1, j);
      const interp = body.match(/\$?\{[^{}]{1,80}\}/g);
      if (interp) out += " " + interp.join(" ") + " ";
      i = j + 1;
    } else {
      out += q;
      i++;
    }
  }
  return out;
}

const SQL_CALL = /(?:\.execute|\.query|\.exec|\.raw|executeQuery|executeUpdate)\(/g;
const SQL_VERB = /^[ \t]{0,4}(?:f|r|rf|fr)?["'`][ \t]{0,4}(?:select|insert|update|delete|merge)\b/i;

function sqlConcat(line) {
  const g = new RegExp(SQL_CALL.source, "g");
  let m;
  while ((m = g.exec(line))) {
    const rest = line.slice(m.index + m[0].length, m.index + m[0].length + 400);
    if (!SQL_VERB.test(rest)) continue;
    const q = rest.match(/["'`]/)[0];
    const first = rest.indexOf(q);
    const isF = /^[ \t]{0,4}(?:f|rf|fr)["']/i.test(rest);
    if (isF && /\{[^{}]{1,80}\}/.test(rest)) return true;
    if (q === "`" && /\$\{/.test(rest)) return true;
    let j = first + 1;
    while (j < rest.length && rest[j] !== q) {
      if (rest[j] === "\\") j++;
      j++;
    }
    if (/^[ \t]{0,4}(?:\+|%[ \t(]|\.format\()/.test(rest.slice(j + 1, j + 12))) return true;
  }
  return false;
}

function dbUrlWithCreds(line) {
  const m = line.match(/\b(?:postgres|postgresql|mysql|mongodb(?:\+srv)?|redis|amqp):\/\/([^/\s'"@:]{1,64}):([^@\s'"]{1,100})@([^/\s'"?:]{1,100})/i);
  if (!m) return false;
  const [, , pass, host] = m;
  if (/^(?:localhost|127\.|0\.0\.0\.0|\[::1\]|host\.docker\.internal|db|postgres|mysql|redis|mongo)$/i.test(host) || /^127\./.test(host)) return false;
  if (PLACEHOLDER.test(pass) || /^(?:password|pass|postgres|root|secret|changeme|admin)$/i.test(pass)) return false;
  return true;
}

function hardCodedSecret(line) {
  const m = line.match(/\b(?:api[_-]?key|secret[_-]?key|access[_-]?token|auth[_-]?token|password)[ \t]{0,4}[:=][ \t]{0,4}["']([A-Za-z0-9_\-/+=]{20,})["']/i);
  return Boolean(m) && !PLACEHOLDER.test(m[1]) && !/^(?:[a-z]+[_-]){2,}[a-z]+$/i.test(m[1]);
}

const LINE_RULES = [
  // [rule, exts (null = all), test(line, ctx) -> bool, why, scansComments]
  ["live-key", null, (l) => /\b(?:sk|rk)_live_[0-9a-zA-Z]{16,}/.test(l), "Stripe live key in source. Read it from the environment and rotate this one.", true],
  ["live-key", null, (l) => /\bAKIA[0-9A-Z]{16}\b/.test(l), "AWS access key id in source. Use a role or secret store and rotate it.", true],
  ["live-key", null, (l) => /\bxox[baprs]-[0-9a-zA-Z-]{10,}/.test(l), "Slack token in source. Move it to a secret store and rotate it.", true],
  ["live-key", null, (l) => /\bghp_[0-9a-zA-Z]{30,}|\bgithub_pat_[0-9a-zA-Z_]{30,}/.test(l), "GitHub token in source. Revoke it and read the new one from the environment.", true],
  ["live-key", null, (l) => /-----BEGIN [A-Z ]{0,20}PRIVATE KEY-----/.test(l), "Private key block in source. Keep keys out of the repository.", true],
  ["live-key", null, dbUrlWithCreds, "Connection string with embedded credentials. Build it from environment values.", true],
  ["live-key", null, hardCodedSecret, "Hard-coded secret literal. Read it from the environment or a secret store.", true],

  ["sql-concat", null, sqlConcat, "SQL built from strings (f-string, template literal, concatenation or formatting). Use bound parameters.", false],

  ["secret-in-log", null, (l) => {
    const m = LOG_CALL.exec(l);
    if (!m) return false;
    const args = codeOnly(l.slice(m.index + m[0].length));
    return SENSITIVE.test(args) || WHOLE_REQUEST.test(args);
  }, "A sensitive field or a whole request body/headers is passed to a log call. Redact it or log an identifier instead.", false],

  ["tls-off", null, (l, ctx) => !ctx.inDefSignature && !/^[ \t]{0,40}(?:async[ \t]+)?def\b/.test(l) && /\bverify[ \t]{0,4}=[ \t]{0,4}False\b/.test(l), "TLS verification disabled at a call site (verify=False).", false],
  ["tls-off", null, (l) => /\brejectUnauthorized[ \t]{0,4}:[ \t]{0,4}false\b/i.test(l) || /\bInsecureSkipVerify[ \t]{0,4}:[ \t]{0,4}true\b/.test(l) || /_create_unverified_context\(|NODE_TLS_REJECT_UNAUTHORIZED[ \t]{0,4}=[ \t]{0,4}["']?0/.test(l), "TLS verification disabled. Fix the certificate chain instead.", false],

  ["shell-eval", [".py"], (l) => /\bsubprocess\.\w{1,20}\([^)\n]{0,200}shell[ \t]{0,4}=[ \t]{0,4}True\b/.test(l) || /\bos\.system\(/.test(l), "Shell invocation (shell=True or os.system). Pass an argument list and drop the shell.", false],
  ["shell-eval", [".py", ".js", ".jsx", ".mjs", ".cjs", ".ts", ".tsx", ".php", ".rb"], (l) => /(?<![\w.$])eval[ \t]{0,3}\(/.test(l), "eval on a dynamic string executes arbitrary code. Parse explicitly.", false],
  ["shell-eval", [".py"], (l) => /(?<![\w.$])exec[ \t]{0,3}\(/.test(l), "exec on a dynamic string executes arbitrary code.", false],
  ["shell-eval", [".java", ".kt"], (l) => /\bRuntime\.getRuntime\(\)\.exec\(/.test(l), "Runtime.exec with built-up input is command injection.", false],

  ["weak-hash", null, (l) => (/\bhashlib\.(?:md5|sha1)\(/.test(l) || /\bcreateHash\([ \t]{0,3}["'](?:md5|sha1)["']/.test(l) || /(?<![\w.])(?:md5|sha1)\(/.test(l)) && /\b(?:password|passwd|pwd)\b/i.test(l), "MD5/SHA-1 for a password. Use argon2, bcrypt or scrypt.", false],
  ["weak-random", [".js", ".jsx", ".mjs", ".cjs", ".ts", ".tsx"], (l) => /\bMath\.random\(\)/.test(l) && /\b(?:token|nonce|secret|session|otp|csrf|password|reset)\w{0,20}/i.test(l), "Math.random is predictable. Use crypto.randomBytes / crypto.getRandomValues for tokens.", false],
  ["weak-random", [".py"], (l) => /(?<![\w.])random\.(?:random|choice|choices|randint|getrandbits)\(/.test(l) && /\b(?:token|nonce|secret|session|otp|csrf|password|reset)\w{0,20}[ \t]{0,4}=/i.test(l), "random is not cryptographically secure. Use the secrets module.", false],

  ["token-in-url", null, (l) => {
    const m = l.match(/[?&](?:token|api[_-]?key|access[_-]?token|auth[_-]?token|password|secret)=([^&\s"'<>]{0,200})/i);
    if (m && m[1].length >= 6 && !/^[${%<:`\[]/.test(m[1])) return true;
    return /[?&](?:token|api[_-]?key|access[_-]?token|auth[_-]?token|password|secret)=["'`][ \t]{0,3}\+/i.test(l);
  }, "Credential in a URL leaks to logs, proxies and referrers. Send it in a header.", false],

  ["cors-wildcard", null, (l) => /access[_-]?control[_-]?allow[_-]?origin["']?[ \t]{0,4}[:,=][ \t]{0,4}["']?\*/i.test(l) || /\bcors\([ \t]{0,3}\{[^}\n]{0,200}origin[ \t]{0,3}:[ \t]{0,3}["']\*["']/i.test(l) || /\ballow_origins[ \t]{0,3}=[ \t]{0,3}\[[ \t]{0,3}["']\*["']/i.test(l), "CORS origin * . Use an explicit allowlist, never with credentials.", false],

  ["swallowed-exception", [".py"], (l) => /^[ \t]{0,60}except\b[^:\n]{0,80}:[ \t]{0,4}(?:pass|\.\.\.)[ \t]{0,4}(?:#.{0,80})?$/.test(l) && !/\b(?:ImportError|ModuleNotFoundError)\b/.test(l), "Exception swallowed with pass. Log it or handle it; silent failure hides attacks and bugs.", false],
  ["swallowed-exception", [".js", ".jsx", ".mjs", ".cjs", ".ts", ".tsx", ".java", ".kt", ".cs", ".php"], (l) => /\bcatch[ \t]{0,4}(?:\([^)]{0,60}\))?[ \t]{0,4}\{[ \t]{0,4}\}/.test(l), "Empty catch block swallows the error. Handle or log it.", false],
];

// Calls that must carry a timeout. The whole call text is checked, so a
// timeout on a later line counts.
const TIMEOUT_CALLS = [
  { exts: [".py"], re: /\brequests\.(?:get|post|put|patch|delete|head|request)\(/g, ok: /\btimeout\s*=|\*\*/, why: "requests call without timeout= can hang forever. Always set a timeout." },
  { exts: [".py"], re: /\burllib\.request\.urlopen\(/g, ok: /\btimeout\s*=|\*\*/, why: "urlopen without timeout= can hang forever." },
  { exts: [".go"], re: /\bhttp\.(?:Get|Post|Head)\(/g, ok: /(?!)/, why: "Go http.Get/Post uses the default client with no timeout. Use an http.Client with Timeout." },
  { exts: [".js", ".jsx", ".mjs", ".cjs", ".ts", ".tsx"], re: /\baxios(?:\.(?:get|post|put|patch|delete|head|request))?\(/g, ok: /\btimeout\s*:|\.\.\./, why: "axios call without timeout: can hang forever. Set a timeout." },
];

function callText(content, from) {
  let depth = 0;
  const end = Math.min(content.length, from + 600);
  for (let i = from; i < end; i++) {
    const ch = content[i];
    if (ch === "(") depth++;
    else if (ch === ")" && --depth === 0) return content.slice(from, i + 1);
  }
  return content.slice(from, end);
}

function lintSource(content, ext, deadline) {
  const out = [];
  const seen = new Set();
  const add = (rule, why, line) => {
    const key = rule + "|" + line;
    if (seen.has(key)) return;
    seen.add(key);
    out.push({ rule, why, line });
  };
  const lines = content.split("\n");
  let inDef = false;
  let prev = "";
  for (let i = 0; i < lines.length; i++) {
    if (Date.now() > deadline) return { findings: out, truncated: true };
    const raw = lines[i].length > MAX_LINE ? lines[i].slice(0, MAX_LINE) : lines[i];
    const trimmed = raw.trim();
    const ctx = { inDefSignature: inDef };
    if (ext === ".py") {
      if (/^(?:async[ \t]+)?def\b/.test(trimmed) && !/:[ \t]*(?:#.*)?$/.test(trimmed)) inDef = true;
      else if (inDef && /:[ \t]*(?:#.*)?$/.test(trimmed)) inDef = false;
    }
    if (!trimmed || /eef-lint-ok/.test(raw)) { prev = trimmed; continue; }
    const comment = isCommentLine(trimmed);
    for (const [rule, exts, test, why, inComments] of LINE_RULES) {
      if (exts && !exts.includes(ext)) continue;
      if (comment && !inComments) continue;
      if (test(raw, ctx)) add(rule, why, i + 1);
    }
    // two-line forms
    if (ext === ".py" && /^(?:pass|\.\.\.)[ \t]*(?:#.*)?$/.test(trimmed) && /^except\b[^:]{0,80}:[ \t]*$/.test(prev) && !/\b(?:ImportError|ModuleNotFoundError)\b/.test(prev)) {
      add("swallowed-exception", "Exception swallowed with pass. Log it or handle it; silent failure hides attacks and bugs.", i + 1);
    }
    if ([".js", ".jsx", ".mjs", ".cjs", ".ts", ".tsx", ".java", ".kt", ".cs", ".php"].includes(ext) && trimmed === "}" && /\bcatch[ \t]{0,4}(?:\([^)]{0,60}\))?[ \t]{0,4}\{$/.test(prev)) {
      add("swallowed-exception", "Empty catch block swallows the error. Handle or log it.", i + 1);
    }
    if (ext === ".rb" && trimmed === "end" && /^rescue\b/.test(prev)) {
      add("swallowed-exception", "Empty rescue swallows the error. Handle or log it.", i + 1);
    }
    prev = trimmed;
  }
  for (const t of TIMEOUT_CALLS) {
    if (!t.exts.includes(ext)) continue;
    const g = new RegExp(t.re.source, "g");
    let m;
    while ((m = g.exec(content))) {
      if (Date.now() > deadline) return { findings: out, truncated: true };
      const text = callText(content, m.index + m[0].length - 1);
      const ln = lineNumberAt(content, m.index);
      if (!t.ok.test(text) && !/eef-lint-ok/.test(lines[ln - 1] || "")) add("missing-timeout", t.why, ln);
    }
  }
  return { findings: out, truncated: false };
}

// ----------------------------------------------------------------------- main

function lint(filePath, content, opts = {}) {
  const result = { findings: [], truncated: false };
  if (!filePath || !content || !content.trim() || isSkippable(filePath)) return result;
  const deadline = Date.now() + (opts.budgetMs || TIME_BUDGET_MS);
  const clipped = content.length > MAX_SCAN;
  const text = clipped ? content.slice(0, MAX_SCAN) : content;
  const ext = path.posix.extname(norm(filePath)).toLowerCase();
  if (!SOURCE_EXT.has(ext)) return result;
  if (CODE_MIGRATION_EXT.has(ext) && (isMigrationPath(filePath) || (ext !== ".sql" && looksLikeCodeMigration(text)))) {
    result.findings.push(...lintMigration(text, deadline));
  }
  const src = lintSource(text, ext, deadline);
  result.findings.push(...src.findings);
  result.truncated = clipped || src.truncated || Date.now() > deadline;
  return result;
}

function contentOf(input) {
  const ti = input.tool_input || {};
  if (input.tool_name === "Write") return ti.content || "";
  if (input.tool_name === "Edit") return ti.new_string || "";
  if (input.tool_name === "MultiEdit" && Array.isArray(ti.edits)) {
    return ti.edits.map((e) => (e && typeof e.new_string === "string" ? e.new_string : "")).join("\n");
  }
  return "";
}

function report(filePath, result) {
  const { findings, truncated } = result;
  const shown = findings.slice(0, MAX_REPORTED);
  const lines = [`EEF write-lint: ${findings.length} warning${findings.length === 1 ? "" : "s"} for ${path.basename(norm(filePath))} (warn-only; the write proceeds).`];
  for (const f of shown) lines.push(`- line ${f.line} [${f.rule}] ${f.why}`);
  if (findings.length > shown.length) lines.push(`- ...and ${findings.length - shown.length} more`);
  if (truncated) lines.push("- The scan stopped early (size or time cap); later content was not checked.");
  lines.push("Fix real issues; mark an intentional line with `eef-lint-ok`.");
  return lines.join("\n");
}

module.exports = { lint, isMigrationPath, isSkippable, report };

if (require.main === module) {
  let raw = "";
  process.stdin.setEncoding("utf8");
  process.stdin.on("data", (c) => (raw += c));
  process.stdin.on("end", () => {
    try {
      if ((process.env.EEF_WRITE_LINT || "warn").toLowerCase() === "off") return;
      // The plugin copy stays silent when an eef-install copy is registered too.
      const pluginRoot = process.env.CLAUDE_PLUGIN_ROOT;
      if (pluginRoot && path.resolve(__dirname).startsWith(path.resolve(pluginRoot))) {
        try {
          const settings = fs.readFileSync(path.join(os.homedir(), ".claude", "settings.json"), "utf8");
          if (settings.includes(path.basename(__filename))) return;
        } catch (_) {
          // no global settings: the plugin copy is the only one
        }
      }
      const input = JSON.parse(raw);
      if (!["Write", "Edit", "MultiEdit"].includes(input.tool_name)) return;
      const filePath = (input.tool_input && input.tool_input.file_path) || "";
      const result = lint(filePath, contentOf(input));
      if (!result.findings.length) return;
      process.stdout.write(JSON.stringify({
        hookSpecificOutput: { hookEventName: "PreToolUse", additionalContext: report(filePath, result) },
      }));
    } catch (_) {
      // fail open
    }
  });
}
