// Run with: node packages/dashboard/app/game/loop/lib/machine.test.mjs
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const ts = require('typescript');
const src = readFileSync(path.join(here, 'machine.ts'), 'utf8');
const js = ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
const mod = { exports: {} };
new Function('module', 'exports', js)(mod, mod.exports);
const { initialState, reduce, tally, ladderPct, townProgress, stopsDone } = mod.exports;
const cfg = JSON.parse(readFileSync(path.join(here, '..', 'loop.config.json'), 'utf8'));

function run(actions, start = initialState()) {
  let s = start; const events = [];
  for (const a of actions) { const r = reduce(s, a, cfg); s = r.state; events.push(...r.events); }
  return { s, events };
}
const join = [{ type: 'scan_join' }, { type: 'pick_side', side: 'home' }, { type: 'pick_offer', id: 'coffee', token: 'T1' }];
const live = [...join, { type: 'fire', kind: 'kickoff' }];

test('join, side and Pick 1 of 3 write events and save the pick to the pass', () => {
  const { s, events } = run(join);
  assert.equal(s.joined, true);
  assert.equal(s.side, 'home');
  assert.equal(s.pickedOffer, 'coffee');
  assert.deepEqual(s.rejected.sort(), ['pizza', 'wings']);
  assert.deepEqual(events.map(e => e.kind), ['scan_joined', 'side_picked', 'offer_picked', 'offers_rejected', 'pass_saved']);
  assert.equal(s.offers[0].status, 'claimed');
});

test('pick is allowed once only', () => {
  const { s } = run([...join, { type: 'pick_offer', id: 'pizza', token: 'T2' }]);
  assert.equal(s.pickedOffer, 'coffee');
  assert.equal(s.offers.length, 1);
});

test('moment offers fire on events, and are only saved after a claim', () => {
  const { s, events } = run([...live, { type: 'fire', kind: 'sack', token: 'T2' }]);
  const o = s.offers.find(x => x.id === 'moment-sack');
  assert.equal(o.status, 'shown');
  assert.ok(events.some(e => e.kind === 'offer_shown'));
  const r = run([{ type: 'claim_offer', id: 'moment-sack' }], s);
  assert.equal(r.s.offers.find(x => x.id === 'moment-sack').status, 'claimed');
  assert.ok(r.events.some(e => e.kind === 'offer_claimed'));
});

test('no moment offer before the fan has joined', () => {
  const { s } = run([{ type: 'fire', kind: 'kickoff' }, { type: 'fire', kind: 'touchdown', token: 'x' }]);
  assert.equal(s.offers.length, 0);
});

test('boost ladder climbs 10, 15, 20 and stops at 20', () => {
  let { s } = run(live);
  assert.equal(ladderPct(s, cfg), 10);
  s = run([{ type: 'complete_task', id: 'spotlight' }], s).s;
  assert.equal(ladderPct(s, cfg), 15);
  s = run([{ type: 'complete_task', id: 'quiz', answer: 0 }], s).s;
  assert.equal(ladderPct(s, cfg), 20);
  s = run([{ type: 'complete_task', id: 'quiz', answer: 0 }, { type: 'complete_task', id: 'spotlight' }], s).s;
  assert.equal(ladderPct(s, cfg), 20);
  assert.equal(s.tasksDone.length, 2);
});

test('a visit counts only after the counter confirms it', () => {
  const r = run([...live, { type: 'confirm_visit', offerId: 'pick-coffee', method: 'tap' }]);
  assert.equal(tally(r.events).confirmed, 1);
  assert.equal(r.s.offers[0].status, 'confirmed');
  const noClaim = run([...live, { type: 'fire', kind: 'sack', token: 'x' }, { type: 'confirm_visit', offerId: 'moment-sack', method: 'tap' }]);
  assert.equal(tally(noClaim.events).confirmed, 0);
  assert.equal(tally(noClaim.events).denied, 1);
});

test('claims, saves and tasks never count as visits', () => {
  const r = run([...live, { type: 'fire', kind: 'sack', token: 'x' }, { type: 'claim_offer', id: 'moment-sack' }, { type: 'complete_task', id: 'spotlight' }]);
  assert.equal(tally(r.events).confirmed, 0);
});

test('one confirm per merchant per game', () => {
  const base = [...live, { type: 'fire', kind: 'timeout', token: 'x' }, { type: 'claim_offer', id: 'moment-timeout' }, { type: 'confirm_visit', offerId: 'pick-coffee', method: 'tap' }];
  const r = run([...base, { type: 'confirm_visit', offerId: 'moment-timeout', method: 'tap' }]);
  assert.equal(tally(r.events).confirmed, 1);
  assert.equal(r.s.denials.at(-1).reason, 'one_per_merchant');
});

test('PIN must match, wrong PIN is denied', () => {
  const bad = run([...live, { type: 'confirm_visit', offerId: 'pick-coffee', method: 'pin', pin: '0000' }]);
  assert.equal(tally(bad.events).confirmed, 0);
  assert.equal(bad.s.denials.at(-1).reason, 'bad_pin');
  const ok = run([...live, { type: 'confirm_visit', offerId: 'pick-coffee', method: 'pin', pin: cfg.pin }]);
  assert.equal(tally(ok.events).confirmed, 1);
});

