import type { Action, LoopConfig, LoopEvent, LoopState, PassOffer, Result } from './types';

export function initialState(): LoopState {
  return {
    phase: 'pregame', joined: false, side: null, clockLine: 'Pre-game', score: [0, 0],
    pickedOffer: null, rejected: [], offers: [], ladderStep: 0, tasksDone: [],
    card: [], questionOpen: false, questionPick: null, branch: null,
    confirms: [], revealed: [], denials: [], attended: 0, townCount: 0, atCounter: false,
  };
}

const dayOf = (s: LoopState): 1 | 2 => (s.phase === 'morning' ? 2 : 1);
export const ladderPct = (s: LoopState, cfg: LoopConfig) => cfg.ladder[Math.min(s.ladderStep, cfg.ladder.length - 1)];
export const confirmedCount = (s: LoopState) => s.confirms.length;
export const lineComplete = (s: LoopState, cfg: LoopConfig) => s.card.length >= cfg.cardLineAt;

function deny(s: LoopState, reason: string, events: LoopEvent[], extra: Record<string, unknown> = {}): Result {
  events.push({ kind: 'cheat_denied', props: { reason, ...extra } });
  return { state: { ...s, denials: [...s.denials, { reason, t: s.denials.length }] }, events };
}

export function reduce(s0: LoopState, a: Action, cfg: LoopConfig): Result {
  const events: LoopEvent[] = [];
  let s: LoopState = { ...s0 };
  switch (a.type) {
    case 'reset':
      return { state: initialState(), events: [] };

    case 'scan_join':
      if (s.joined) return { state: s, events };
      s.joined = true;
      events.push({ kind: 'scan_joined', props: {} });
      return { state: s, events };

    case 'pick_side':
      if (!s.joined) return { state: s, events };
      s.side = a.side;
      events.push({ kind: 'side_picked', props: { side: a.side } });
      return { state: s, events };

    case 'pick_offer': {
      if (s.pickedOffer || !s.joined) return { state: s, events };
      const def = cfg.pickOfThree.find(o => o.id === a.id);
      if (!def) return { state: s, events };
      s.pickedOffer = def.id;
      s.rejected = cfg.pickOfThree.filter(o => o.id !== def.id).map(o => o.id);
      s.offers = [...s.offers, { id: 'pick-' + def.id, merchant: def.merchant, title: def.title, detail: def.detail, tag: 'Your pick', source: 'pick', status: 'claimed', token: a.token, day: 1, shownAt: 0 }];
      events.push({ kind: 'offer_picked', props: { offer: def.id, merchant: def.merchant, ms: a.ms ?? null } });
      events.push({ kind: 'offers_rejected', props: { offers: s.rejected } });
      events.push({ kind: 'pass_saved', props: { offer: 'pick-' + def.id } });
      return { state: s, events };
    }

    case 'fire': {
      const ev = cfg.events[a.kind];
      if (!ev) return { state: s, events };
      if (s.phase === 'pregame' && a.kind !== 'kickoff') return { state: s, events };
      if (s.phase === 'final' || s.phase === 'morning') return { state: s, events };
      if (a.kind === 'kickoff') s.phase = 'live';
      s.clockLine = ev.line;
      s.score = [s.score[0] + ev.score[0], s.score[1] + ev.score[1]];
      if (ev.cell && !s.card.includes(ev.cell)) s.card = [...s.card, ev.cell];
      events.push({ kind: 'trigger_fired', props: { event: a.kind, code: ev.code } });
      if (a.kind === 'question') { s.questionOpen = true; s.questionPick = null; }
      if (ev.offer && s.joined && !s.offers.some(o => o.id === ev.offer!.id)) {
        s.offers = [...s.offers, { id: ev.offer.id, merchant: ev.offer.merchant, title: ev.offer.title, detail: ev.offer.detail, tag: ev.offer.tag ?? 'Moment offer', source: 'moment', status: 'shown', token: a.token ?? '', day: 1, shownAt: s.offers.length }];
        events.push({ kind: 'offer_shown', props: { offer: ev.offer.id, merchant: ev.offer.merchant, trigger: a.kind } });
      }
      return { state: s, events };
    }

    case 'claim_offer': {
      const o = s.offers.find(x => x.id === a.id);
      if (!o || o.status !== 'shown') return { state: s, events };
      s.offers = s.offers.map(x => (x.id === a.id ? { ...x, status: 'claimed' as const } : x));
      events.push({ kind: 'offer_claimed', props: { offer: a.id, merchant: o.merchant } });
      events.push({ kind: 'pass_saved', props: { offer: a.id } });
      return { state: s, events };
    }

    case 'answer_question': {
      if (!s.questionOpen || s.questionPick) return { state: s, events };
      s.questionPick = a.id;
      events.push({ kind: 'question_answered', props: { choice: a.id } });
      return { state: s, events };
    }

    case 'complete_task': {
      const t = cfg.tasks.find(x => x.id === a.id);
      if (!t || s.tasksDone.includes(a.id)) return { state: s, events };
      events.push({ kind: 'task_started', props: { task: a.id } });
      s.tasksDone = [...s.tasksDone, a.id];
      s.ladderStep = Math.min(s.tasksDone.length, cfg.ladder.length - 1);
      events.push({ kind: 'task_completed', props: { task: a.id, answer: a.answer ?? null, pct: cfg.ladder[s.ladderStep] } });
      return { state: s, events };
    }

    case 'final': {
      if (s.phase !== 'live') return { state: s, events };
      s.phase = 'final';
      s.branch = a.branch;
      s.clockLine = a.branch === 'win' ? 'Final whistle. Hawks win.' : 'Final whistle. Bears win.';
      if (!s.card.includes('Final whistle')) s.card = [...s.card, 'Final whistle'];
      const def = a.branch === 'win' ? cfg.morning.win : cfg.morning.loss;
      s.offers = [...s.offers, { id: cfg.morning.id, merchant: cfg.morning.merchant, title: def.title, detail: def.detail, tag: 'Next morning', source: 'morning', status: 'claimed', token: a.token, day: 2, shownAt: s.offers.length }];
      events.push({ kind: 'trigger_fired', props: { event: 'final', branch: a.branch } });
      events.push({ kind: 'offer_armed', props: { offer: cfg.morning.id, branch: a.branch } });
      return { state: s, events };
    }

    case 'go_counter':
      s.atCounter = true;
      return { state: s, events };

    case 'confirm_visit': {
      const o = s.offers.find(x => x.id === a.offerId);
      if (!o || o.status === 'shown') return deny(s, 'no_claim', events, { offer: a.offerId });
      if (a.method === 'pin' && a.pin !== cfg.pin) return deny(s, 'bad_pin', events, { offer: a.offerId });
      if (a.passOk === false) return deny(s, 'bad_pass', events, { offer: a.offerId });
      const day = o.day;
      if (o.status === 'confirmed' || s.confirms.some(c => c.merchant === o.merchant && c.day === day)) {
        return deny(s, 'one_per_merchant', events, { offer: a.offerId, merchant: o.merchant });
      }
      if (day === 2 && s.phase !== 'morning') return deny(s, 'no_claim', events, { offer: a.offerId });
      s.offers = s.offers.map(x => (x.id === a.offerId ? { ...x, status: 'confirmed' as const } : x));
      s.confirms = [...s.confirms, { offerId: a.offerId, merchant: o.merchant, method: a.method, day, t: s.confirms.length }];
      if (!s0.confirms.some(c => c.day === 1) && day === 1) s.attended = cfg.streak.attended + 1;
      s.townCount = s.townCount + 1;
      events.push({ kind: 'visit_confirmed', props: { offer: a.offerId, merchant: o.merchant, method: a.method, device: 'counter-1', day } });
      if (day === 2) events.push({ kind: 'second_visit', props: { merchant: o.merchant } });
      return { state: s, events };
    }

    case 'open_sealed': {
      if (!s.confirms.some(c => c.merchant === a.merchant)) return deny(s, 'reveal_locked', events, { merchant: a.merchant });
      if (s.revealed.includes(a.merchant)) return { state: s, events };
      s.revealed = [...s.revealed, a.merchant];
      events.push({ kind: 'sealed_opened', props: { merchant: a.merchant } });
      return { state: s, events };
    }

    case 'try_cheat': {
      if (a.kind === 'double') {
        const last = s.confirms[s.confirms.length - 1];
        if (!last) return deny(s, 'no_claim', events, { kind: 'double' });
        return deny(s, 'one_per_merchant', events, { kind: 'double', merchant: last.merchant });
      }
      const unconfirmed = s.offers.find(o => o.status !== 'confirmed' && o.day === dayOf(s));
      return deny(s, 'reveal_locked', events, { kind: 'no_visit', merchant: unconfirmed ? unconfirmed.merchant : null });
    }

    case 'open_morning':
      if (s.phase !== 'final') return { state: s, events };
      s.phase = 'morning';
      s.atCounter = false;
      s.clockLine = 'Next morning';
      events.push({ kind: 'morning_opened', props: { offer: cfg.morning.id } });
      return { state: s, events };

    case 'refresh_tokens': {
      let changed = false;
      const offers: PassOffer[] = s.offers.map(o => {
        const t = a.tokens[o.id];
        if (t && t !== o.token) { changed = true; return { ...o, token: t }; }
        return o;
      });
      if (!changed) return { state: s, events };
      s.offers = offers;
      return { state: s, events };
    }
  }
  return { state: s, events };
}

export interface Report { joins: number; shown: number; claimed: number; tasks: number; answers: number; saved: number; confirmed: number; armed: number; denied: number; second: number; billed: number }
export function tally(evs: { kind: string }[]): Report {
  const c = (k: string) => evs.filter(e => e.kind === k).length;
  return {
    joins: c('scan_joined'), shown: c('offer_shown'), claimed: c('offer_claimed'), tasks: c('task_completed'),
    answers: c('question_answered'), saved: c('pass_saved'), confirmed: c('visit_confirmed'), armed: c('offer_armed'),
    denied: c('cheat_denied'), second: c('second_visit'), billed: c('visit_confirmed'),
  };
}

export function townProgress(s: LoopState, cfg: LoopConfig) { return Math.min(cfg.town.start + s.townCount, cfg.town.goal); }
export function stopsDone(s: LoopState, cfg: LoopConfig) { return cfg.loopStops.filter(m => s.confirms.some(c => c.merchant === m)); }
