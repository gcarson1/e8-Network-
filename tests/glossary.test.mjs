import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { TERMS, TIERS } from '../src/data/terms.js';
import { termMatcher, termUsage, excerpt } from '../src/lib/glossary.js';
import { parseCSV } from '../src/lib/csv.js';

const rows = parseCSV(fs.readFileSync(new URL('../network_plus_question_bank.csv', import.meta.url), 'utf8'));
const col = (name) => rows[0].indexOf(name);
const questions = rows.slice(1).filter((r) => r.length > 5).map((r) => ({
  question: r[col('question')],
  options: 'abcdefg'.split('').map((k) => ({ text: r[col(`option_${k}`)] })).filter((o) => o.text),
}));

test('ids are unique and every card has a known tier', () => {
  assert.equal(new Set(TERMS.map((t) => t.id)).size, TERMS.length);
  for (const t of TERMS) assert.ok(TIERS.some((x) => x.n === t.tier), t.term);
});

test('a card only builds on cards already learned: a lower tier, or earlier in its own tier', () => {
  const pos = new Map(TERMS.map((t, i) => [t.term, i]));
  TERMS.forEach((t, i) => {
    for (const b of t.builds) {
      assert.ok(pos.has(b), `${t.term} builds on unknown "${b}"`);
      const dep = TERMS[pos.get(b)];
      assert.ok(dep.tier < t.tier || (dep.tier === t.tier && pos.get(b) < i), `${t.term} builds on "${b}", which comes later`);
    }
  });
});

// Words in capitals that are emphasis, company names, scenario detail or pieces of
// made-up MAC addresses in answer options, not networking terms.
const NOT_TERMS = new Set(['IT', 'MOST', 'BEST', 'NOT', 'LEAST', 'FIRST', 'NEXT', 'EXCEPT', 'TWO', 'THREE', 'PC', 'NT', 'FEMA', 'EHR', 'PACS',
  'EduNet', 'TechGadgets', 'GlobalTech', 'CloudServices', 'UNIX/Linux', 'LED-based', 'ID', 'LEDs', 'FABC', 'AB', 'CF', 'BD', 'ABC5', '9BG6', '95ABC2F4']);

test('every acronym in the question bank has a card', () => {
  const find = termMatcher(TERMS.flatMap((t) => t.match));
  const missing = new Set();
  for (const q of questions) {
    const text = [q.question, ...q.options.map((o) => o.text)].join(' ');
    for (const w of text.match(/\b[A-Za-z0-9]*[A-Z][A-Za-z0-9]*[A-Z][A-Za-z0-9/+-]*\b/g) || []) {
      if (!NOT_TERMS.has(w) && !/^[0-9A-F]{4}$/.test(w) && !find(w)) missing.add(w);
    }
  }
  assert.deepEqual([...missing], [], `add a card (or a match) for: ${[...missing].join(', ')}`);
});

test('matching respects case for acronyms, word edges and plurals', () => {
  const as = termMatcher(['AS', 'autonomous system']);
  assert.equal(as('such as this'), null);
  assert.ok(as('each AS has a number'));
  assert.ok(as('two Autonomous Systems'));
  const cat6 = termMatcher(['Cat6']);
  assert.equal(cat6('Cat6a cable'), null);
  assert.ok(termMatcher(['NIC'])('two NICs'));
});

test('excerpts keep the sentence with the term and never split an IP address', () => {
  const text = 'The host has 192.168.1.20. Which DNS record maps a name? Pick one.';
  const e = excerpt(text, termMatcher(['DNS'])(text));
  assert.equal(e.before + e.hit + e.after, 'Which DNS record maps a name?');
  const long = `${'word '.repeat(80)}VLAN ${'word '.repeat(80)}`;
  const l = excerpt(long, termMatcher(['VLAN'])(long), 60);
  assert.ok(l.before.startsWith('…') && l.after.endsWith('…') && (l.before + l.hit + l.after).length <= 62);
});

test('every card is in the bank, or is needed to understand one that is', () => {
  const use = termUsage(TERMS, questions);
  const byName = new Map(TERMS.map((t) => [t.term, t]));
  const needed = new Set();
  const add = (t) => { if (!needed.has(t.term)) { needed.add(t.term); t.builds.forEach((b) => add(byName.get(b))); } };
  TERMS.filter((t) => use[t.id].count).forEach(add);
  const extra = TERMS.filter((t) => !needed.has(t.term)).map((t) => t.term);
  assert.deepEqual(extra, [], `not in any question: ${extra.join(', ')}`);
});
