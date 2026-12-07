import React from 'react';
import { IL } from '../lib/model.js';
import { Btn, Icon } from '../components/ui.jsx';
import { PEOPLE, PERSON, CHAIN } from '../lib/journeys.js';
import { useApp } from '../App.jsx';

const LABEL = { today: 'Today', ingest: 'Meter data', flex: 'Flex events', schedule: "Tomorrow's plan", verification: 'Verification', settlements: 'Payments', villages: 'Villages', farmers: 'Farmers', field: 'Field apps' };
const initials = n => n.split(' ').map(s => s[0]).join('').slice(0, 2);

/* The sign-in screen. Four people use the console; each signs in to their own view and gets a guide
   through the screens they use, in order. Farmers never sign in: they get a phone call. */
export default function Welcome() {
  const { signIn, startTour } = useApp();
  const f = IL.feeder;
  return (
    <div className="welcome">
      <header className="wl-top">
        <span className="brand-mark"><Icon name="drop" size={18} /></span>
        <b>Neer-Urja</b><span className="wl-dim">Pilot console · Feeder DU-07 Bhojpura, Dudu block, Rajasthan</span>
      </header>

      <section className="wl-hero">
        <div>
          <h1>Farm pumps that help the grid, inside a water cap.</h1>
          <p>Rajasthan is moving farm pumps to daytime solar power. That helps the grid, but nothing stops cheaper daytime power from drawing down groundwater faster. This console plans when each pump runs, so the DISCOM gets load it can move and each village stays inside a groundwater allowance. Farmers are paid only for water that meter data proves was kept.</p>
        </div>
        <dl className="wl-facts">
          <div><dt>Pumps on the feeder</dt><dd>{f.pumps}</dd></div>
          <div><dt>Members</dt><dd>{f.members}</dd></div>
          <div><dt>Villages</dt><dd>{f.villages}</dd></div>
          <div><dt>Demo day</dt><dd>Tue 21 Jan</dd></div>
        </dl>
      </section>

      <h2 className="wl-h">Who is signing in?</h2>
      <p className="wl-p">Four people use this console. Each sees their own tasks and screens, and a guide that says why each screen matters and who acts next. Prototype: no password needed. You can switch person at any time from the top bar.</p>
      <div className="people">
        {PEOPLE.map(p => (
          <article key={p.id} className={'person p-' + p.id}>
            <div className="ps-h"><span className="ps-av">{initials(p.name)}</span><div><span className="ps-pov">Point of view {p.pov}</span><b>{p.role}</b><small>{p.name} · {p.org}</small></div></div>
            <p>{p.does}</p>
            <ol className="ps-steps" aria-label="Screens in order">{p.steps.map((s, k) => <li key={k}>{LABEL[s.page]}</li>)}</ol>
            <Btn kind="primary" onClick={() => signIn(p.id)}>Sign in as {p.name}<Icon name="arrow" /></Btn>
          </article>
        ))}
        <article className="person farmer">
          <div className="ps-h"><span className="ps-av"><Icon name="phone" size={16} /></span><div><span className="ps-pov">And the farmer</span><b>Member farmer</b><small>Any phone, no app, no login</small></div></div>
          <p>Farmers never use the console. At 19:00 each member gets one Hindi call with tomorrow's pumping time and answers with one key. Power is never cut; saying no only skips that week's water payment.</p>
          <Btn onClick={() => signIn('jalsathi', 'field', 1)}>Hear the call<Icon name="arrow" /></Btn>
        </article>
      </div>

      <h2 className="wl-h">How the work passes between them in one day</h2>
      <ol className="chain">
        {CHAIN.map((c, k) => <li key={k}>
          <span className="ch-n">{k + 1}</span>
          <div><span className="ch-w">{c.when}</span><b>{c.what}</b><button className="link" onClick={() => signIn(c.who, c.page)}>{PERSON[c.who].role} · {LABEL[c.page]}</button></div>
        </li>)}
      </ol>

      <div className="wl-foot">
        <Btn kind="primary" onClick={() => signIn('operator')}><Icon name="play" />Follow the whole day, person by person</Btn>
        <Btn kind="ghost" onClick={startTour}><Icon name="compass" />One-minute tour of the screens</Btn>
        <a className="btn btn-ghost" href="#/how"><Icon name="help" />How it works</a>
        <span className="grow" />
        <span className="wl-dim small">Real data: CGWB block account, NASA POWER weather, RERC rules. Simulated: the feeder, farmers, meter logs and payments.</span>
      </div>
    </div>
  );
}
