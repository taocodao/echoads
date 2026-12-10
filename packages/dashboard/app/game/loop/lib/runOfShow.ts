import type { Action } from './types';
import { makeToken } from './useLoop';

export interface Beat { label: string; delay: number; actions: () => Action[] }

// The same beats drive the director panel and auto-play (?auto=1).
export const BEATS: Beat[] = [
  { label: 'Scan and pick a side', delay: 1200, actions: () => [{ type: 'scan_join' }, { type: 'pick_side', side: 'home' }] },
  { label: 'Pick 1 of 3', delay: 2200, actions: () => [{ type: 'pick_offer', id: 'coffee', token: makeToken('coffee'), ms: 2400 }] },
  { label: 'Kickoff', delay: 1500, actions: () => [{ type: 'fire', kind: 'kickoff' }] },
  { label: 'Touchdown offer', delay: 2200, actions: () => [{ type: 'fire', kind: 'touchdown', token: makeToken('pizza') }, { type: 'claim_offer', id: 'moment-touchdown' }] },
  { label: 'Sack offer', delay: 2200, actions: () => [{ type: 'fire', kind: 'sack', token: makeToken('diner') }, { type: 'claim_offer', id: 'moment-sack' }] },
  { label: 'Sponsor break tasks', delay: 2500, actions: () => [{ type: 'fire', kind: 'break' }, { type: 'complete_task', id: 'spotlight' }, { type: 'complete_task', id: 'quiz', answer: 0 }] },
  { label: 'Timed question', delay: 2200, actions: () => [{ type: 'fire', kind: 'question' }, { type: 'answer_question', id: 'pass' }] },
  { label: 'Timeout offer', delay: 2200, actions: () => [{ type: 'fire', kind: 'timeout', token: makeToken('coffee') }, { type: 'claim_offer', id: 'moment-timeout' }] },
  { label: 'Field goal', delay: 2000, actions: () => [{ type: 'fire', kind: 'fieldgoal' }] },
  { label: 'Final whistle: win', delay: 2200, actions: () => [{ type: 'final', branch: 'win', token: makeToken('coffee') }] },
  { label: 'Go to counter', delay: 1800, actions: () => [{ type: 'go_counter' }] },
  { label: 'Staff confirm visit', delay: 2200, actions: () => [{ type: 'confirm_visit', offerId: 'pick-coffee', method: 'tap' }, { type: 'open_sealed', merchant: 'coffee' }] },
  { label: 'Try to cheat', delay: 2800, actions: () => [{ type: 'try_cheat', kind: 'double' }, { type: 'try_cheat', kind: 'no_visit' }] },
  { label: 'Next morning', delay: 2200, actions: () => [{ type: 'open_morning' }] },
  { label: 'Morning visit', delay: 2500, actions: () => [{ type: 'confirm_visit', offerId: 'morning-coffee', method: 'pin', pin: '1234' }] },
];
