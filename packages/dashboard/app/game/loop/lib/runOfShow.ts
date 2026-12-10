import type { Action } from './types';
import { makeToken } from './useLoop';
import narration from './narration.json';

export type Tab = 'play' | 'offers' | 'pass' | 'season';
export interface Beat {
  title: string; text: string; look: 'phone' | 'counter' | 'report'; tab: Tab;
  now: () => Action[]; late?: { ms: number; actions: () => Action[] }[] | undefined;
}

const N = narration as { title: string; text: string; look: 'phone' | 'counter' | 'report' }[];
const b = (i: number, tab: Tab, now: () => Action[], late?: Beat['late']): Beat => ({ ...N[i], tab, now, late });

// The same beats drive the director panel and auto-play (?auto=1). Narration clips are step-NN.mp3.
export const BEATS: Beat[] = [
  b(0, 'play', () => [], [{ ms: 3200, actions: () => [{ type: 'scan_join' }] }]),
  b(1, 'offers', () => [], [{ ms: 3500, actions: () => [{ type: 'pick_side', side: 'home' }] }]),
  b(2, 'offers', () => [], [{ ms: 5000, actions: () => [{ type: 'pick_offer', id: 'coffee', token: makeToken('coffee'), ms: 2400 }] }]),
  b(3, 'play', () => [{ type: 'fire', kind: 'kickoff' }]),
  b(4, 'play', () => [{ type: 'fire', kind: 'touchdown', token: makeToken('pizza') }], [{ ms: 2200, actions: () => [{ type: 'claim_offer', id: 'moment-touchdown' }] }]),
  b(5, 'play', () => [{ type: 'fire', kind: 'sack', token: makeToken('diner') }], [{ ms: 2200, actions: () => [{ type: 'claim_offer', id: 'moment-sack' }] }]),
  b(6, 'offers', () => [{ type: 'fire', kind: 'break' }], [
    { ms: 1800, actions: () => [{ type: 'complete_task', id: 'spotlight' }] },
    { ms: 3600, actions: () => [{ type: 'complete_task', id: 'quiz', answer: 0 }] },
  ]),
  b(7, 'play', () => [{ type: 'fire', kind: 'question' }], [{ ms: 2500, actions: () => [{ type: 'answer_question', id: 'pass' }] }]),
  b(8, 'play', () => [{ type: 'fire', kind: 'timeout', token: makeToken('coffee') }], [{ ms: 2200, actions: () => [{ type: 'claim_offer', id: 'moment-timeout' }] }]),
  b(9, 'play', () => [{ type: 'fire', kind: 'fieldgoal' }]),
  b(10, 'pass', () => [{ type: 'final', branch: 'win', token: makeToken('coffee') }]),
  b(11, 'pass', () => [{ type: 'go_counter' }]),
  b(12, 'pass', () => [{ type: 'confirm_visit', offerId: 'pick-coffee', method: 'tap' }], [{ ms: 2500, actions: () => [{ type: 'open_sealed', merchant: 'coffee' }] }]),
  b(13, 'pass', () => [{ type: 'try_cheat', kind: 'double' }], [{ ms: 2500, actions: () => [{ type: 'try_cheat', kind: 'no_visit' }] }]),
  b(14, 'pass', () => [{ type: 'open_morning' }]),
  b(15, 'pass', () => [{ type: 'confirm_visit', offerId: 'morning-coffee', method: 'pin', pin: '1234' }]),
];

let timers: ReturnType<typeof setTimeout>[] = [];
export function cancelLate() { timers.forEach(clearTimeout); timers = []; }

// Runs a beat: immediate actions now, follow-up actions on a delay so each change is visible.
export function runBeat(i: number, dispatch: (a: Action) => void) {
  cancelLate();
  const beat = BEATS[i];
  beat.now().forEach(dispatch);
  (beat.late ?? []).forEach(l => timers.push(setTimeout(() => l.actions().forEach(dispatch), l.ms)));
}
