import { useEffect, useMemo, useRef, useState } from 'react';
import Page, { SessionBar } from '../components/Page.jsx';
import { SessionSide } from '../components/SessionSide.jsx';
import { Eyebrow, Meter, Seg } from '../components/ui.jsx';
import { useStudy } from '../state.jsx';
import { useNav } from '../nav.jsx';
import { domainFor } from '../lib/bank.js';
import { itemScore, itemStatus } from '../lib/mastery.js';
import { termUsage } from '../lib/glossary.js';
import { TIERS } from '../data/terms.js';
import { plural, shuffle } from '../lib/util.js';

export default function Flashcards() {
  const { questions, terms, items, recordResults } = useStudy();
  const { setGuard, go } = useNav();
  const usage = useMemo(() => termUsage(terms, questions), [terms, questions]);

  const tiers = TIERS.map((t) => {
    const list = terms.filter((x) => x.tier === t.n);
    return { ...t, list, known: list.filter((x) => itemStatus(items[x.id]) === 'mastered').length };
  });
  // Start where most cards are still unknown; a tier counts as done at 80% known.
  const suggested = (tiers.find((t) => t.known < t.list.length * 0.8) || tiers[tiers.length - 1]).n;
  const [tier, setTier] = useState(suggested);
  const [count, setCount] = useState(20);
  const [s, setS] = useState(null);
  const pool = tiers.find((t) => t.n === tier).list;

  const begin = (cards) => {
    setS({ cards, idx: 0, flipped: false, ratings: {}, endedAt: null });
    window.scrollTo(0, 0);
  };
  const start = () => {
    // Weakest first; ties keep glossary order, so a card comes after the cards it builds on.
    const ordered = pool.map((c, i) => ({ c, i, k: itemScore(items[c.id]) })).sort((a, b) => a.k - b.k || a.i - b.i).map((r) => r.c);
    begin(count === 'all' ? ordered : ordered.slice(0, count));
  };
  const running = s && !s.endedAt;
  const rated = s ? Object.keys(s.ratings).length : 0;
  useEffect(() => {
    if (running && rated > 0) setGuard({ title: 'Leave this deck?', body: 'Cards you rated are already saved to your mastery.', confirmLabel: 'Leave' });
    return () => setGuard(null);
  }, [running, rated, setGuard]);

  const card = s?.cards[s.idx];
  const flip = () => setS((cur) => ({ ...cur, flipped: !cur.flipped }));
  const rate = (gotIt) => {
    if (!s.flipped) return;
    recordResults([[card.id, gotIt]]);
    setS((cur) => {
      const last = cur.idx === cur.cards.length - 1;
      return { ...cur, ratings: { ...cur.ratings, [card.id]: gotIt }, idx: last ? cur.idx : cur.idx + 1, flipped: false, endedAt: last ? Date.now() : null };
    });
  };
  const finish = () => setS((cur) => ({ ...cur, endedAt: Date.now() }));

  const keyRef = useRef(null);
  keyRef.current = (e) => {
    if (!running || document.querySelector('.modal') || /input|textarea/i.test(e.target.tagName)) return;
    if (e.key === ' ' || e.key === 'Enter') {
      if (e.target.tagName === 'BUTTON') return;
      e.preventDefault();
      flip();
    } else if (s.flipped && (e.key === '1' || e.key === 'ArrowLeft')) rate(false);
    else if (s.flipped && (e.key === '2' || e.key === 'ArrowRight')) rate(true);
  };
  useEffect(() => {
    const h = (e) => keyRef.current?.(e);
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);

  // ── setup ──
  if (!s) {
    const n = count === 'all' ? pool.length : Math.min(count, pool.length);
    return (
      <Page label="Flashcard setup">
        <div className="head">
          <h1>Flashcards</h1>
          <p>The words the questions use, one tier at a time. Each tier builds on the one before.</p>
        </div>
        <div className="tiers" role="group" aria-label="Tier">
          {tiers.map((t) => (
            <button key={t.n} type="button" aria-pressed={tier === t.n} className="tier" onClick={() => setTier(t.n)}>
              <span className="tier-n">{t.n}</span>
              <span className="tier-b">
                <span className="t">{t.name}{t.n === suggested && <span className="pill">Start here</span>}</span>
                <span className="s">{t.blurb}</span>
              </span>
              <span className="tier-r">
                <span className="tally"><b>{t.known}</b>/{t.list.length} known</span>
                <Meter pct={(t.known / t.list.length) * 100} ink label={`${t.name}: ${t.known} of ${t.list.length} known`} />
              </span>
            </button>
          ))}
        </div>
        <p className="faint small" style={{ marginTop: 'var(--sp-2)' }}>A card counts as known once you get it twice in a row.</p>
        <div className="field">
          <span className="field-label">Cards</span>
          <Seg label="Number of cards" value={count} onChange={setCount} options={[20, 50, { value: 'all', label: 'All', n: pool.length }]} />
        </div>
        <div className="form-foot">
          <button className="btn primary lg" onClick={start}>Start {plural(n, 'card')}</button>
        </div>
      </Page>
    );
  }

  const cells = s.cards.map((c, i) => ({
    state: c.id in s.ratings ? (s.ratings[c.id] ? 'good' : 'bad') : 'empty',
    title: `Card ${i + 1} · ${c.term}`,
  }));
  const got = Object.values(s.ratings).filter(Boolean).length;

  // ── done ──
  if (s.endedAt) {
    const learning = s.cards.filter((c) => s.ratings[c.id] === false);
    return (
      <Page label="Deck done">
        <div className="head">
          <Eyebrow>Deck done</Eyebrow>
        </div>
        <div className="score">
          <div className="stat"><div className="v good-text">{got}</div><div className="k">Got it</div></div>
          <div className="stat"><div className="v bad-text">{learning.length}</div><div className="k">Still learning</div></div>
        </div>
        <div className="form-foot" style={{ margin: 'var(--sp-6) 0 var(--sp-7)' }}>
          {learning.length > 0 && <button className="btn primary" onClick={() => begin(shuffle(learning))}>Go again with the {learning.length} still learning</button>}
          <button className={learning.length ? 'tbtn' : 'btn primary'} onClick={() => setS(null)}>New deck</button>
        </div>
        {learning.length > 0 && (
          <section className="sec">
            <Eyebrow>Still learning</Eyebrow>
            <div className="rows" style={{ marginTop: 'var(--sp-3)' }}>
              {learning.map((c) => (
                <div key={c.id} className="small" style={{ padding: 'var(--sp-3) var(--sp-1)', borderBottom: '1px solid var(--line)' }}>
                  <b>{c.term}</b> <span className="muted">{c.definition}</span>
                </div>
              ))}
            </div>
          </section>
        )}
      </Page>
    );
  }

  // ── running ──
  return (
    <Page
      label="Flashcards"
      bar={
        <SessionBar
          title="Flashcards"
          onExit={() => go('home')}
          meta={[`${got}/${rated} got it`, `${s.cards.length - rated} left`]}
          right={<button className="btn" onClick={finish}>Finish</button>}
        />
      }
      side={
        <SessionSide
          title="This deck"
          stat={`${got}/${rated}`}
          statLabel="got it"
          cells={cells}
          current={s.idx}
          legend={[
            { cls: 'good', label: 'Got it' },
            { cls: 'bad', label: 'Still learning' },
            { cls: '', label: 'Not yet' },
          ]}
        />
      }
    >
      <div className="measure">
        <div className="spread qmeta">
          <Eyebrow n={`of ${s.cards.length}`}>Card {s.idx + 1}</Eyebrow>
          <span className="faint small">{domainFor(card.category)?.short || card.category}</span>
        </div>
        <div
          className={`card ${s.flipped ? 'back' : ''}`}
          role="button"
          tabIndex={0}
          onClick={flip}
          aria-label={s.flipped ? 'Answer side. Activate to see the question.' : 'Question side. Activate to flip.'}
        >
          <CardFace card={card} use={usage[card.id]} flipped={s.flipped} key={`${card.id}-${s.flipped}`} />
        </div>
        {s.flipped ? (
          <div className="rate">
            <button className="btn" onClick={() => rate(false)}>Still learning <span className="k hide-sm">1</span></button>
            <button className="btn primary" onClick={() => rate(true)}>Got it <span className="k hide-sm">2</span></button>
          </div>
        ) : (
          <div className="rate one">
            <button className="btn primary" onClick={flip}>Show answer <span className="k hide-sm">Space</span></button>
          </div>
        )}
      </div>
    </Page>
  );
}

function CardFace({ card, use, flipped }) {
  const tier = TIERS.find((t) => t.n === card.tier);
  if (!flipped) {
    return (
      <div className="face">
        <span className="eyebrow">Tier {tier.n} · {tier.name}</span>
        <span className="term">{card.term}</span>
      </div>
    );
  }
  return (
    <div className="face">
      <span className="eyebrow">{card.term}</span>
      {card.full && <span className="full">{card.full}</span>}
      <span className="def">{card.definition}</span>
      {card.builds.length > 0 && <span className="builds"><b>Builds on</b> {card.builds.join(' · ')}</span>}
      {use?.count > 0 && (
        <span className="usage">
          <b>In {plural(use.count, 'question')}</b>
          {use.example && <span className="ex">“{use.example.before}<mark>{use.example.hit}</mark>{use.example.after}”</span>}
        </span>
      )}
    </div>
  );
}
