// Plays one scene from scenes.js: picture, play/scrub bar, step list and caption.
import { useEffect, useRef, useState } from 'react';
import { Seg } from '../components/ui.jsx';
import { PanHint, useKeys } from './kit.jsx';
import { NODE_H, frameSecs, labelSpot, nodeWidth, pointOn } from './playback.js';

const SPEEDS = [0.5, 1, 1.5, 2];
// Long captions hold their step longer.
const stepSecs = (s) => Math.max(4, s.t.split(/\s+/).length * 0.3);
const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const same = (pairs, a, b) => pairs?.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

function Picture({ scene, step, progress }) {
  const at = Object.fromEntries(scene.nodes.map(([id, x, y, label, sub]) => [id, { x, y, w: nodeWidth(label, sub) }]));
  const first = step.p && step.flow?.[0];
  const spot = first && labelSpot(at[first[0]], at[first[1]]);
  const onPath = (step.flow || []).flatMap((path) => path.slice(1).map((b, i) => [path[i], b]));
  // The packet travels during the first 70% of the step, then rests.
  const travel = Math.min(1, progress / 0.7);
  const names = Object.fromEntries(scene.nodes.map(([id, , , label]) => [id, label]));
  const tags = Object.entries(step.tag || {}).map(([id, text]) => ` ${names[id]}: ${text}.`).join('');

  return (
    <svg className="diagram" viewBox="0 0 640 340" role="img" aria-label={`${scene.label}: ${step.k}. ${step.t}${tags}`}>
      {scene.zones?.map(([x, y, w, h, label]) => (
        <g key={label}>
          <rect x={x} y={y} width={w} height={h} className="zone" />
          <text x={x + 8} y={y + 14} className="mono faint" style={{ fontSize: 10 }}>{label}</text>
        </g>
      ))}
      {scene.links.map(([a, b, dash]) => {
        const cut = same(step.cut, a, b);
        const live = !cut && same(onPath, a, b);
        return (
          <line key={`${a}-${b}`} x1={at[a].x} y1={at[a].y} x2={at[b].x} y2={at[b].y}
            className={`wire ${cut ? 'cut' : live ? (step.evil ? 'badpath' : 'live') : 'soft'}`} strokeDasharray={dash && !cut ? '5 5' : undefined} />
        );
      })}
      {scene.nodes.map(([id, x, y, label, sub, kind]) => {
        const bad = step.bad?.includes(id);
        const good = step.good?.includes(id);
        const hot = step.hot?.includes(id);
        const ink = kind === 'infra' && !bad;
        const w = nodeWidth(label, sub);
        const cls = `node ${ink ? 'ink' : ''} ${bad ? 'dead' : good ? 'goodn' : hot ? 'hotn' : ''}`;
        return (
          <g key={id}>
            <rect x={x - w / 2} y={y - NODE_H / 2} width={w} height={NODE_H} rx={kind === 'cloud' ? 19 : 0} className={cls} />
            <text x={x} y={sub ? y - 1 : y + 4.5} textAnchor="middle" className={ink ? 'on-ink' : ''} style={{ fontSize: 12.5, fontWeight: 600 }}>{label}</text>
            {sub && <text x={x} y={y + 13} textAnchor="middle" className={`mono ${ink ? 'on-ink' : 'muted'}`} style={{ fontSize: 9.5 }}>{sub}</text>}
            {step.tag?.[id] && <text x={x} y={y + 34} textAnchor="middle" className="mono halo" style={{ fontSize: 10.5, fontWeight: 700 }}>{step.tag[id]}</text>}
          </g>
        );
      })}
      {step.flow?.map((path, i) => {
        const { x, y } = pointOn(at, path, travel);
        return <rect key={i} x={x - 6} y={y - 6} width={12} height={12} className={`packet ${step.evil ? 'evil' : ''}`} />;
      })}
      {spot && <text x={spot.x} y={spot.y} textAnchor={spot.anchor} className="mono halo" style={{ fontSize: 11, fontWeight: 700 }}>{step.p}</text>}
    </svg>
  );
}

function Player({ scene }) {
  const lengths = scene.steps.map(stepSecs);
  const starts = lengths.map((_, i) => lengths.slice(0, i).reduce((a, b) => a + b, 0));
  const total = starts[starts.length - 1] + lengths[lengths.length - 1];
  const [t, setT] = useState(() => (reducedMotion() ? lengths[0] * 0.8 : 0));
  const [playing, setPlaying] = useState(() => !reducedMotion());
  const [speed, setSpeed] = useState(1);
  const last = useRef(0);
  const stage = useRef(null);

  let i = starts.length - 1;
  while (i > 0 && t < starts[i]) i--;
  const step = scene.steps[i];
  const progress = (t - starts[i]) / lengths[i];

  // Narrow screens pan the picture: follow the packet while it travels (and on jumps), so a swipe stays put once it rests.
  useEffect(() => {
    if (playing && progress > 0.72) return;
    const el = stage.current;
    const packet = el?.querySelector('.packet');
    if (packet && el.scrollWidth > el.clientWidth) el.scrollLeft += packet.getBoundingClientRect().x - el.getBoundingClientRect().x - el.clientWidth / 2;
  }, [t]);
  const jump = (n) => {
    const k = Math.max(0, Math.min(scene.steps.length - 1, n));
    // Paused: show the step finished. Playing: play it from the start.
    setT(starts[k] + (playing ? 0 : lengths[k] * 0.8));
  };

  useKeys((e) => {
    if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); setPlaying((p) => !p); }
    else if (e.key === 'ArrowRight') jump(i + 1);
    else if (e.key === 'ArrowLeft') jump(i - 1);
  });

  return (
    <div>
      <div className="stage diagram-scroll" ref={stage}>
        <Picture scene={scene} step={step} progress={progress} />
      </div>
      <PanHint />
      <div className="playbar">
        <button className="btn playbtn" onClick={() => setPlaying((p) => !p)}>{playing ? 'Pause' : 'Play'}</button>
        <select className="input speed" value={speed} onChange={(e) => setSpeed(Number(e.target.value))} aria-label="Playback speed">
          {SPEEDS.map((s) => <option key={s} value={s}>{s}x</option>)}
        </select>
        <input type="range" className="range" min={0} max={total - 0.01} step={0.05} value={t}
          onChange={(e) => { setPlaying(false); setT(Number(e.target.value)); }} aria-label="Scrub the animation" aria-valuetext={`Step ${i + 1} of ${scene.steps.length}: ${step.k}`} />
        <span className="tally">Step <b>{i + 1}</b>/{scene.steps.length}</span>
      </div>
      <ol className="steps">
        {scene.steps.map((s, k) => (
          <li key={s.k}>
            <button className="stepchip" aria-current={k === i ? 'step' : undefined} onClick={() => jump(k)}>
              <span className="mono">{k + 1}</span>{s.k}
            </button>
          </li>
        ))}
      </ol>
      <div className="follow" aria-live={playing ? 'off' : 'polite'}>
        <div className="follow-k">{step.k}</div>
        <p>{step.t}</p>
      </div>
    </div>
  );
}

export default function ScenePlayer({ scenes }) {
  const [id, setId] = useState(scenes[0].id);
  const scene = scenes.find((s) => s.id === id) || scenes[0];
  return (
    <div>
      {scenes.length > 1 && (
        <div style={{ marginBottom: 'var(--sp-4)' }}>
          <Seg label="Scenario" value={scene.id} onChange={setId} options={scenes.map((s) => ({ value: s.id, label: s.label }))} />
        </div>
      )}
      <Player key={scene.id} scene={scene} />
    </div>
  );
}
