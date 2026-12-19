/**
 * programDesigner.ts: templates, rules engine and cost math for the Arenza
 * Program Designer demo. Deterministic on purpose (no live AI call).
 * The same module is meant to be reused by the real merchant setup later.
 */

export const PROGRAM_KEY = 'arenza_program_v1';
export const PASS_STORE_KEY = 'arenza_local_pass_demo_v3';

export interface ProgramTier { name: string; at: number; reward: string }
export interface ProgramConfig {
  v: 1;
  templateId: string;
  merchant: string;
  check: number;
  tiers: ProgramTier[];
  starter: number;
  bonuses: string[];
  pledge: number | null;
  offer: { biz: string; text: string };
  badge?: { title: string; emoji: string };
  perks?: string[];
  play?: { content: string; interactions: number; window: string };
  /** Optional, set by the designer. Older saved programs do not have them. */
  visitGap?: number;
  atRiskDays?: number;
  lapsedDays?: number;
  expiry?: string;
}

export const DEFAULT_PROGRAM: ProgramConfig = {
  v: 1,
  templateId: 'default',
  merchant: 'Sideline Grill',
  check: 25,
  tiers: [
    { name: 'Bronze', at: 50, reward: 'a free side or drink' },
    { name: 'Silver', at: 150, reward: '10% off for 30 days' },
    { name: 'Gold', at: 300, reward: 'a free entree' },
  ],
  starter: 10,
  bonuses: [],
  pledge: 0.25,
  offer: { biz: 'Rooftop Gardens', text: 'Free appetizer with any entree' },
};

export type BonusKind = 'mult' | 'streak' | 'quest';
export interface BonusDef {
  id: string;
  label: string;
  note: string;
  kind: BonusKind;
  /** mult: multiplier. streak/quest: points awarded. */
  value: number;
  /** mult: share of loyalty spend it applies to. streak: share of fans who hit it. quest: share of orders with the item. */
  reach: number;
}
export interface RewardDef { name: string; ratio: number }
export interface Template {
  id: string;
  name: string;
  icon: string;
  blurb: string;
  defaultName: string;
  check: number;
  costShare: number;
  /** Average checks needed for Bronze, Silver, Gold. Low ticket shops use a longer ladder. */
  ladder: [number, number, number];
  rewards: [RewardDef, RewardDef, RewardDef];
  bonuses: BonusDef[];
  gameNight: { offer: string; badge: string };
  emblem: string;
  /** Typical days between visits for a regular. Estimated, to be tested in the pilot. */
  visitGap: number;
  tierNames: [string, string, string];
  perks: string[];
}

