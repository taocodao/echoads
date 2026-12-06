import type { DemoAd, Segment } from './types';

export function cutToSrc(cut: number, segs: Segment[]): number {
  const last = segs[segs.length - 1]!;
  const seg = [...segs].reverse().find(s => cut >= s.cutStart) ?? segs[0]!;
  const t = seg.srcStart + (cut - seg.cutStart);
  return Math.min(t, last.srcEnd);
}

/** Returns null when the source time is inside a removed break. */
export function srcToCut(src: number, segs: Segment[]): number | null {
  const seg = segs.find(s => src >= s.srcStart && src < s.srcEnd);
  return seg ? seg.cutStart + (src - seg.srcStart) : null;
}

export type AdPhase = 'before' | 'spot' | 'hold';

export interface AdState {
  ad: DemoAd | null;
  phase: AdPhase;
  intoSpot: number;
  nextStart: number;
}

export function adStateAt(cut: number, ads: DemoAd[], total: number): AdState {
  const sorted = [...ads].sort((a, b) => a.startCut - b.startCut);
  let current: DemoAd | null = null;
  for (const ad of sorted) { if (cut >= ad.startCut) current = ad; }
  if (current === null) {
    return { ad: null, phase: 'before', intoSpot: 0, nextStart: sorted.length ? sorted[0]!.startCut : total };
  }
  const idx = sorted.indexOf(current);
  const nextStart = idx + 1 < sorted.length ? sorted[idx + 1]!.startCut : total;
  const into = cut - current.startCut;
  const phase: AdPhase = into < current.spot.durationSec ? 'spot' : 'hold';
  return { ad: current, phase, intoSpot: into, nextStart };
}

export function fmtClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
