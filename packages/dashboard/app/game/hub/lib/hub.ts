// Loyalty Hub demo engine and run of show. Deterministic, no network, all numbers are sample data.
export const SHOP = 'Corner Cafe';
export const MIN_SPEND = 3;
export const COOLDOWN_MIN = 30;
export const TIERS = [
  { name: 'Bronze', at: 35, reward: 'a free cookie' },
  { name: 'Silver', at: 105, reward: 'a free drink' },
  { name: 'Gold', at: 210, reward: 'a free drink and pastry' },
];
export const STARTER = 10;
export const REGULAR_START = 21; // 60 percent of Bronze

export type Tab = 'program' | 'members' | 'messages' | 'pass' | 'staff' | 'results';
export type View = 'lock' | 'join' | 'front' | 'back' | 'inbox';
export type Seg = 'New' | 'Regular' | 'VIP' | 'At risk' | 'Lapsed';
export interface Msg { id: string; kind: string; title: string; body: string; channel: 'Wallet push' | 'Text' | 'Email' }
export interface HubState {
  day: number; clock: string; tab: Tab; view: View; who: 'dan' | 'maya';
  points: number; visits: number; lastVisitDay: number; joined: boolean; precredited: boolean;
  seg: Seg; banners: Msg[]; inbox: Msg[]; redeemed: boolean; reuseTried: boolean;
  hours: string; note: string; badge: boolean;
  staff: { receipt: string; amount: number; result: string; log: string[] };
  autos: Record<string, boolean>; timeline: string[];
  sent: { vip: boolean; lapsed: boolean };
  winbackSent: boolean; showResults: boolean;
}

export const initial: HubState = {
  day: 1, clock: 'Day 1, 9:00 AM', tab: 'program', view: 'lock', who: 'maya',
  points: 0, visits: 0, lastVisitDay: 0, joined: false, precredited: false,
  seg: 'New', banners: [], inbox: [], redeemed: false, reuseTried: false,
  hours: 'Mon to Fri 6 AM to 6 PM, Sat 7 AM to 4 PM', note: '', badge: false,
  staff: { receipt: '', amount: 0, result: '', log: [] },
  autos: { Welcome: false, Progress: false, 'Tier nudge': false, Birthday: false, 'Win back': false, 'Review ask': false },
  timeline: [], sent: { vip: false, lapsed: false }, winbackSent: false, showResults: false,
};

export const tierOf = (p: number) => [...TIERS].reverse().find(t => p >= t.at)?.name ?? 'Member';
export const nextTier = (p: number) => TIERS.find(t => p < t.at);

export function segmentFor(daysSinceVisit: number, points: number): Seg {
  if (daysSinceVisit >= 30) return 'Lapsed';
  if (daysSinceVisit >= 21) return 'At risk';
  if (points >= 150) return 'VIP';
  return points <= STARTER ? 'New' : 'Regular';
}

// Staff confirmed visit. One point per dollar. Refuses repeat scans inside the cooldown and tiny tickets.
export function confirmVisit(s: HubState, amount: number, receipt: string, minutesSinceLast: number): HubState {
  if (minutesSinceLast < COOLDOWN_MIN && s.visits > 0 && minutesSinceLast >= 0) return { ...s, staff: { ...s.staff, result: `Refused: scanned ${minutesSinceLast} minutes ago, wait ${COOLDOWN_MIN}` } };
  if (amount < MIN_SPEND) return { ...s, staff: { ...s.staff, result: `Refused: below the $${MIN_SPEND} minimum` } };
  const earned = Math.floor(amount);
  const points = s.points + earned;
  return {
    ...s, points, visits: s.visits + 1, lastVisitDay: s.day,
    seg: segmentFor(0, points),
    staff: { receipt, amount, result: `Approved: +${earned} points`, log: [`#${receipt}  $${amount.toFixed(2)}  +${earned}`, ...s.staff.log].slice(0, 4) },
  };
}

const push = (s: HubState, m: Msg, inbox = true): HubState => ({ ...s, banners: [m], inbox: inbox ? [m, ...s.inbox] : s.inbox });

export function advanceDays(s: HubState, n: number): HubState {
  const day = s.day + n;
  const since = day - s.lastVisitDay;
  const seg = segmentFor(since, s.points);
  let out: HubState = { ...s, day, seg };
  if (seg === 'Lapsed' && !s.winbackSent) {
    out = push({ ...out, winbackSent: true, timeline: [...s.timeline, `Day ${s.lastVisitDay + 21}: moved to At risk`, `Day ${s.lastVisitDay + 30}: moved to Lapsed, win back sent once`] },
      { id: 'wb', kind: 'Win back', title: `We miss you at ${SHOP}`, body: 'Maya, it has been a month. Stop in this week and your next drink is half price. Reply STOP to opt out.', channel: 'Text' });
  }
  return out;
}

export interface Scene {
  title: string; tab: Tab; view: View; apply: (s: HubState) => HubState;
}

const at = (s: HubState, clock: string): HubState => ({ ...s, clock });

