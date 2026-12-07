import React from 'react';
import { Btn, Icon } from './ui.jsx';
import { PERSON, nextPerson } from '../lib/journeys.js';

const LABEL = { today: 'Today', ingest: 'Meter data', flex: 'Flex events', schedule: "Tomorrow's plan", verification: 'Verification', settlements: 'Payments', villages: 'Villages & allowances', farmers: 'Farmers', field: 'Field apps' };

/* The guide bar: one person's screens in order. For each: why the screen exists, what to do,
   and what happens next. The last step hands over to the next person in the day. */
export default function Guide({ walk, setWalk, page, go, signIn }) {
  if (!walk) return null;
  const p = PERSON[walk.who]; if (!p) return null;
  const i = Math.min(walk.i, p.steps.length - 1), s = p.steps[i], last = i === p.steps.length - 1, np = nextPerson(p.id);
  const to = k => { setWalk({ who: p.id, i: k }); go(p.steps[k].page); };
  const here = page === s.page;
  return (
    <aside className={'guide g-' + p.id} aria-label={`Guide for the ${p.role}`}>
      <div className="gd-who">
        <span className="gd-pov">Point of view {p.pov} of 4</span>
        <b>{p.role}</b>
        <ol className="gd-dots" aria-label={`Step ${i + 1} of ${p.steps.length}`}>{p.steps.map((x, k) => <li key={k}><button className={k === i ? 'on' : k < i ? 'done' : ''} onClick={() => to(k)} title={LABEL[x.page]} aria-label={`Step ${k + 1}: ${LABEL[x.page]}`} /></li>)}</ol>
      </div>
      {here ? <div className="gd-body">
        <b className="gd-t">{i + 1}. {s.title}</b>
        <p className="gd-why"><span>Why this screen</span>{s.why}</p>
        <p className="gd-do"><span>Do</span>{s.do}</p>
        <p className="gd-next"><span>Then</span>{s.next}</p>
      </div> : <div className="gd-body"><b className="gd-t">You left the guide.</b><p className="gd-why">Step {i + 1} of the {p.short}'s day is on {LABEL[s.page]}.</p></div>}
      <div className="gd-act">
        {!here ? <Btn kind="primary" onClick={() => go(s.page)}>Back to step {i + 1}</Btn> : <>
          {i > 0 && <Btn kind="ghost" onClick={() => to(i - 1)}>Back</Btn>}
          {!last ? <Btn kind="primary" onClick={() => to(i + 1)}>Next: {LABEL[p.steps[i + 1].page]}<Icon name="arrow" /></Btn>
            : np ? <Btn kind="primary" onClick={() => signIn(np.id)}>Hand over to the {np.short}<Icon name="arrow" /></Btn>
              : <Btn kind="primary" onClick={() => { setWalk(null); go('welcome'); }}>Finish<Icon name="check" /></Btn>}
        </>}
        <button className="icon-btn" onClick={() => setWalk(null)} aria-label="Hide the guide" title="Hide the guide (Guide button in the top bar brings it back)"><Icon name="close" /></button>
      </div>
    </aside>
  );
}
