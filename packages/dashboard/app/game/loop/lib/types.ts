export interface Merchant { name: string; short: string; color: string }
export interface OfferDef { id: string; merchant: string; title: string; detail: string; tag?: string }
export interface EventDef { label: string; code: string; cell: string | null; score: number[]; line: string; offer?: OfferDef }
export interface LoopConfig {
  title: string; sampleLabel: string;
  teams: { home: string; away: string };
  merchants: Record<string, Merchant>;
  pickOfThree: OfferDef[];
  ladder: number[];
  tasks: { id: string; kind: 'watch' | 'quiz'; title: string; seconds?: number; question?: string; options?: string[]; answer?: number }[];
  events: Record<string, EventDef>;
  cardCells: string[]; cardLineAt: number;
  question: { prompt: string; options: { id: string; label: string; pct: number }[] };
  morning: { id: string; merchant: string; win: { title: string; detail: string }; loss: { title: string; detail: string } };
  streak: { attended: number; of: number };
  loopStops: string[];
  town: { start: number; goal: number; bonus: string };
  regulars: { name: string; badge: string }[];
  pin: string;
  denials: Record<string, string>;
  sealed: { title: string; reveal: string };
  composer: { goals: string[]; proposals: Record<string, { trigger: string; ladder: string; pick: string }> };
}

export type Phase = 'pregame' | 'live' | 'final' | 'morning';
export type OfferStatus = 'shown' | 'claimed' | 'confirmed';

export interface PassOffer {
  id: string; merchant: string; title: string; detail: string; tag: string;
  source: 'pick' | 'moment' | 'morning';
  status: OfferStatus; token: string; day: 1 | 2; shownAt: number;
}
export interface Confirm { offerId: string; merchant: string; method: 'tap' | 'pin'; day: 1 | 2; t: number }
export interface Denial { reason: string; t: number }

export interface LoopState {
  phase: Phase; joined: boolean; side: 'home' | 'away' | null;
  clockLine: string; score: [number, number];
  pickedOffer: string | null; rejected: string[];
  offers: PassOffer[]; ladderStep: number; tasksDone: string[];
  card: string[]; questionOpen: boolean; questionPick: string | null;
  branch: 'win' | 'loss' | null;
  confirms: Confirm[]; revealed: string[]; denials: Denial[];
  attended: number; townCount: number; atCounter: boolean;
}

export type Action =
  | { type: 'reset' }
  | { type: 'scan_join' }
  | { type: 'pick_side'; side: 'home' | 'away' }
  | { type: 'pick_offer'; id: string; token: string; ms?: number }
  | { type: 'fire'; kind: string; token?: string }
  | { type: 'claim_offer'; id: string }
  | { type: 'answer_question'; id: string }
  | { type: 'complete_task'; id: string; answer?: number }
  | { type: 'final'; branch: 'win' | 'loss'; token: string }
  | { type: 'go_counter' }
  | { type: 'confirm_visit'; offerId: string; method: 'tap' | 'pin'; pin?: string; passOk?: boolean }
  | { type: 'open_sealed'; merchant: string }
  | { type: 'try_cheat'; kind: 'double' | 'no_visit' }
  | { type: 'open_morning' }
  | { type: 'refresh_tokens'; tokens: Record<string, string> };

export interface LoopEvent { kind: string; props: Record<string, unknown> }
export interface Result { state: LoopState; events: LoopEvent[] }
