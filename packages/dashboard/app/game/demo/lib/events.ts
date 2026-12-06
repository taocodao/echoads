export type EventKind =
  | 'session_start' | 'ad_start' | 'spot_complete' | 'ad_end' | 'cta_view'
  | 'claim' | 'link_open' | 'save_address' | 'join' | 'call' | 'calendar_add'
  | 'spot_replay' | 'wallet_open' | 'seek' | 'pause' | 'resume';

export interface DemoEvent {
  id: string; sessionId: string; ts: number; cut: number;
  adId: string | null; kind: EventKind; props: Record<string, unknown>;
}

export const EVENTS_KEY = 'arenza_demo_events_v1';
const ONCE: EventKind[] = ['ad_start', 'spot_complete', 'ad_end', 'cta_view'];

export function readEvents(): DemoEvent[] {
  if (typeof window === 'undefined') return [];
  try { return JSON.parse(localStorage.getItem(EVENTS_KEY) ?? '[]') as DemoEvent[]; } catch { return []; }
}

export function getSessionId(): string {
  if (typeof window === 'undefined') return 'ssr';
  let id = sessionStorage.getItem('arenza_demo_session');
  if (!id) { id = Math.random().toString(36).slice(2, 10); sessionStorage.setItem('arenza_demo_session', id); }
  return id;
}

export function newSession(): string {
  sessionStorage.removeItem('arenza_demo_session');
  return getSessionId();
}

export function logEvent(kind: EventKind, cut: number, adId: string | null, props: Record<string, unknown> = {}): void {
  if (typeof window === 'undefined') return;
  const sessionId = getSessionId();
  const all = readEvents();
  if (ONCE.includes(kind) && all.some(e => e.sessionId === sessionId && e.kind === kind && e.adId === adId)) return;
  const ev: DemoEvent = { id: Math.random().toString(36).slice(2, 10), sessionId, ts: Date.now(), cut, adId, kind, props };
  all.push(ev);
  try { localStorage.setItem(EVENTS_KEY, JSON.stringify(all.slice(-2000))); } catch { /* quota */ }
  const url = process.env.NEXT_PUBLIC_DEMO_EVENTS_URL;
  if (url && navigator.sendBeacon) navigator.sendBeacon(url, JSON.stringify(ev));
}
