// Loyalty Hub demo engine and run of show. Deterministic, no network, all numbers are sample data.
import { PROGRAM_KEY, TEMPLATES, type ProgramConfig } from '../../lib/programDesigner';

export const MIN_SPEND = 3;
export const COOLDOWN_MIN = 30;
export const FEEDBACK_POINTS = 3;
export const FRIEND_POINTS = 25;
export const WEEKLY_CAP = 2;
export const EXPIRY_RULE = 'Points expire after 12 months with no visit. One reminder goes out 30 days before. Staff corrections never expire or start messages.';

export interface HubTier { name: string; at: number; reward: string }
export interface Program {
  shop: string; check: number; tiers: HubTier[]; starter: number; regularStart: number;
  atRisk: number; lapsed: number; badge: string; offer: string; expiry: string;
  /** Real cost of one point, from the designer cost share. Used for the points outstanding line. */
  costPerPoint: number; custom: boolean; thirdVisitBadge: string; rewardNoun: string;
}

// The sample coffee shop. Matches the coffee template in the designer.
export const SAMPLE: Program = {
  shop: 'Corner Cafe', check: 7,
  tiers: [
    { name: 'Sipper', at: 35, reward: 'a free cookie' },
    { name: 'Local', at: 105, reward: 'a free drink' },
    { name: 'Legend', at: 210, reward: 'a free drink and pastry' },
  ],
  starter: 10, regularStart: 21, atRisk: 21, lapsed: 30,
  badge: 'Halftime Latte', offer: 'Free cookie with any drink during the game', expiry: EXPIRY_RULE,
  costPerPoint: 0.0314, custom: false, thirdVisitBadge: 'Third visit: Local regular badge', rewardNoun: 'cookie',
};

/** The program the owner just designed, when the hub is opened from the designer with ?program=mine. */
export function programFromConfig(c: ProgramConfig): Program {
  const t = TEMPLATES.find(x => x.id === c.templateId);
  const costShare = t?.costShare ?? 0.3;
  const gold = c.tiers[2];
  const menu = (t?.rewards ?? []).reduce((a, r) => a + Math.max(1, Math.round(r.ratio * c.check * 2) / 2), 0);
  const costPerPoint = menu && gold ? (menu * costShare) / gold.at : 0.03;
  const bronze = c.tiers[0];
  return {
    shop: c.merchant, check: c.check, tiers: c.tiers, starter: c.starter,
    regularStart: Math.max(c.starter + 1, Math.round(bronze.at * 0.6)),
    atRisk: c.atRiskDays ?? 21, lapsed: c.lapsedDays ?? 30,
    badge: c.badge?.title ?? 'Game Night Regular', offer: c.offer.text, expiry: c.expiry ?? EXPIRY_RULE,
    costPerPoint, custom: true, thirdVisitBadge: `Third visit: ${c.tiers[0].name} regular badge`,
    rewardNoun: bronze.reward.replace(/^(a|an) (free )?/, ''),
  };
}
export function loadHubProgram(): Program {
  try {
    if (typeof window === 'undefined' || new URLSearchParams(window.location.search).get('program') !== 'mine') return SAMPLE;
    const raw = localStorage.getItem(PROGRAM_KEY);
    if (!raw) return SAMPLE;
    const c = JSON.parse(raw) as ProgramConfig;
    if (c && c.v === 1 && Array.isArray(c.tiers) && c.tiers.length === 3 && c.templateId !== 'default') return programFromConfig(c);
  } catch {}
  return SAMPLE;
}

export type Tab = 'program' | 'members' | 'messages' | 'pass' | 'staff' | 'results';
export type View = 'lock' | 'join' | 'front' | 'back' | 'inbox';
export type Seg = 'New' | 'Regular' | 'VIP' | 'At risk' | 'Lapsed';
export interface Msg { id: string; kind: string; title: string; body: string; channel: 'Wallet push' | 'Text' | 'Email' | 'Pass update'; day: number; quiet?: boolean }
export interface HubState {
  day: number; clock: string; tab: Tab; view: View; who: 'dan' | 'maya';
  points: number; visits: number; lastVisitDay: number; joined: boolean; precredited: boolean;
  seg: Seg; banners: Msg[]; inbox: Msg[]; redeemed: boolean; reuseTried: boolean;
  hours: string; note: string; badge: boolean; consent: boolean; thirdVisit: boolean; feedback: boolean; friend: boolean;
  staff: { receipt: string; amount: number; result: string; log: string[] };
  autos: Record<string, boolean>; timeline: string[];
  sent: { vip: boolean; lapsed: boolean };
  winbackSent: boolean; showResults: boolean;
}

