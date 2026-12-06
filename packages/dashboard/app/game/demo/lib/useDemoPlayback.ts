'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { DemoConfig, PlayerAdapter, PlayerState } from './types';
import { adStateAt, type AdState } from './timeline';
import { logEvent } from './events';
import { createMp4Adapter } from './adapters/mp4';
import { createYouTubeAdapter } from './adapters/youtube';

export interface Playback {
  cut: number;
  state: PlayerState;
  ad: AdState;
  mode: 'mp4' | 'youtube';
  ready: boolean;
  started: boolean;
  topRef: (el: HTMLDivElement | null) => void;
  start: () => void;
  toggle: () => void;
  seek: (cut: number, kind?: string) => void;
}

export function useDemoPlayback(cfg: DemoConfig, opts: { forceYt: boolean; startAt: number; muted: boolean; debug: boolean }): Playback {
  const base = process.env.NEXT_PUBLIC_DEMO_ASSET_BASE;
  const mode: 'mp4' | 'youtube' = base && !opts.forceYt ? 'mp4' : 'youtube';
  const adapterRef = useRef<PlayerAdapter | null>(null);
  const [host, setHost] = useState<HTMLDivElement | null>(null);
  const [cut, setCut] = useState(0);
  const [state, setState] = useState<PlayerState>('paused');
  const [ready, setReady] = useState(false);
  const [started, setStarted] = useState(false);
  const prevAd = useRef<string | null>(null);
  const prevPhase = useRef<string>('before');
  const stateRef = useRef<PlayerState>('paused');
  const cutRef = useRef(0);

  useEffect(() => {
    if (!host) return;
    const a = mode === 'mp4'
      ? createMp4Adapter(`${base}/${cfg.assets.game}`, `${base}/${cfg.assets.gamePoster}`, cfg.totalCutSec)
      : createYouTubeAdapter(cfg);
    adapterRef.current = a;
    a.onState(s => { stateRef.current = s; setState(s); });
    let dead = false;
    a.mount(host).then(() => {
      if (dead) return;
      setReady(true);
      if (opts.startAt > 0) a.seekCut(opts.startAt);
    });
    const loop = setInterval(() => {
      const c = a.getCutTime();
      cutRef.current = c;
      setCut(c);
    }, 200);
    return () => { dead = true; clearInterval(loop); a.destroy(); adapterRef.current = null; setReady(false); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [host, mode]);

  const ad = adStateAt(cut, cfg.ads, cfg.totalCutSec);

  // ducking and events
  useEffect(() => {
    const a = adapterRef.current;
    if (a && ready) a.setVolume(opts.muted ? 0 : ad.phase === 'spot' ? 0.15 : 1);
    const id = ad.ad?.id ?? null;
    if (id !== prevAd.current) {
      if (prevAd.current) logEvent('ad_end', cut, prevAd.current);
      if (id && state === 'playing') logEvent('ad_start', cut, id);
      prevAd.current = id;
    }
    if (prevPhase.current === 'spot' && ad.phase === 'hold' && id && state === 'playing') logEvent('spot_complete', cut, id);
    prevPhase.current = ad.phase;
  });

  useEffect(() => {
    const id = ad.ad?.id;
    if (!id || state !== 'playing') return;
    const t = setTimeout(() => logEvent('cta_view', cutRef.current, id), 1000);
    return () => clearTimeout(t);
  }, [ad.ad?.id, state]);

  const start = useCallback(() => {
    setStarted(true);
    void adapterRef.current?.play();
    logEvent('session_start', cutRef.current, null, { mode });
  }, [mode]);

  const toggle = useCallback(() => {
    const a = adapterRef.current; if (!a) return;
    if (stateRef.current === 'playing') { a.pause(); logEvent('pause', cutRef.current, prevAd.current); }
    else { setStarted(true); void a.play(); logEvent('resume', cutRef.current, prevAd.current); }
  }, []);

  const seek = useCallback((c: number, kind = 'seek') => {
    adapterRef.current?.seekCut(c);
    cutRef.current = c; setCut(c);
    logEvent(kind === 'replay' ? 'spot_replay' : 'seek', c, prevAd.current);
  }, []);

  useEffect(() => {
    if (!opts.debug) return;
    (window as unknown as Record<string, unknown>).__demo = {
      seek: (c: number) => seek(c), state: () => ({ cut: cutRef.current, state: stateRef.current }),
    };
  }, [opts.debug, seek]);

  return { cut, state, ad, mode, ready, started, topRef: setHost, start, toggle, seek };
}
