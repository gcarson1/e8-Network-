// Finds glossary terms inside question text, so each card can say how often
// the bank uses it and show it in context.

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const wrap = (words) => `(?<![A-Za-z0-9])(?:${words.map((w) => `${esc(w)}(?:s|es)?`).join('|')})(?![A-Za-z0-9])`;

/**
 * Returns a function text → { index, length } | null for the first mention.
 * Acronyms (no lowercase letters) must match case exactly, so "AS" is not "as";
 * everything else matches in any case. Plurals count.
 */
export function termMatcher(words) {
  const exact = words.filter((w) => !/[a-z]/.test(w));
  const loose = words.filter((w) => /[a-z]/.test(w));
  const res = [exact.length && new RegExp(wrap(exact)), loose.length && new RegExp(wrap(loose), 'i')].filter(Boolean);
  return (text) => {
    let best = null;
    for (const re of res) {
      const m = re.exec(text);
      if (m && (!best || m.index < best.index)) best = { index: m.index, length: m[0].length };
    }
    return best;
  };
}

/** The sentence around a match, cut to about `max` characters. */
export function excerpt(text, { index, length }, max = 180) {
  let a = Math.max(...['\n', '. ', '? ', '! '].map((p) => {
    const i = text.lastIndexOf(p, index - 1);
    return i < 0 ? 0 : i + p.length;
  }));
  // A sentence ends at punctuation followed by a space, so 192.168.1.1 stays whole.
  const rest = text.slice(index + length).search(/[.?!](\s|$)|\n/);
  let b = rest < 0 ? text.length : index + length + rest + 1;
  let pre = '';
  let post = '';
  if (b - a > max) {
    const a2 = Math.max(a, index - Math.floor((max - length) / 2));
    if (a2 > a) pre = '…';
    a = a2;
    if (a + max < b) post = '…';
    b = Math.min(b, a + max);
  }
  return { before: pre + text.slice(a, index), hit: text.slice(index, index + length), after: text.slice(index + length, b) + post };
}

/**
 * For each term: how many questions mention it (stem or options) and a short
 * excerpt from the shortest stem that does. { [termId]: { count, example } }
 */
export function termUsage(terms, questions) {
  const qs = questions.map((q) => {
    const all = [q.question, ...q.options.map((o) => o.text)].join('\n');
    return { stem: q.question, all, lower: all.toLowerCase() };
  });
  const out = {};
  for (const t of terms) {
    const find = termMatcher(t.match);
    let count = 0;
    let best = null;
    for (const q of qs) {
      if (!find(q.all) || t.not.some((n) => q.lower.includes(n))) continue;
      count++;
      const m = find(q.stem);
      if (m && (!best || q.stem.length < best.stem.length)) best = { stem: q.stem, m };
    }
    out[t.id] = { count, example: best && excerpt(best.stem, best.m) };
  }
  return out;
}