export const initial: HubState = {
  day: 1, clock: 'Day 1, 9:00 AM', tab: 'program', view: 'lock', who: 'maya',
  points: 0, visits: 0, lastVisitDay: 0, joined: false, precredited: false,
  seg: 'New', banners: [], inbox: [], redeemed: false, reuseTried: false,
  hours: 'Mon to Fri 6 AM to 6 PM, Sat 7 AM to 4 PM', note: '', badge: false, consent: false, thirdVisit: false, feedback: false, friend: false,
  staff: { receipt: '', amount: 0, result: '', log: [] },
  autos: { Welcome: false, Progress: false, 'Tier nudge': false, 'Reward redeemed': false, 'Review ask': false, 'Private feedback': false, 'Friend pass': false, Birthday: false, 'Win back': false, 'Expiry reminder': false },
  timeline: [], sent: { vip: false, lapsed: false }, winbackSent: false, showResults: false,
};

export const tierOf = (p: Program, pts: number) => [...p.tiers].reverse().find(t => pts >= t.at)?.name ?? 'Member';
export const nextTier = (p: Program, pts: number) => p.tiers.find(t => pts < t.at);
export const weekOf = (day: number) => Math.floor((day - 1) / 7);
/** Messages that used part of this fan's weekly allowance. Quiet pass updates do not count. */
export const messagesThisWeek = (s: HubState) => s.inbox.filter(m => !m.quiet && weekOf(m.day) === weekOf(s.day)).length;

export function segmentFor(p: Program, daysSinceVisit: number, points: number): Seg {
  if (daysSinceVisit >= p.lapsed) return 'Lapsed';
  if (daysSinceVisit >= p.atRisk) return 'At risk';
  if (points >= p.tiers[2].at * 0.7) return 'VIP';
  return points <= p.starter ? 'New' : 'Regular';
}

// Staff confirmed visit. One point per dollar. Refuses repeat scans inside the cooldown and tiny tickets.
export function confirmVisit(p: Program, s: HubState, amount: number, receipt: string, minutesSinceLast: number): HubState {
  if (minutesSinceLast < COOLDOWN_MIN && s.visits > 0 && minutesSinceLast >= 0) return { ...s, staff: { ...s.staff, result: `Refused: scanned ${minutesSinceLast} minutes ago, wait ${COOLDOWN_MIN}` } };
  if (amount < MIN_SPEND) return { ...s, staff: { ...s.staff, result: `Refused: below the $${MIN_SPEND} minimum` } };
  const earned = Math.floor(amount);
  const points = s.points + earned;
  return {
    ...s, points, visits: s.visits + 1, lastVisitDay: s.day,
    seg: segmentFor(p, 0, points),
    staff: { receipt, amount, result: `Approved: +${earned} points`, log: [`#${receipt}  $${amount.toFixed(2)}  +${earned}`, ...s.staff.log].slice(0, 4) },
  };
}

const push = (s: HubState, m: Msg, inbox = true): HubState => ({ ...s, banners: [m], inbox: inbox ? [m, ...s.inbox] : s.inbox });

export function advanceDays(p: Program, s: HubState, n: number): HubState {
  const day = s.day + n;
  const since = day - s.lastVisitDay;
  const seg = segmentFor(p, since, s.points);
  let out: HubState = { ...s, day, seg };
  if (seg === 'Lapsed' && !s.winbackSent) {
    const body = p.custom
      ? 'Maya, it has been a while. Stop in this week and we have a small thank you waiting. Reply STOP to opt out.'
      : 'Maya, it has been a while. Stop in this week and your next drink is half price. Reply STOP to opt out.';
    out = push({ ...out, winbackSent: true, timeline: [...s.timeline, `Day ${s.lastVisitDay + p.atRisk}: moved to At risk (${p.atRisk} days with no visit)`, `Day ${s.lastVisitDay + p.lapsed}: moved to Lapsed (${p.lapsed} days), win back sent once`] },
      { id: 'wb', kind: 'Win back', title: `We miss you at ${p.shop}`, body, channel: 'Text', day });
  }
  return out;
}

export interface Scene {
  title: string; tab: Tab; view: View; apply: (s: HubState) => HubState;
}

const at = (s: HubState, clock: string): HubState => ({ ...s, clock });