export const TEMPLATES: Template[] = [
  {
    id: 'coffee', name: 'Coffee shop', icon: '☕', blurb: 'Small check, many visits', defaultName: 'Corner Cafe',
    check: 7, costShare: 0.30,
    ladder: [5, 15, 30],
    rewards: [{ name: 'a free cookie', ratio: 3 / 7 }, { name: 'a free drink', ratio: 1 }, { name: 'a free drink and pastry', ratio: 1.7 }],
    bonuses: [
      { id: 'streak', label: 'Morning streak', note: '3 weekday mornings (6 to 9 AM) in a row, +5 points', kind: 'streak', value: 5, reach: 0.25 },
      { id: 'afternoon', label: 'Afternoon 1.5x', note: '1.5x points after 2 PM on Tuesday and Thursday', kind: 'mult', value: 1.5, reach: 0.15 },
    ],
    gameNight: { offer: 'Free cookie with any drink during the game', badge: 'Halftime Latte' }, emblem: '☕',
    visitGap: 7, tierNames: ['Sipper', 'Local', 'Legend'] as [string, string, string],
    perks: ['Skip the line recognition', 'Secret menu access', 'Advance holiday ordering', 'Name on the wall plaque'],
  },
  {
    id: 'pizza', name: 'Pizza place', icon: '🍕', blurb: 'Family orders and game nights', defaultName: 'Mustang Pizza',
    check: 28, costShare: 0.30,
    ladder: [2, 6, 12],
    rewards: [{ name: 'garlic knots', ratio: 5 / 28 }, { name: 'a large appetizer', ratio: 10 / 28 }, { name: 'a medium 1-topping pizza', ratio: 14 / 28 }],
    bonuses: [
      { id: 'bundle', label: 'Family bundle', note: 'Staff taps the bundle button, +20 points', kind: 'quest', value: 20, reach: 0.15 },
      { id: 'tuesday', label: 'Tuesday 1.5x', note: '1.5x points on Tuesdays', kind: 'mult', value: 1.5, reach: 0.15 },
    ],
    gameNight: { offer: 'Free garlic knots with any large pizza tonight', badge: 'Pizza Night Regular' }, emblem: '🍕',
    visitGap: 14, tierNames: ['Slice', 'Half Pie', 'Whole Pie'] as [string, string, string],
    perks: ['Skip the line recognition', 'Secret menu access', 'Advance holiday ordering', 'Name on the wall plaque'],
  },
  {
    id: 'sportsbar', name: 'Sports bar', icon: '🏈', blurb: 'Built for game nights', defaultName: 'Sideline Grill',
    check: 30, costShare: 0.35,
    ladder: [2, 6, 12],
    rewards: [{ name: 'a soft pretzel', ratio: 6 / 30 }, { name: 'a basket of wings', ratio: 12 / 30 }, { name: 'a burger meal', ratio: 16 / 30 }],
    bonuses: [
      { id: 'gamenight', label: 'Game night 1.5x', note: '1.5x points on purchases during a stream', kind: 'mult', value: 1.5, reach: 0.30 },
      { id: 'addon', label: 'Food add-on', note: 'Staff taps the add-on button, +15 points', kind: 'quest', value: 15, reach: 0.30 },
    ],
    gameNight: { offer: 'Free soft pretzel with any entree tonight', badge: 'Game Night Regular' }, emblem: '🏆',
    visitGap: 14, tierNames: ['Rookie', 'Starter', 'All Star'] as [string, string, string],
    perks: ['Priority line recognition', 'Reservation priority', 'Secret menu access', 'Name on the wall plaque'],
  },
  {
    id: 'family', name: 'Family restaurant', icon: '🍽', blurb: 'Bigger checks, slow midweek', defaultName: 'Home Plate Diner',
    check: 35, costShare: 0.33,
    ladder: [2, 6, 12],
    rewards: [{ name: 'a side or soft drink', ratio: 4 / 35 }, { name: 'a shared appetizer', ratio: 10 / 35 }, { name: 'an entree', ratio: 16 / 35 }],
    bonuses: [
      { id: 'wednesday', label: 'Wednesday 2x', note: '2x points on Wednesdays (slow night)', kind: 'mult', value: 2, reach: 0.12 },
      { id: 'dessert', label: 'Dessert add-on', note: 'Staff taps the dessert button, +10 points', kind: 'quest', value: 10, reach: 0.25 },
    ],
    gameNight: { offer: 'Free dessert for the table on school game nights', badge: 'School Night Regular' }, emblem: '🍽',
    visitGap: 14, tierNames: ['Guest', 'Favorite', 'Family'] as [string, string, string],
    perks: ['Reservation priority', 'Secret menu access', 'Advance holiday ordering', 'Name on the wall plaque'],
  },
  {
    id: 'bakery', name: 'Bakery', icon: '🥐', blurb: 'Morning rush, afternoon lull', defaultName: 'Sweet Crumb Bakery',
    check: 10, costShare: 0.30,
    ladder: [5, 15, 30],
    rewards: [{ name: 'a specialty donut', ratio: 0.4 }, { name: 'a coffee and pastry', ratio: 1 }, { name: 'an artisan loaf and a coffee', ratio: 1.6 }],
    bonuses: [
      { id: 'afternoon', label: 'After 2 PM 2x', note: '2x points after 2 PM (moves day-old stock)', kind: 'mult', value: 2, reach: 0.15 },
      { id: 'bundle', label: 'Breakfast bundle', note: 'Staff taps the bundle button, +10 points', kind: 'quest', value: 10, reach: 0.20 },
    ],
    gameNight: { offer: 'Free cookie the morning after a win', badge: 'Morning After' }, emblem: '🥐',
    visitGap: 7, tierNames: ['Crumb', 'Loaf', 'Baker'] as [string, string, string],
    perks: ['Skip the line recognition', 'Secret menu access', 'Advance holiday ordering', 'Name on the wall plaque'],
  },
  {
    id: 'barber', name: 'Barber shop', icon: '💈', blurb: 'Appointments and regulars', defaultName: 'Main Street Barbers',
    check: 30, costShare: 0.30,
    ladder: [2, 6, 12],
    rewards: [{ name: 'a free beard or neck trim', ratio: 8 / 30 }, { name: 'a free hot towel and styling add-on', ratio: 12 / 30 }, { name: 'half off one haircut', ratio: 15 / 30 }],
    bonuses: [
      { id: 'midweek', label: 'Midweek 1.5x', note: '1.5x points Tuesday to Thursday before 2 PM', kind: 'mult', value: 1.5, reach: 0.20 },
      { id: 'product', label: 'Product add-on', note: 'Staff taps the product button, +10 points', kind: 'quest', value: 10, reach: 0.15 },
    ],
    gameNight: { offer: 'Free neck trim with any cut during the game', badge: 'Fresh Cut Regular' }, emblem: '💈',
    visitGap: 28, tierNames: ['Clean Cut', 'Sharp', 'Master'] as [string, string, string],
    perks: ['Preferred chair or stylist', 'Reservation priority', 'Secret menu access', 'Name on the wall plaque'],
  },
];

