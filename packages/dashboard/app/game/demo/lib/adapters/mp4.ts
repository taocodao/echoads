import type { PlayerAdapter, PlayerState } from '../types';

export function createMp4Adapter(url: string, poster: string, totalCutSec: number): PlayerAdapter {
  let v: HTMLVideoElement | null = null;
  let cb: (s: PlayerState) => void = () => {};
  return {
    async mount(el) {
      v = document.createElement('video');
      v.src = url; v.poster = poster; v.playsInline = true; v.preload = 'auto';
      v.style.cssText = 'width:100%;height:100%;object-fit:contain;background:#000';
      v.addEventListener('playing', () => cb('playing'));
      v.addEventListener('pause', () => cb(v!.ended ? 'ended' : 'paused'));
      v.addEventListener('waiting', () => cb('buffering'));
      v.addEventListener('ended', () => cb('ended'));
      el.appendChild(v);
    },
    async play() { try { await v?.play(); } catch { cb('blocked'); } },
    pause() { v?.pause(); },
    seekCut(c) { if (v) v.currentTime = Math.max(0, Math.min(c, totalCutSec - 0.5)); },
    getCutTime() { return v?.currentTime ?? 0; },
    getSrcTime() { return v?.currentTime ?? 0; },
    setVolume(x) { if (v) v.volume = x; },
    onState(f) { cb = f; },
    destroy() { v?.pause(); v?.remove(); },
  };
}
