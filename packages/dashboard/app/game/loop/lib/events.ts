export interface LoopLogEvent { id: string; sessionId: string; ts: number; kind: string; props: Record<string, unknown> }

export const LOOP_EVENTS_KEY = 'arenza_loop_events_v1';

export function readLoopEvents(): LoopLogEvent[] {
  if (typeof window === 'undefined') return [];
  try { return JSON.parse(localStorage.getItem(LOOP_EVENTS_KEY) ?? '[]') as LoopLogEvent[]; } catch { return []; }
}

export function loopSessionId(): string {
  if (typeof window === 'undefined') return 'ssr';
  let id = sessionStorage.getItem('arenza_loop_session');
  if (!id) { id = Math.random().toString(36).slice(2, 10); sessionStorage.setItem('arenza_loop_session', id); }
  return id;
}

export function newLoopSession(): string {
  if (typeof window === 'undefined') return 'ssr';
  const id = Math.random().toString(36).slice(2, 10);
  sessionStorage.setItem('arenza_loop_session', id);
  return id;
}

export function logLoopEvent(kind: string, props: Record<string, unknown> = {}): void {
  if (typeof window === 'undefined') return;
  const ev: LoopLogEvent = { id: Math.random().toString(36).slice(2, 10), sessionId: loopSessionId(), ts: Date.now(), kind, props };
  const all = readLoopEvents();
  all.push(ev);
  try { localStorage.setItem(LOOP_EVENTS_KEY, JSON.stringify(all.slice(-2000))); } catch { /* quota */ }
  const url = process.env.NEXT_PUBLIC_DEMO_EVENTS_URL;
  if (url && navigator.sendBeacon) navigator.sendBeacon(url, JSON.stringify(ev));
}

export function clearLoopEvents(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(LOOP_EVENTS_KEY);
}