export const EXPIRY_RULE = 'Points expire after 12 months with no visit. One reminder goes out 30 days before. Staff corrections never expire or start messages.';
export const REAL_COST_NOTE = 'Menu value is what the rewards would sell for. Real cost is what they cost you to make.';

/** Days of no visit before a member is At risk and Lapsed, from how often a regular visits. Estimated until tested. */
export const gapThresholds = (gap: number) => ({ atRisk: Math.round(gap * 3), lapsed: Math.round((gap * 30) / 7 / 5) * 5 || 5 });

export const PERKS = ['Priority line recognition', 'Reservation priority', 'Secret menu access', 'Preferred chair or stylist', 'Advance holiday ordering', 'Name on the wall plaque'];

export const CONTENT_TYPES: { key: string; label: string; prompts: string[]; window: string }[] = [
  { key: 'sports', label: 'Live school sports', prompts: ['First team to score', 'Halftime pick', 'Final margin'], window: 'Same game night or next morning with a purchase' },
  { key: 'cooking', label: 'Cooking show', prompts: ['Guess the next step', 'Ingredient pick'], window: 'Within 48 hours with a purchase' },
  { key: 'news', label: 'Local news', prompts: ['Local trivia', 'Live poll'], window: 'Within 48 hours with a purchase' },
  { key: 'concert', label: 'Concert stream', prompts: ['Setlist pick', 'Encore poll'], window: 'Next midweek slow night with a purchase' },
  { key: 'school', label: 'School event or drama', prompts: ['Cast trivia', 'Applause meter'], window: 'Within 48 hours with a purchase' },
];

export interface Answers {
  name: string;
  check: number;
  costShare: number;
  goal: 'visits' | 'basket' | 'slow' | 'new';
  pledge: boolean;
  gameNight: boolean;
  enabled: Record<string, boolean>;
  perks: string[];
  content: string;
  interactions: number;
  visitGap: number;
}

export const GOALS: { key: Answers['goal']; label: string }[] = [
  { key: 'visits', label: 'More visits' },
  { key: 'basket', label: 'Bigger orders' },
  { key: 'slow', label: 'Slow hours' },
  { key: 'new', label: 'New customers' },
];

export function answersFor(t: Template): Answers {
  const enabled: Record<string, boolean> = {};
  const out: Answers = { name: t.defaultName, check: t.check, costShare: t.costShare, goal: 'visits', pledge: true, gameNight: true, enabled, perks: [t.perks[0]], content: 'sports', interactions: 2, visitGap: t.visitGap };
  // Start with as many bonuses as fit under the 4% aim.
  for (const b of t.bonuses) {
    enabled[b.id] = true;
    if (Math.round(build(t, out).totalShare * 1000) / 10 > 4) enabled[b.id] = false;
  }
  return out;
}

export const STARTER_SHARE = 0.28;
const round5 = (n: number) => Math.max(5, Math.round(n / 5) * 5);
const round50c = (n: number) => Math.round(n * 2) / 2;

export interface BuiltProgram {
  tiers: ProgramTier[];
  starter: number;
  rewardMenu: number[];
  menuTotal: number;
  realCost: number;
  baseShare: number;
  bonusShare: number;
  totalShare: number;
  verdict: 'ok' | 'warn' | 'stop';
  problems: string[];
  bonusLines: { id: string; label: string; extraPct: number }[];
  stopShares: number[];
  ladder: [number, number, number];
}

