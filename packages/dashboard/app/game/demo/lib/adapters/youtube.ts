/* eslint-disable @typescript-eslint/no-explicit-any */
import type { DemoConfig, PlayerAdapter, PlayerState } from '../types';
import { cutToSrc, srcToCut } from '../timeline';
import { loadYT } from './yt';

export function createYouTubeAdapter(cfg: DemoConfig): PlayerAdapter {
  const segs = cfg.source.segments;
  const last = segs[segs.length - 1]!;
  let player: any = null;
  let ready = false;
  let lastCut = 0;
  let src = segs[0]!.srcStart;
  let timer: ReturnType<typeof setInterval> | null = null;
  let cb: (s: PlayerState) => void = () => {};
  let ended = false;
  let dead = false;

  function tick() {
    if (!ready) return;
    src = player.getCurrentTime();
    const c = srcToCut(src, segs);
    if (c !== null) lastCut = c;
    if (src < segs[0]!.srcStart - 1) { player.seekTo(segs[0]!.srcStart, true); return; }
    for (let i = 0; i < segs.length - 1; i++) {
      const gapStart = segs[i]!.srcEnd - 0.25;
      if (src >= gapStart && src < segs[i + 1]!.srcStart) { player.seekTo(segs[i + 1]!.srcStart, true); return; }
    }
    if (src >= last.srcEnd - 0.25 && !ended) {
      ended = true; lastCut = cfg.totalCutSec; player.pauseVideo(); cb('ended');
    }
  }

  return {
    async mount(el) {
      const YT = await loadYT();
      if (dead) return;
      const host = document.createElement('div');
      host.style.width = '100%'; host.style.height = '100%';
      el.appendChild(host);
      await new Promise<void>(res => {
        player = new YT.Player(host, {
          width: '100%', height: '100%', videoId: cfg.source.youtubeId,
          playerVars: { playsinline: 1, controls: 0, rel: 0, modestbranding: 1, disablekb: 1, start: segs[0]!.srcStart, origin: window.location.origin },
          events: {
            onReady: () => { ready = true; res(); },
            onStateChange: (e: any) => {
              const m: Record<number, PlayerState> = { 1: 'playing', 2: 'paused', 3: 'buffering' };
              const s = m[e.data as number];
              if (s) cb(s);
            },
            onAutoplayBlocked: () => cb('blocked'),
          },
        });
      });
      if (!dead) timer = setInterval(tick, 250);
    },
    async play() { if (ready) { ended = false; player.playVideo(); } },
    pause() { if (ready) player.pauseVideo(); },
    seekCut(c) {
      const t = Math.max(0, Math.min(c, cfg.totalCutSec - 1));
      lastCut = t; ended = false;
      if (ready) player.seekTo(cutToSrc(t, segs), true);
    },
    getCutTime() { return lastCut; },
    getSrcTime() { return src; },
    setVolume(v) { if (ready) player.setVolume(Math.round(v * 100)); },
    onState(f) { cb = f; },
    destroy() { dead = true; if (timer) clearInterval(timer); try { player?.destroy(); } catch { /* ignore */ } },
  };
}