export const SCENES: Scene[] = [
  { title: 'Your program', tab: 'program', view: 'lock', apply: s => at(s, 'Day 1, 9:00 AM') },
  { title: 'Never start regulars at zero', tab: 'members', view: 'front', apply: s => at({ ...s, who: 'dan', precredited: true, points: REGULAR_START, joined: true, seg: 'Regular' }, 'Day 1, 9:10 AM') },
  { title: 'Join in seconds', tab: 'members', view: 'join', apply: s => at({ ...s, who: 'maya', points: 0, joined: false, banners: [], inbox: [], seg: 'New', visits: 0 }, 'Day 1, 10:02 AM') },
  { title: 'A welcome that sends itself', tab: 'messages', view: 'lock', apply: s => at(push({ ...s, who: 'maya', joined: true, points: STARTER, autos: { ...s.autos, Welcome: true } },
      { id: 'w', kind: 'Welcome', title: `Welcome to ${SHOP}`, body: `Maya, you are in. Your pass starts with ${STARTER} points. Your free cookie is 25 points away.`, channel: 'Wallet push' }), 'Day 1, 10:03 AM') },
  { title: 'Staff confirm the visit', tab: 'staff', view: 'front', apply: s => {
      let o = confirmVisit({ ...s, day: 1 }, 9, '4471', 999);
      o = { ...o, autos: { ...o.autos, Progress: true } };
      o = push(o, { id: 'p1', kind: 'Progress', title: 'You earned 9 points', body: `You now have ${o.points}. ${TIERS[0].at - o.points} points to a free cookie.`, channel: 'Wallet push' });
      const tried = confirmVisit(o, 9, '4472', 6);
      return at({ ...o, staff: { ...o.staff, result: `Approved +9. A second scan 6 minutes later: ${tried.staff.result}` } }, 'Day 1, 10:10 AM'); } },
  { title: 'A nudge before the next tier', tab: 'messages', view: 'lock', apply: s => {
      let o = advanceDays(s, 9);
      o = confirmVisit(o, 8, '5120', 99999);
      o = { ...o, autos: { ...o.autos, 'Tier nudge': true } };
      return at(push(o, { id: 'n', kind: 'Tier nudge', title: 'Almost a free cookie', body: `You have ${o.points} points. ${TIERS[0].at - o.points} more and your cookie is on us.`, channel: 'Wallet push' }), 'Day 10, 8:12 AM'); } },
  { title: 'Redeem safely', tab: 'staff', view: 'front', apply: s => {
      let o = confirmVisit({ ...s, day: s.day + 1 }, 9, '5302', 99999);
      return at({ ...o, redeemed: true, reuseTried: true, staff: { ...o.staff, result: 'Bronze reward approved with passcode. Code now used. Reuse of the same screenshot: Already redeemed' } }, 'Day 11, 8:20 AM'); } },
  { title: 'Ask for a review at the right moment', tab: 'messages', view: 'lock', apply: s => at(push({ ...s, autos: { ...s.autos, 'Review ask': true } },
      { id: 'r', kind: 'Review ask', title: 'Enjoy the cookie?', body: 'If you have a minute, a Google review helps a small shop a lot. No reward is tied to it. Reply STOP to opt out.', channel: 'Text' }), 'Day 11, 8:40 AM') },
  { title: 'A birthday surprise', tab: 'messages', view: 'lock', apply: s => at(push({ ...s, day: s.day + 20, autos: { ...s.autos, Birthday: true } },
      { id: 'b', kind: 'Birthday', title: 'Happy birthday, Maya', body: 'A small treat is waiting at the counter this week. It expires in 7 days.', channel: 'Wallet push' }), 'Day 31, 7:30 AM') },
  { title: 'Win back the ones who drift', tab: 'members', view: 'lock', apply: s => at({ ...advanceDays({ ...s, lastVisitDay: s.lastVisitDay }, 30), autos: { ...s.autos, 'Win back': true } }, 'Day 41, 9:00 AM') },
  { title: 'The pass is a business card', tab: 'pass', view: 'back', apply: s => at({ ...s, hours: 'Dec 24 6 AM to 1 PM, closed Dec 25', note: 'Pre order holiday beans at the counter.' }, 'Day 42, 9:20 AM') },
  { title: 'Message the right group', tab: 'members', view: 'inbox', apply: s => at({ ...s, sent: { vip: true, lapsed: true } }, 'Day 42, 9:40 AM') },
  { title: 'Where game night fits', tab: 'pass', view: 'front', apply: s => at({ ...s, badge: true }, 'Fri night, 8:15 PM') },
  { title: 'What the owner sees', tab: 'results', view: 'front', apply: s => at({ ...s, showResults: true }, 'Week 6') },
];

export function stateAt(i: number): HubState {
  let s = initial;
  for (let k = 0; k <= i; k++) s = { ...SCENES[k].apply(s), tab: SCENES[k].tab, view: SCENES[k].view };
  return s;
}

export const SEG_COUNTS: Record<Seg, number> = { New: 34, Regular: 82, VIP: 21, 'At risk': 27, Lapsed: 36 };
export const SAMPLE_MEMBERS = [
  { name: 'Dan R.', seg: 'Regular' as Seg, pts: 21, note: 'Pre-credited' },
  { name: 'Priya S.', seg: 'VIP' as Seg, pts: 184, note: '31 visits' },
  { name: 'Leo M.', seg: 'At risk' as Seg, pts: 62, note: '24 days since visit' },
  { name: 'Ana T.', seg: 'Lapsed' as Seg, pts: 48, note: '71 days since visit' },
  { name: 'Sam K.', seg: 'New' as Seg, pts: 10, note: 'Joined today' },
];
export const METRICS = [
  { k: 'Members joined', v: '200' }, { k: 'Back within 30 days', v: '41%' },
  { k: 'Rewards redeemed', v: '63' }, { k: 'Lapsed who returned', v: '9 of 36' }, { k: 'Review requests sent', v: '58' },
];