export function buildScenes(p: Program): Scene[] {
  const reward = p.tiers[0].reward;
  const a1 = Math.max(MIN_SPEND, Math.round(p.check * 1.3)), a2 = Math.max(MIN_SPEND, Math.round(p.check * 1.15));
  return [
    { title: 'Your program', tab: 'program', view: 'lock', apply: s => at(s, 'Day 1, 9:00 AM') },
    { title: 'Never start regulars at zero', tab: 'members', view: 'front', apply: s => at({ ...s, who: 'dan', precredited: true, points: p.regularStart, joined: true, seg: 'Regular' }, 'Day 1, 9:10 AM') },
    { title: 'Join in seconds', tab: 'members', view: 'join', apply: s => at({ ...s, who: 'maya', points: 0, joined: false, consent: true, banners: [], inbox: [], seg: 'New', visits: 0 }, 'Day 1, 10:02 AM') },
    { title: 'A welcome that sends itself', tab: 'messages', view: 'lock', apply: s => at(push({ ...s, who: 'maya', joined: true, points: p.starter, autos: { ...s.autos, Welcome: true } },
        { id: 'w', kind: 'Welcome', title: `Welcome to ${p.shop}`, body: `Maya, you are in. Your pass starts with ${p.starter} points. Your ${reward.replace(/^a /, '')} is ${p.tiers[0].at - p.starter} points away.`, channel: 'Wallet push', day: 1 }), 'Day 1, 10:03 AM') },
    { title: 'Staff confirm the visit', tab: 'staff', view: 'front', apply: s => {
        let o = confirmVisit(p, { ...s, day: 1 }, a1, '4471', 999);
        o = { ...o, autos: { ...o.autos, Progress: true } };
        // Progress is a quiet pass update, so welcome and progress do not both use the weekly allowance.
        o = push(o, { id: 'p1', kind: 'Progress', title: `You earned ${a1} points`, body: `You now have ${o.points}. ${Math.max(0, p.tiers[0].at - o.points)} points to ${reward}.`, channel: 'Pass update', day: 1, quiet: true });
        const tried = confirmVisit(p, o, a1, '4472', 6);
        return at({ ...o, staff: { ...o.staff, result: `Approved +${a1}. A second scan 6 minutes later: ${tried.staff.result}` } }, 'Day 1, 10:10 AM'); } },
    { title: 'A nudge before the next tier', tab: 'messages', view: 'lock', apply: s => {
        let o = advanceDays(p, s, 9);
        o = confirmVisit(p, o, a2, '5120', 99999);
        o = { ...o, autos: { ...o.autos, 'Tier nudge': true } };
        return at(push(o, { id: 'n', kind: 'Tier nudge', title: `Almost ${reward}`, body: `You have ${o.points} points. ${Math.max(0, p.tiers[0].at - o.points)} more and your ${reward.replace(/^a (free )?/, '')} is on us.`, channel: 'Wallet push', day: o.day }), 'Day 10, 8:12 AM'); } },
    { title: 'Redeem safely', tab: 'staff', view: 'front', apply: s => {
        let o = confirmVisit(p, { ...s, day: s.day + 1 }, a1, '5302', 99999);
        o = { ...o, points: Math.max(o.points, p.tiers[0].at) };
        o = { ...o, redeemed: true, reuseTried: true, thirdVisit: true, autos: { ...o.autos, 'Reward redeemed': true },
          staff: { ...o.staff, result: `${p.tiers[0].name} reward approved with passcode. Code now used. Reuse of the same screenshot: Already redeemed` } };
        o = { ...o, inbox: [{ id: 'rr', kind: 'Reward redeemed', title: 'Reward redeemed', body: `Enjoy your ${reward.replace(/^a (free )?/, '')}. Your pass now shows the next reward.`, channel: 'Pass update', day: o.day, quiet: true }, ...o.inbox] };
        return at(o, 'Day 11, 8:20 AM'); } },
    { title: 'Ask for a review at the right moment', tab: 'messages', view: 'lock', apply: s => at(push({ ...s, autos: { ...s.autos, 'Review ask': true } },
        { id: 'r', kind: 'Review ask', title: `Enjoy the ${reward.replace(/^a (free )?/, '')}?`, body: 'If you have a minute, a Google review helps a small shop a lot. No reward is tied to it. Reply STOP to opt out.', channel: 'Text', day: s.day }), 'Day 11, 8:40 AM') },
    { title: 'Private feedback, separate from reviews', tab: 'messages', view: 'lock', apply: s => at(push({ ...s, feedback: true, points: s.points + FEEDBACK_POINTS, autos: { ...s.autos, 'Private feedback': true } },
        { id: 'fb', kind: 'Private feedback', title: `Thanks, ${FEEDBACK_POINTS} points added`, body: 'Your note went privately to the owner. It is not posted anywhere.', channel: 'Pass update', day: s.day, quiet: true }), 'Day 12, 9:15 AM') },
    { title: 'Bring a friend', tab: 'members', view: 'lock', apply: s => at(push({ ...s, friend: true, day: s.day + 2, points: s.points + FRIEND_POINTS, autos: { ...s.autos, 'Friend pass': true } },
        { id: 'fr', kind: 'Friend pass', title: `+${FRIEND_POINTS} points`, body: 'Your friend Jordan joined and made a first confirmed purchase. Thank you for sharing.', channel: 'Pass update', day: s.day + 2, quiet: true }), 'Day 14, 12:30 PM') },
    { title: 'A birthday surprise', tab: 'messages', view: 'lock', apply: s => at(push({ ...s, day: s.day + 20, autos: { ...s.autos, Birthday: true } },
        { id: 'b', kind: 'Birthday', title: 'Happy birthday, Maya', body: 'A small treat is waiting at the counter this week. It expires in 7 days.', channel: 'Wallet push', day: s.day + 20 }), 'Day 31, 9:00 AM') },
    { title: 'Win back the ones who drift', tab: 'members', view: 'lock', apply: s => {
        const need = Math.max(0, s.lastVisitDay + p.lapsed - s.day);
        return at({ ...advanceDays(p, s, need), autos: { ...s.autos, 'Win back': true } }, `Day ${s.lastVisitDay + p.lapsed}, 9:00 AM`); } },
    { title: 'The pass is a business card', tab: 'pass', view: 'back', apply: s => at({ ...s, hours: 'Dec 24 6 AM to 1 PM, closed Dec 25', note: 'Pre order holiday beans at the counter.' }, `Day ${s.lastVisitDay + p.lapsed + 1}, 9:20 AM`) },
    { title: 'Message the right group', tab: 'members', view: 'inbox', apply: s => at({ ...s, sent: { vip: true, lapsed: true } }, `Day ${s.lastVisitDay + p.lapsed + 1}, 9:40 AM`) },
    { title: 'Where game night fits', tab: 'pass', view: 'front', apply: s => at({ ...s, badge: true }, 'Fri night, 8:15 PM') },
    { title: 'What the owner sees', tab: 'results', view: 'front', apply: s => at({ ...s, showResults: true }, 'Week 6') },
  ];
}

