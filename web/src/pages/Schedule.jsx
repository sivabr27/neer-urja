import React, { useMemo, useState } from 'react';
import { IL, run, num, pct, FLEX_SEED } from '../lib/model.js';
import { Card, PageHead, Btn, Segmented, Modal, useToast, useStored, Prov, Dl, Pill, Icon } from '../components/ui.jsx';
import { HourChart, Legend } from '../components/charts.jsx';
import Timetable, { buildTimetable } from '../components/Timetable.jsx';
import { useApp } from '../App.jsx';

const SEAS = [['rabi', 'January · rabi'], ['late', 'March · late rabi'], ['summer', 'May · summer']];
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function Schedule() {
  const { role } = useApp();
  const toast = useToast();
  const [season, setSeason] = useState('rabi');
  const [day, setDay] = useState(2);
  const [confirm, setConfirm] = useState(false);
  const [pub, setPub] = useStored('published', null);
  const [flex, setFlex] = useStored('flex', FLEX_SEED);
  const s = run().seasons[season], tt = useMemo(() => buildTimetable(season, day), [season, day]);
  const members = tt.rows.reduce((a, r) => a + r.members, 0);
  const prof = IL.profiles[season] || IL.profiles.rabi;
  const key = season + day, isPub = pub && pub.key === key;
  const peakKW = h => Math.round(prof.neer.slice(7, 10).reduce((a, b) => a + b, 0) / 3);
  const publish = () => { setPub({ key, at: new Date().toLocaleString('en-IN', { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' }), calls: members }); setConfirm(false); const k = flex.filter(x => x.status === 'offered').length; setFlex(flex.map(x => x.status === 'offered' ? { ...x, status: 'scheduled' } : x)); toast(`Plan published. ${members} Hindi calls queued for 19:00${k ? `; ${k} flex offer${k > 1 ? 's' : ''} now scheduled` : ''}.`); };
  return (
    <>
      <PageHead title="Tomorrow's plan" sub="Who pumps when tomorrow. The planner moves member pumps out of the 07–10 peak into spare-solar hours, inside each village's weekly allowance. Non-members keep the DISCOM's blocks."
        src="Hourly plan from the feeder engine on real Dudu weather. Pumps and villages are simulated.">
        {role === 'operator' && (isPub ? <Pill tone="ok"><Icon name="check" size={13} />Published {pub.at}</Pill> : <Btn kind="primary" icon="send" onClick={() => setConfirm(true)}>Publish plan</Btn>)}
      </PageHead>
      <div className="toolbar">
        <Segmented value={season} onChange={v => { setSeason(v); setDay(2); }} options={SEAS} />
        <Segmented value={day} onChange={setDay} options={DAYS.map((d, i) => [i, d])} />
      </div>
      <Card title={`Pumping timetable · ${SEAS.find(x => x[0] === season)[1]}, ${DAYS[day]}`} sub="Click a village to see each member pump. A yellow name means its plan changed most since today; tick to acknowledge." pad={false}>
        <div data-tour="timetable"><Timetable season={season} day={day} /></div>
        <div className="card-b"><Legend items={[[null, 'Member pumps running (darker = more pumps)', 'sw-run'], [null, 'DISCOM block, non-members', 'sw-block'], [null, 'Winter peak 07–10', 'sw-peak'], [null, 'Spare solar 10–15', 'sw-solar']]} /></div>
      </Card>
      <div className="grid-2">
        <Card title="Feeder load with this plan" sub="Average day in the season, kW">
          <HourChart series={[{ name: 'Daytime blocks only', color: '#5b6478', dash: true, values: prof.stagger }, { name: 'With Neer-Urja', color: '#0b6e8a', width: 3, values: prof.neer }]} hline={IL.grid.feederLimitMW * 1000} hlineLabel="feeder limit" height={180} />
        </Card>
        <Card title="Plan summary" action={<Prov k="sim" />}>
          <Dl items={[
            ['Members scheduled', `${members} pumps in ${tt.rows.length} villages`],
            ['Peak-window load (07–10)', `${Math.round(prof.stagger.slice(7, 10).reduce((a, b) => a + b, 0) / 3)} → ${peakKW()} kW`],
            ['Crop water met', pct(s.neer.coverage, 1)],
            ['Members who may override', 'All: power is never cut; an override only forfeits that week’s water payment'],
            ['Calls', `${members} Hindi IVR calls at 19:00 · keys 1 accept, 2 override, 9 Jal Sathi`],
            ['Fallback', 'If the platform fails, pumps follow the published DISCOM blocks'],
          ]} />
        </Card>
      </div>
      <Modal open={confirm} onClose={() => setConfirm(false)} title="Publish tomorrow's schedule?"
        footer={<><Btn kind="ghost" onClick={() => setConfirm(false)}>Cancel</Btn><Btn kind="primary" icon="send" onClick={publish}>Publish</Btn></>}>
        <p>This sends the plan to the DISCOM as the final day-ahead offer, makes any open flex offers firm, and queues <b>{members}</b> Hindi voice calls for 19:00.</p>
        <Dl items={[['Villages', tt.rows.map(r => r.name).join(', ')], ['Non-members', `${tt.nonCount} pumps stay on DISCOM blocks`], ['Checks passed', 'Village allowances, crop service floor, feeder limit']]} />
      </Modal>
    </>
  );
}
