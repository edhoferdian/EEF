// Tests for skills/i18n-edho-ferdian/scripts/locale-gate.mjs: the gate must be
// green on a complete pair of packs and red on each kind of defect.
// Run: node --test tests/
const { test } = require("node:test");
const assert = require("node:assert");
const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const GATE = path.join(__dirname, "..", "skills", "i18n-edho-ferdian", "scripts", "locale-gate.mjs");

function runGate(en, id, extra = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "gate-"));
  fs.mkdirSync(path.join(dir, "locales"));
  fs.writeFileSync(path.join(dir, "locales", "en.json"), JSON.stringify(en));
  fs.writeFileSync(path.join(dir, "locales", "id.json"), JSON.stringify(id));
  const cfg = {
    source: "en",
    packs: path.join(dir, "locales", "{code}.json"),
    locales: [
      { code: "en", scripts: ["Latin"], status: "live" },
      { code: "id", scripts: ["Latin"], status: "live", reviewedBy: "x", reviewedAt: "2026-01-01", ...extra },
    ],
  };
  const cfgFile = path.join(dir, "cfg.json");
  fs.writeFileSync(cfgFile, JSON.stringify(cfg));
  const r = spawnSync("node", [GATE, "--config", cfgFile], { encoding: "utf8" });
  fs.rmSync(dir, { recursive: true, force: true });
  return r;
}

const EN = { nav: { home: "Home", hello: "Hello {name}" }, items: { one: "{n} item", other: "{n} items" } };
const ID = { nav: { home: "Beranda", hello: "Halo {name}" }, items: { other: "{n} barang" } };

test("self-test passes", () => {
  const r = spawnSync("node", [GATE, "--self-test"], { encoding: "utf8" });
  assert.strictEqual(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /SELF-TEST PASSED/);
});

test("complete packs are green", () => {
  const r = runGate(EN, ID);
  assert.strictEqual(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /GREEN/);
});

test("a missing key is red", () => {
  const r = runGate(EN, { nav: { home: "Beranda" }, items: ID.items });
  assert.strictEqual(r.status, 1);
  assert.match(r.stdout, /FAIL parity id nav\.hello/);
});

test("a dropped placeholder is red", () => {
  const r = runGate(EN, { nav: { home: "Beranda", hello: "Halo" }, items: ID.items });
  assert.strictEqual(r.status, 1);
  assert.match(r.stdout, /FAIL tokens id nav\.hello/);
});

test("an untranslated copy is red unless allowed", () => {
  const same = { nav: { home: "Home", hello: "Halo {name}" }, items: ID.items };
  assert.strictEqual(runGate(EN, same).status, 1);
  assert.strictEqual(runGate(EN, same, { sameAsSource: ["Home"] }).status, 0);
});

test("a live locale without a review record is red", () => {
  const r = runGate(EN, ID, { reviewedBy: undefined });
  assert.strictEqual(r.status, 1);
  assert.match(r.stdout, /FAIL review id/);
});

test("unreadable config exits 2", () => {
  const r = spawnSync("node", [GATE, "--config", path.join(os.tmpdir(), "no-such-file.json")], { encoding: "utf8" });
  assert.strictEqual(r.status, 2);
});