export function stateAt(i: number, p: Program = SAMPLE): HubState {
  const scenes = buildScenes(p);
  let s = initial;
  for (let k = 0; k <= i; k++) s = { ...scenes[k].apply(s), tab: scenes[k].tab, view: scenes[k].view };
  return s;
}
export const SCENE_COUNT = 16;
/** Audio file number for each scene. The two new scenes use files 14 and 15. */
export const AUDIO_FOR_SCENE = [0, 1, 2, 3, 4, 5, 6, 7, 14, 15, 8, 9, 10, 11, 12, 13];

export const SEG_COUNTS: Record<Seg, number> = { New: 34, Regular: 82, VIP: 21, 'At risk': 27, Lapsed: 36 };
export const SAMPLE_MEMBERS = [
  { name: 'Dan R.', seg: 'Regular' as Seg, pts: 21, note: 'Pre-credited' },
  { name: 'Priya S.', seg: 'VIP' as Seg, pts: 184, note: '31 visits' },
  { name: 'Leo M.', seg: 'At risk' as Seg, pts: 62, note: '24 days since visit' },
  { name: 'Ana T.', seg: 'Lapsed' as Seg, pts: 48, note: '71 days since visit' },
  { name: 'Sam K.', seg: 'New' as Seg, pts: 10, note: 'Joined today' },
];

// Results screen. Every number is illustrative.
export const RESULTS = {
  core: [
    { k: 'Members joined', v: '200' },
    { k: 'New to this merchant (the $3 count)', v: '74' },
    { k: 'Back within 30 days', v: '41%' },
    { k: 'Third visit within 90 days', v: '52%' },
    { k: 'Share of sales from members', v: '23%' },
    { k: 'Rewards redeemed', v: '63' },
    { k: 'Redemption rate', v: '31%' },
    { k: 'Lapsed who returned', v: '9 of 36' },
    { k: 'Review requests sent', v: '58' },
    { k: 'Private feedback received', v: '27' },
    { k: 'Friend passes credited', v: '11' },
    { k: 'Opt out rate', v: '2.5%' },
    { k: 'Messages per member per week', v: '1.2' },
  ],
  baseline: [
    { k: 'Visits a week, week before launch', v: '410' },
    { k: 'Visits a week, week 6', v: '468' },
    { k: 'Visits per customer a month: members', v: '2.4' },
    { k: 'Visits per customer a month: non members', v: '1.7' },
    { k: 'Visits per customer a month: random holdout group', v: '2.0' },
  ],
  tierShare: [0.64, 0.33, 0.03],
};