export function build(t: Template, a: Answers): BuiltProgram {
  const check = Math.max(5, a.check);
  const at = t.ladder.map(k => round5(check * k));
  const rewardMenu = t.rewards.map(r => Math.max(1, round50c(r.ratio * check)));
  const menuTotal = rewardMenu.reduce((x, y) => x + y, 0);
  const realCost = menuTotal * a.costShare;
  // Check every stopping point, not just Gold: cumulative cost through each level over the spend that unlocks it.
  let cum = 0;
  const stopShares = rewardMenu.map((v, i) => { cum += v * a.costShare; return cum / at[i]; });
  const baseShare = Math.max(...stopShares);
  const bonusLines: BuiltProgram['bonusLines'] = [];
  let extraPoints = 0;
  const problems: string[] = [];
  let mults = 0;
  for (const b of t.bonuses) {
    if (!a.enabled[b.id]) continue;
    let ratio = 0;
    if (b.kind === 'mult') { ratio = (b.value - 1) * b.reach; mults++; if (b.value > 2) problems.push(`${b.label}: multipliers are capped at 2x.`); }
    else if (b.kind === 'streak') ratio = (b.value * b.reach) / (3 * check);
    else ratio = (b.value * b.reach) / check;
    extraPoints += ratio;
    bonusLines.push({ id: b.id, label: b.label, extraPct: ratio * baseShare * 100 });
  }
  if (mults > 2) problems.push('At most 2 time multipliers can be live at once.');
  const bonusShare = extraPoints * baseShare;
  const totalShare = baseShare + bonusShare;
  const pct = Math.round(totalShare * 1000) / 10;
  const verdict: BuiltProgram['verdict'] = pct > 5 ? 'stop' : pct > 4 ? 'warn' : 'ok';
  // One starter rule: about 28 percent of Bronze (the research range is 20 to 30 percent), never enough for Bronze on the first purchase.
  const starter = Math.max(1, Math.min(at[0] - 1, Math.round(STARTER_SHARE * at[0])));
  const names = t.tierNames;
  const tiers = t.rewards.map((r, i) => ({ name: names[i], at: at[i], reward: r.name }));
  return { tiers, starter, rewardMenu, menuTotal, realCost, baseShare, bonusShare, totalShare, verdict, problems, bonusLines, stopShares, ladder: t.ladder };
}

/** The "ask the AI to bring it under 4%" step: drop the costliest enabled bonus until it passes. */
export function autoFix(t: Template, a: Answers): Answers {
  const next: Answers = { ...a, enabled: { ...a.enabled } };
  for (let i = 0; i < t.bonuses.length; i++) {
    const b = build(t, next);
    if (Math.round(b.totalShare * 1000) / 10 <= 4 && b.problems.length === 0) break;
    const worst = [...b.bonusLines].sort((x, y) => y.extraPct - x.extraPct)[0];
    if (!worst) break;
    next.enabled[worst.id] = false;
  }
  return next;
}

export interface CaseRow { name: string; share: number; newSales: number; profit: number; rewards: number; fee: number; net: number }
/** Monthly cases. Assumptions: margin on new sales, 3% placeholder fee on loyalty spend, $150 per 3 month season. */
export type PriceMode = 'share' | 'hybrid';
export function cases(monthlySales: number, rewardShare: number, margin = 0.35, feeShare = 0.03, mode: PriceMode = 'share', check = 25): CaseRow[] {
  const defs = [
    { name: 'Low', share: 0.10, up: 0.03 },
    { name: 'Expected', share: 0.25, up: 0.12 },
    { name: 'High', share: 0.40, up: 0.20 },
  ];
  return defs.map(d => {
    const loyalty = monthlySales * d.share;
    const newSales = monthlySales * d.up;
    const profit = newSales * margin;
    const rewards = loyalty * rewardShare;
    // Hybrid: $49 flat plus $3 per new customer (assumes 1.5 purchases per new customer in the month).
    const fee = mode === 'hybrid' ? 49 + 3 * (newSales / Math.max(5, check) / 1.5) : 150 / 3 + loyalty * feeShare;
    return { name: d.name, share: d.share, newSales, profit, rewards, fee, net: profit - rewards - fee };
  });
}

export function toConfig(t: Template, a: Answers, b: BuiltProgram): ProgramConfig {
  const bonuses = t.bonuses.filter(x => a.enabled[x.id]).map(x => x.label);
  const name = a.name.trim() || t.defaultName;
  return {
    v: 1,
    templateId: t.id,
    merchant: name,
    check: Math.max(5, a.check),
    tiers: b.tiers,
    starter: b.starter,
    bonuses,
    pledge: a.pledge ? 0.25 : null,
    offer: { biz: name, text: a.gameNight ? t.gameNight.offer : 'Free side with any entree' },
    badge: { title: t.gameNight.badge, emoji: t.emblem },
    perks: a.perks,
    visitGap: a.visitGap,
    atRiskDays: gapThresholds(a.visitGap).atRisk,
    lapsedDays: gapThresholds(a.visitGap).lapsed,
    expiry: EXPIRY_RULE,
    ...(a.gameNight ? { play: { content: a.content, interactions: a.interactions, window: (CONTENT_TYPES.find(c => c.key === a.content) ?? CONTENT_TYPES[0]).window } } : {}),
  };
}

