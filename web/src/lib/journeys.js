/* The four people who use the console, in the order the work passes between them.
   Each person's guide walks the screens they use, says why each screen exists, what to do there,
   and what happens next (who receives the output). The last step hands over to the next person. */
import { IL } from './model.js';

const members = IL.feeder.members;

export const PEOPLE = [
  {
    id: 'operator', pov: 1, short: 'operator', name: 'A. Sharma', role: 'Programme operator', org: 'Neer-Urja office, Dudu block',
    does: "Runs the feeder's day: checks the meter data, answers the DISCOM's requests and publishes tomorrow's pumping plan.",
    steps: [
      { page: 'today', title: 'Start of the day',
        why: 'The console is organised around one operating day. The timeline shows where the day is; the tasks say what needs you and why.',
        do: 'Look at the timeline, then your tasks. The first one is three meter readings that were rejected this morning.',
        next: 'Next: the meter data, where every number in the console starts.' },
      { page: 'ingest', title: 'Data comes in',
        why: 'The plan, the proof of saving and every payment run only on readings that pass these checks.',
        do: 'Watch readings arrive from pump loggers and PM-KUSUM monitoring. A red row says why it was rejected. A fixed file can be uploaded as CSV.',
        next: "Clean daily pumping per pump now feeds tomorrow's plan and the verification." },
      { page: 'flex', title: 'The DISCOM asks for help',
        why: "JVVNL wants 200 kW less on this feeder tomorrow, 07–10. The engine has already worked out how much members can really give.",
        do: 'Open FR-118. Read the offer and the reason the rest is refused, then click "Send offer".',
        next: 'The DISCOM sees the offer at once. It turns firm when you publish the plan.' },
      { page: 'schedule', title: "Publish tomorrow's plan",
        why: "The plan tells every member pump when to run tomorrow, inside its village's weekly water allowance.",
        do: 'Click a village to see each pump by hour, then click "Publish plan".',
        next: `The DISCOM gets a firm offer, and ${members} members get a Hindi call at 19:00.` },
    ],
  },
  {
    id: 'discom', pov: 2, short: 'DISCOM', name: 'R. Meena', role: 'DISCOM flexibility cell', org: 'JVVNL, Jaipur',
    does: 'Asks for farm load to move, gets an answer with a reason for every kW refused, and pays a share of the verified gain.',
    steps: [
      { page: 'today', title: "The DISCOM's view",
        why: 'Same console, different tasks: check that this morning\'s cut was delivered, and send tomorrow\'s request before 18:00.',
        do: 'Read the open tasks. Each one opens the page where it gets done.',
        next: 'Next: the requests and the answers that came back.' },
      { page: 'flex', title: 'Ask, and get a reasoned answer',
        why: 'Most programmes say yes and then miss. Neer-Urja offers only what water, tanks, crops and wires allow, and says why it refuses the rest.',
        do: 'Open FR-118 to see the answer, or click "Send a request" to ask for something new.',
        next: 'Each event moves from received to settled. Settled means paid on verified meter data.' },
      { page: 'schedule', title: 'See the firm plan',
        why: 'The published plan shows feeder load by hour, so the DISCOM can see exactly what comes off the morning peak.',
        do: 'Look at "Feeder load with this plan": the blue line against the grey daytime blocks.',
        next: 'After the window passes, delivery is checked on the feeder meter.' },
      { page: 'verification', title: 'Was it delivered?',
        why: "The DISCOM's 30% share of its gain is paid on these same verified numbers, so it needs to trust the method.",
        do: 'Check the accuracy table at the bottom: each test against the standard it must pass.',
        next: 'Next: the village, where the plan becomes a phone call.' },
    ],
  },
  {
    id: 'jalsathi', pov: 3, short: 'Jal Sathi', name: 'Sunita Bairwa', role: 'Jal Sathi (village field worker)', org: 'Bhojpura cluster, about 100 pumps',
    does: 'The village link. Enrols farmers, runs flow tests and follows up overrides. Farmers themselves never log in: they get one call.',
    steps: [
      { page: 'today', title: 'The village link',
        why: 'One Jal Sathi looks after about 100 pumps. Today\'s tasks: a flow test, two farmers who overrode, and the water left in Bhojpura.',
        do: 'Read the tasks, then open the field apps.',
        next: 'Next: what the farmer and the Jal Sathi actually hold in their hands.' },
      { page: 'field', title: "The farmer's call and the field app",
        why: 'Most farmers here use keypad phones. So each member gets one Hindi call at 19:00 and answers with one key. Power is never cut.',
        do: 'On the keypad phone, press the green key to hear the call, then press 1 (accept) or 2 (cannot follow). On the smartphone, open "Flow test".',
        next: "The answer goes back into the plan. A '2' skips that week's water payment and lands on the Jal Sathi's visit list." },
      { page: 'farmers', title: 'Follow up',
        why: 'Every pump on the feeder, members or not: equipment, overrides and what each farmer has been paid.',
        do: 'Filter to members and open a farmer to see their week.',
        next: "Next: how much of the village's water is left this week." },
      { page: 'villages', title: 'Water left this week',
        why: "Each village has a weekly allowance from its own recharge. When it runs low, members hear it on the 19:00 call.",
        do: 'Open Bhojpura to see its allowance and what has been used.',
        next: 'Next: the state, which sets the allowance and pays for water kept.' },
    ],
  },
  {
    id: 'state', pov: 4, short: 'state', name: 'P. Choudhary', role: 'State groundwater department', org: 'GWD Rajasthan',
    does: 'Sets each village\'s water allowance and pays farmers only for water that verification proves was kept.',
    steps: [
      { page: 'today', title: "The state's view",
        why: 'The state is the payer for water. Its tasks: test where the method breaks, review allowances, co-sign the weekly payment.',
        do: 'Read the three tasks.',
        next: 'Next: where the water cap comes from.' },
      { page: 'villages', title: 'Set the cap',
        why: "Allowances come from each village's recharge (the CGWB method) and tighten every year until pumping matches recharge.",
        do: 'Open a village to see how its allowance is worked out.',
        next: 'Next: how a saving is proved before anyone is paid.' },
      { page: 'verification', title: 'Test the proof',
        why: 'Paying for saved water only works if the baseline is right. We show where ours breaks.',
        do: 'Switch "How farmers irrigate" to "Fixed turns every 10–14 days" and watch the accuracy table fail.',
        next: 'Pumps like that are settled on season totals against a control feeder instead.' },
      { page: 'settlements', title: 'Who pays what',
        why: 'The state pays farmers per verified m³ of water kept. The DISCOM pays at least 30% of its own gain into the programme.',
        do: 'Read "Who pays what", then sign the week 9 run. It goes to farmers by DBT.',
        next: 'That is the whole loop: data in, plan, call, proof, payment.' },
    ],
  },
];

export const PERSON = Object.fromEntries(PEOPLE.map(p => [p.id, p]));
export const nextPerson = id => PEOPLE[PEOPLE.findIndex(p => p.id === id) + 1] || null;

/* How the work passes between people in one day. */
export const CHAIN = [
  { when: '06:00', what: 'Meter readings arrive and are checked', who: 'operator', page: 'ingest' },
  { when: '15–18', what: 'The DISCOM asks for load to move; the operator answers with reasons', who: 'discom', page: 'flex' },
  { when: '18:30', what: "The operator publishes tomorrow's plan; the offer turns firm", who: 'operator', page: 'schedule' },
  { when: '19:00', what: 'Each member gets one Hindi call; the Jal Sathi follows up overrides', who: 'jalsathi', page: 'field' },
  { when: 'Weekly', what: 'Meter data proves the saving against a weather baseline', who: 'state', page: 'verification' },
  { when: 'Weekly', what: 'The state pays farmers per m³ kept; the DISCOM pays its 30% share', who: 'state', page: 'settlements' },
];