test('failed pass check is denied', () => {
  const r = run([...live, { type: 'confirm_visit', offerId: 'pick-coffee', method: 'tap', passOk: false }]);
  assert.equal(tally(r.events).confirmed, 0);
  assert.equal(r.s.denials.at(-1).reason, 'bad_pass');
});

test('sealed card stays closed until a confirm, then opens', () => {
  let r = run([...live, { type: 'open_sealed', merchant: 'coffee' }]);
  assert.equal(r.s.revealed.length, 0);
  assert.equal(r.s.denials.at(-1).reason, 'reveal_locked');
  r = run([{ type: 'confirm_visit', offerId: 'pick-coffee', method: 'tap' }, { type: 'open_sealed', merchant: 'coffee' }], r.s);
  assert.deepEqual(r.s.revealed, ['coffee']);
});

test('try to cheat: both attempts are denied and never change the billed count', () => {
  const base = run([...live, { type: 'confirm_visit', offerId: 'pick-coffee', method: 'tap' }]);
  const before = tally(base.events).billed;
  const r = run([{ type: 'try_cheat', kind: 'double' }, { type: 'try_cheat', kind: 'no_visit' }], base.s);
  assert.equal(tally(r.events).denied, 2);
  assert.equal(tally(r.events).billed, 0);
  assert.equal(before, 1);
  assert.equal(r.s.confirms.length, 1);
});

test('final arms the same next-morning offer on both branches', () => {
  const win = run([...live, { type: 'final', branch: 'win', token: 'M' }]).s.offers.find(o => o.id === 'morning-coffee');
  const loss = run([...live, { type: 'final', branch: 'loss', token: 'M' }]).s.offers.find(o => o.id === 'morning-coffee');
  assert.equal(win.detail, loss.detail);
  assert.equal(win.merchant, loss.merchant);
  assert.equal(win.status, 'claimed');
  assert.notEqual(win.title, loss.title);
});

test('morning visit is a second visit and is allowed after a game-night confirm at the same merchant', () => {
  const r = run([...live, { type: 'confirm_visit', offerId: 'pick-coffee', method: 'tap' }, { type: 'final', branch: 'win', token: 'M' },
    { type: 'confirm_visit', offerId: 'morning-coffee', method: 'tap' }]);
  assert.equal(tally(r.events).confirmed, 1, 'morning offer cannot be confirmed before the morning');
  const m = run([{ type: 'open_morning' }, { type: 'confirm_visit', offerId: 'morning-coffee', method: 'tap' }], r.s);
  assert.equal(tally(m.events).confirmed, 1);
  assert.equal(tally(m.events).second, 1);
  assert.equal(m.s.confirms.length, 2);
});

test('streak and town meter move only on confirmed visits', () => {
  const before = run(live).s;
  assert.equal(before.attended, 0);
  assert.equal(townProgress(before, cfg), cfg.town.start);
  const after = run([{ type: 'confirm_visit', offerId: 'pick-coffee', method: 'tap' }], before).s;
  assert.equal(after.attended, cfg.streak.attended + 1);
  assert.equal(townProgress(after, cfg), cfg.town.start + 1);
  assert.deepEqual(stopsDone(after, cfg), ['coffee']);
});

test('billing line always equals visit_confirmed events', () => {
  const r = run([...live, { type: 'fire', kind: 'touchdown', token: 'x' }, { type: 'claim_offer', id: 'moment-touchdown' },
    { type: 'confirm_visit', offerId: 'pick-coffee', method: 'tap' }, { type: 'confirm_visit', offerId: 'moment-touchdown', method: 'pin', pin: cfg.pin },
    { type: 'try_cheat', kind: 'double' }]);
  const t = tally(r.events);
  assert.equal(t.billed, t.confirmed);
  assert.equal(t.billed, r.s.confirms.length);
  assert.equal(t.billed, 2);
});

test('game card marks cells from events and reset clears everything', () => {
  const r = run([...live, { type: 'fire', kind: 'touchdown', token: 'x' }, { type: 'fire', kind: 'sack', token: 'x' }, { type: 'fire', kind: 'sack', token: 'x' }]);
  assert.deepEqual(r.s.card, ['Touchdown', 'Sack']);
  assert.equal(run([{ type: 'reset' }], r.s).s.card.length, 0);
});

test('config has no betting, token or auction words', () => {
  const raw = readFileSync(path.join(here, '..', 'loop.config.json'), 'utf8').toLowerCase();
  for (const w of ['bet', 'odds', 'draftkings', 'cashing', 'azt', 'base l2', 'cpm', 'blockchain', 'points', '\u2014', '\u2013']) {
    if (w === 'bet') { assert.ok(!/\bbet(s|ting)?\b/.test(raw), 'bet'); continue; }
    assert.ok(!raw.includes(w), w);
  }
});
