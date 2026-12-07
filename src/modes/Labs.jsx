import { useState } from 'react';
import Page from '../components/Page.jsx';
import { Eyebrow } from '../components/ui.jsx';
import ScenePlayer from '../labs/ScenePlayer.jsx';
import { ACTIVITIES } from '../labs/index.js';
import { BANDS, MODULES } from '../labs/scenes.js';
import { useNav } from '../nav.jsx';
import { domainFor } from '../lib/bank.js';

const bandOf = (id) => BANDS.find((b) => b.modules.includes(id))?.label;

/** Right rail on a module page: what the exam expects you to know. */
function ExamPoints({ mod }) {
  return (
    <aside className="side" aria-label="Exam points">
      <div className="side-sec">
        <Eyebrow>Exam points</Eyebrow>
        <div className="points">
          {mod.facts.map(([k, v]) => (
            <div key={k}>
              <b>{k}</b>
              <span>{v}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="side-sec">
        <Eyebrow>About</Eyebrow>
        <p className="muted small" style={{ marginTop: 'var(--sp-2)' }}>{mod.about}</p>
      </div>
    </aside>
  );
}

function Module({ id }) {
  const { go } = useNav();
  const mod = MODULES[id];
  const tabs = [{ id: 'how', label: 'How it works' }, ...(ACTIVITIES[id] || [])];
  const [tab, setTab] = useState('how');
  const cur = tabs.find((x) => x.id === tab) || tabs[0];
  return (
    <Page label={mod.title} wide side={<ExamPoints mod={mod} />}>
      <button className="tbtn back" onClick={() => go('labs')}>← Network map</button>
      <Eyebrow n={domainFor(mod.domain)?.short}>{bandOf(id) || 'Tour'}</Eyebrow>
      <h1 style={{ marginTop: 'var(--sp-1h)' }}>{mod.title}</h1>
      {tabs.length > 1 ? (
        <div className="utabs" role="tablist" style={{ marginTop: 'var(--sp-4)' }}>
          {tabs.map((x) => (
            <button key={x.id} role="tab" className="utab" aria-selected={x.id === cur.id} onClick={() => setTab(x.id)}>
              {x.label}
            </button>
          ))}
        </div>
      ) : (
        <div style={{ height: 'var(--sp-5)' }} />
      )}
      <div key={cur.id}>
        {cur.Component ? <cur.Component /> : <ScenePlayer scenes={mod.scenes} />}
      </div>
    </Page>
  );
}

export default function Labs({ view }) {
  const { go } = useNav();
  if (MODULES[view?.lab]) return <Module id={view.lab} />;

  const open = (id) => go({ name: 'labs', lab: id });
  return (
    <Page label="Network map">
      <div className="spread head">
        <h1>The enterprise network</h1>
        <button className="btn primary" onClick={() => open('journey')}>Take the tour</button>
      </div>
      <div className="netmap">
        {BANDS.map((b) => (
          <section className="netband" key={b.id} aria-label={b.label}>
            <h2>{b.label}</h2>
            <div className="netcards">
              {b.modules.map((id) => (
                <button className="netcard" key={id} onClick={() => open(id)}>
                  <span className="t">{MODULES[id].title}</span>
                  <span className="s">{MODULES[id].see}</span>
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
    </Page>
  );
}