export interface Guardrail { label: string; ok: boolean; detail: string }
/** Live audit shown to the owner. Rules that no setting can break are shown as always on. */
export function guardrails(t: Template, a: Answers, b: BuiltProgram): Guardrail[] {
  const pct = Math.round(b.totalShare * 1000) / 10;
  const rising = b.tiers[0].at < b.tiers[1].at && b.tiers[1].at < b.tiers[2].at;
  const ratio = b.tiers[2].at / Math.max(5, a.check);
  const lo = t.ladder[2] * 0.75, hi = t.ladder[2] * 1.25;
  const worst = Math.round(Math.max(...b.stopShares) * 1000) / 10;
  return [
    { label: 'Reward cost within the cap', ok: pct <= 5, detail: `${pct.toFixed(1)}% (aim under 4%, hard stop 5%)` },
    { label: 'Steps rise and fit your check', ok: rising && ratio >= lo && ratio <= hi, detail: `${b.tiers.map(x => x.name).join(', ')} at ${t.ladder.join(', ')} average checks` },
    { label: 'Every level is within the cap', ok: worst <= 5, detail: `Costliest level ${worst.toFixed(1)}% of the spend that unlocks it` },
    { label: 'Starter points stay small', ok: b.starter <= 0.3 * b.tiers[0].at + 0.001 && b.starter < b.tiers[0].at, detail: `${b.starter} points, about ${Math.round((b.starter / b.tiers[0].at) * 100)}% of ${b.tiers[0].name} (target 20 to 30%), never enough for ${b.tiers[0].name} on the first purchase` },
    { label: 'Points only from confirmed purchases', ok: true, detail: 'Staff keypad, 1 point per $1' },
    { label: 'No chance, every reward guaranteed', ok: true, detail: 'No draws, wheels or random prizes' },
    { label: 'Play never converts to store points or cash', ok: true, detail: 'Play earns Play Score and badges only' },
    { label: 'Messages capped', ok: true, detail: '2 a week, none from 9 PM to 8 AM, quiet pass updates do not count' },
    { label: 'Expiry stated up front', ok: true, detail: EXPIRY_RULE },
    { label: 'Texts need a ticked consent box', ok: true, detail: 'Unchecked by default, time stamped, opt out honored' },
  ];
}

export function loadProgram(): ProgramConfig {
  try {
    const raw = typeof window !== 'undefined' ? localStorage.getItem(PROGRAM_KEY) : null;
    if (raw) {
      const p = JSON.parse(raw) as ProgramConfig;
      if (p && p.v === 1 && Array.isArray(p.tiers) && p.tiers.length === 3) return p;
    }
  } catch {}
  return DEFAULT_PROGRAM;
}

/** Banned ideas the owner can try. Each returns the allowed version. */
export const BANNED_TRIES = [
  { ask: 'Send daily push alerts, 7 a week', why: 'Fans get at most 2 messages a week from all merchants, and none from 9 PM to 8 AM.', instead: 'One weekly digest and one win-back nudge when it is useful.' },
  { ask: 'Give 50 points for a social share', why: 'Points come only from purchases your staff confirm.', instead: 'A friend pass: 25 points each after the friend\'s first confirmed purchase.' },
  { ask: 'Turn Play Score into $5 off', why: 'Play Score never converts to store points or cash.', instead: 'A Play Score badge with a perk that has no cash value, the same for every fan.' },
  { ask: 'Add a spin wheel for free prizes', why: 'Chance based prizes are not allowed. Every reward must be guaranteed.', instead: 'A guaranteed tier reward at a fixed point level, the same for every fan.' },
  { ask: 'Give store points for winning the game', why: 'Free play never earns store points. Play only earns Play Score and badges.', instead: 'A Play Score badge, plus the same game night offer for every fan who joins the game.' },
  { ask: 'Pay 50 points for a Google review', why: 'Rewarded public reviews are not allowed on review sites. Feedback stays private.', instead: 'Private feedback to you, 3 points, once a week.' },
  { ask: 'Make Gold a $40 reward on a $25 check', why: 'Reward cost would pass the 5% hard limit.', instead: 'A Gold reward of about half the average check, set by the cost meter.' },
];
