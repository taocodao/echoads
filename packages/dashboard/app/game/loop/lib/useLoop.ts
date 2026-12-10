'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import config from '../loop.config.json';
import { initialState, reduce } from './machine';
import { logLoopEvent, newLoopSession } from './events';
import { generateToken } from '../../lib/qrToken';
import type { Action, LoopConfig, LoopState } from './types';

export const cfg = config as unknown as LoopConfig;
const STATE_KEY = 'arenza_loop_state_v1';
const CHANNEL = 'arenza_loop_sync';
const FAN = 'DEMOFAN';

export const makeToken = (merchant: string) => generateToken(FAN, merchant.toUpperCase());

export function useLoop() {
  const [state, setState] = useState<LoopState>(initialState());
  const ref = useRef<LoopState>(state);
  const bc = useRef<BroadcastChannel | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STATE_KEY);
      if (raw) { const s = JSON.parse(raw) as LoopState; ref.current = s; setState(s); }
    } catch { /* ignore */ }
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(CHANNEL);
      bc.current = ch;
      ch.onmessage = (m: MessageEvent) => { ref.current = m.data as LoopState; setState(m.data as LoopState); };
    }
    const onStorage = (e: StorageEvent) => {
      if (e.key === STATE_KEY && e.newValue) { try { const s = JSON.parse(e.newValue) as LoopState; ref.current = s; setState(s); } catch { /* ignore */ } }
    };
    window.addEventListener('storage', onStorage);
    return () => { bc.current?.close(); bc.current = null; window.removeEventListener('storage', onStorage); };
  }, []);

  const dispatch = useCallback((a: Action) => {
    if (a.type === 'reset') newLoopSession();
    const r = reduce(ref.current, a, cfg);
    ref.current = r.state;
    setState(r.state);
    try { localStorage.setItem(STATE_KEY, JSON.stringify(r.state)); } catch { /* quota */ }
    bc.current?.postMessage(r.state);
    r.events.forEach(e => logLoopEvent(e.kind, e.props));
  }, []);

  return { state, dispatch };
}
