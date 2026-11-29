#!/usr/bin/env node
// EEF locale completeness gate. Node 20+, built-ins only.
//
//   node locale-gate.mjs --config locales.config.json [--required keys.txt]
//        [--keep-as-is terms.txt] [--meta meta.json] [--production]
//   node locale-gate.mjs --self-test
//
// Config (JSON):
//   { "source": "en",
//     "packs": "locales/{code}.json",          // {code} is replaced per locale
//     "locales": [ { "code": "id", "scripts": ["Latin"], "status": "live",
//                    "reviewedBy": "Name", "reviewedAt": "2026-01-31",
//                    "sameAsSource": ["Menu"] } ] }
//   status: live | beta | hidden | pseudo. "pseudo" locales skip parity rules.
// Pack files: nested or flat JSON. A plural message is an object whose keys are
// all CLDR categories (zero one two few many other) and that has "other".
// Output: one line per problem, "FAIL <rule> <locale> <key>: <why>", then a
// summary. Exit 0 clean, 1 problems found, 2 bad usage or unreadable input.
import { readFileSync, writeFileSync, mkdtempSync, rmSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const CATEGORIES = ['zero', 'one', 'two', 'few', 'many', 'other'];
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const isPlural = v => isObj(v) && 'other' in v && Object.keys(v).every(k => CATEGORIES.includes(k));
// placeholders and markup that must survive translation unchanged
const TOKEN_RE = /\{\{[^{}]*\}\}|%\{[^{}]*\}|\{[^{}']*\}|%(?:\[\d+\])?[-+#0 ]*\d*(?:\.\d+)?[sdfv]|<\/?[A-Za-z0-9]+[^<>]*>/g;
const tokensOf = s => (s.match(TOKEN_RE) || []).sort();
const sameTokens = (a, b) => JSON.stringify(tokensOf(a)) === JSON.stringify(tokensOf(b));

class UsageError extends Error {}

function load(file) {
  try { return JSON.parse(readFileSync(file, 'utf8')); }
  catch (e) { throw new UsageError(`${file}: ${e.message}`); }
}
function listFile(file) {
  if (!file) return [];
  try {
    return readFileSync(file, 'utf8').split(/\r?\n/)
      .map(l => l.replace(/#.*/, '').trim()).filter(Boolean);
  } catch (e) { throw new UsageError(`${file}: ${e.message}`); }
}
function flatten(pack, file) {
  const out = new Map();
  const walk = (v, key) => {
    if (typeof v === 'string' || (key && isPlural(v))) {
      if (isPlural(v) && Object.values(v).some(x => typeof x !== 'string'))
        throw new UsageError(`${file}: plural at "${key}" has a non-string branch`);
      if (out.has(key)) throw new UsageError(`${file}: duplicate key "${key}" after flattening`);
      out.set(key, v);
    } else if (isObj(v)) {
      for (const [k, x] of Object.entries(v)) walk(x, key ? `${key}.${k}` : k);
    } else throw new UsageError(`${file}: "${key || '(root)'}" must be a string or a namespace`);
  };
  if (!isObj(pack)) throw new UsageError(`${file}: root must be a JSON object`);
  walk(pack, '');
  return out;
}
const branches = v => typeof v === 'string' ? { other: v } : v;
const stripForScript = (s, skip) => {
  let t = s.replace(TOKEN_RE, ' ');
  for (const term of skip) t = t.split(term).join(' ');
  return t.replace(/[\d\s\p{P}\p{S}]/gu, '');
};

export function check(cfg, packs, opts = {}) {
  const fails = [];
  const warns = [];
  const fail = (rule, loc, key, why) => fails.push(`FAIL ${rule} ${loc} ${key || '-'}: ${why}`);
  const { required = [], keepAsIs = [], meta = {}, production = false } = opts;
  if (!Array.isArray(cfg.locales) || cfg.locales.length === 0)
    return { fails: ['FAIL registry - -: no locales registered (an empty list would pass vacuously)'], warns };
  const codes = cfg.locales.map(l => l.code);
  if (!codes.includes(cfg.source)) fail('registry', cfg.source, '-', 'source locale is not registered');
  const src = packs.get(cfg.source);
  if (!src) { fail('registry', cfg.source, '-', 'no pack for the source locale'); return { fails, warns }; }

  for (const loc of cfg.locales) {
    const pack = packs.get(loc.code);
    if (!pack) { fail('registry', loc.code, '-', 'registered locale has no pack'); continue; }
    if (production && loc.status === 'pseudo') fail('registry', loc.code, '-', 'pseudo locale in a production registry');
    if (loc.status === 'pseudo' || loc.code === cfg.source) {
      if (loc.status === 'live' && loc.code !== cfg.source) { /* unreachable */ }
      continue;
    }
    if (loc.status === 'live' && !(loc.reviewedBy && loc.reviewedAt))
      fail('review', loc.code, '-', 'live locale has no reviewedBy/reviewedAt record');
    let pluralCats = null;
    try { pluralCats = new Intl.PluralRules(loc.code).resolvedOptions().pluralCategories; }
    catch { warns.push(`WARN plural ${loc.code}: no CLDR data in this runtime, plural categories not checked`); }

    for (const key of src.keys()) if (!pack.has(key)) fail('parity', loc.code, key, 'missing (present in source)');
    for (const key of pack.keys()) if (!src.has(key)) fail('parity', loc.code, key, 'extra key not in source');

    for (const [key, sv] of src) {
      const tv = pack.get(key);
      if (tv === undefined) continue;
      if (isPlural(sv) !== isPlural(tv)) { fail('shape', loc.code, key, 'plural in one pack and plain string in the other'); continue; }
      const sb = branches(sv), tb = branches(tv);
      if (isPlural(tv) && pluralCats) {
        const need = new Set([...pluralCats, 'other']);
        for (const c of need) if (!(c in tb)) fail('plural', loc.code, key, `missing CLDR category "${c}"`);
      }
      for (const [cat, text] of Object.entries(tb)) {
        const ref = sb[cat] ?? sb.other;
        if (text.trim() === '') fail('empty', loc.code, key, `empty value${cat === 'other' && !isPlural(tv) ? '' : ` (${cat})`}`);
        else if (!sameTokens(ref, text)) fail('tokens', loc.code, key, `placeholders or tags differ from source (${tokensOf(ref).join(' ') || 'none'} vs ${tokensOf(text).join(' ') || 'none'})`);
        if (text.trim() !== '' && ref === text && /\p{L}/u.test(stripForScript(text, [])) &&
            !keepAsIs.includes(text.trim()) && !(loc.sameAsSource || []).includes(text.trim()))
          fail('untranslated', loc.code, key, 'identical to source and not on a keep-as-is list');
        if (loc.scripts?.length && text.trim() !== '') {
          const letters = [...stripForScript(text, keepAsIs)].filter(c => /\p{L}/u.test(c));
          if (letters.length >= 4) {
            const hits = letters.filter(c => loc.scripts.some(s => new RegExp(`\\p{Script=${s}}`, 'u').test(c)));
            if (hits.length / letters.length < 0.5) fail('script', loc.code, key, `under half the letters are ${loc.scripts.join('/')} (transliteration?)`);
          }
        }
        const max = meta[key]?.maxLength;
        if (max && [...text].length > max) fail('length', loc.code, key, `${[...text].length} > maxLength ${max}`);
      }
    }
    for (const key of required) if (!pack.has(key)) fail('required', loc.code, key, 'key required by the contract but absent');
  }
  return { fails, warns };
}

function run(argv) {
  const arg = n => { const i = argv.indexOf(n); return i < 0 ? null : argv[i + 1]; };
  if (argv.includes('--self-test')) return selfTest();
  const cfgFile = arg('--config');
  if (!cfgFile) throw new UsageError('usage: locale-gate.mjs --config <file> [--required f] [--keep-as-is f] [--meta f] [--production] | --self-test');
  const cfg = load(cfgFile);
  if (!cfg.packs || !cfg.packs.includes('{code}')) throw new UsageError('config.packs must contain {code}');
  const packs = new Map();
  for (const loc of cfg.locales || []) packs.set(loc.code, (() => {
    const file = cfg.packs.replace('{code}', loc.code);
    try { return flatten(load(file), file); } catch (e) { if (e instanceof UsageError && /ENOENT/.test(e.message)) return null; throw e; }
  })());
  for (const [k, v] of [...packs]) if (v === null) packs.delete(k);
  const { fails, warns } = check(cfg, packs, {
    required: listFile(arg('--required')), keepAsIs: listFile(arg('--keep-as-is')),
    meta: arg('--meta') ? load(arg('--meta')) : {}, production: argv.includes('--production'),
  });
  for (const w of warns) console.log(w);
  for (const f of fails) console.log(f);
  console.log(`${fails.length ? 'RED' : 'GREEN'}: ${fails.length} problem(s), ${warns.length} warning(s), ${(cfg.locales || []).length} locale(s)`);
  return fails.length ? 1 : 0;
}

// The gate must be able to fail: each mutation below has to turn a green fixture red.
function selfTest() {
  const base = () => ({
    cfg: { source: 'en', locales: [
      { code: 'en', scripts: ['Latin'], status: 'live' },
      { code: 'ru', scripts: ['Cyrillic'], status: 'live', reviewedBy: 'x', reviewedAt: '2026-01-01' }] },
    en: new Map([['a.greet', 'Hello {name}'], ['a.items', { one: '{n} item', other: '{n} items' }]]),
    ru: new Map([['a.greet', 'Привет {name}'], ['a.items', { one: '{n} элемент', few: '{n} элемента', many: '{n} элементов', other: '{n} элемента' }]]),
  });
  const run1 = f => { const b = base(); f(b); return check(b.cfg, new Map([['en', b.en], ['ru', b.ru]])).fails.length; };
  const cases = [
    ['baseline is green', b => {}, 0],
    ['missing key', b => b.ru.delete('a.greet'), 1],
    ['extra key', b => b.ru.set('a.typo', 'Привет'), 1],
    ['empty value', b => b.ru.set('a.greet', ' '), 1],
    ['placeholder dropped', b => b.ru.set('a.greet', 'Привет'), 1],
    ['plural category dropped', b => b.ru.set('a.items', { one: '{n} элемент', other: '{n} элемента' }), 1],
    ['untranslated copy', b => b.ru.set('a.greet', 'Hello {name}'), 1],
    ['transliterated script', b => b.ru.set('a.greet', 'Privet {name}'), 1],
    ['empty registry', b => { b.cfg.locales = []; }, 1],
    ['live without review record', b => { delete b.cfg.locales[1].reviewedBy; }, 1],
  ];
  let bad = 0;
  for (const [name, f, expectFails] of cases) {
    const got = run1(f);
    const ok = expectFails === 0 ? got === 0 : got > 0;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}`);
    if (!ok) bad++;
  }
  console.log(bad ? 'SELF-TEST FAILED' : 'SELF-TEST PASSED');
  return bad ? 1 : 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  try { process.exitCode = run(process.argv.slice(2)); }
  catch (e) { console.error(e instanceof UsageError ? e.message : e); process.exitCode = 2; }
}
