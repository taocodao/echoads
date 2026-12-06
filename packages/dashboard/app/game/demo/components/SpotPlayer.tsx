'use client';
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useRef } from 'react';
import type { DemoAd } from '../lib/types';
import { loadYT } from '../lib/adapters/yt';

interface Props {
  ad: DemoAd | null; active: boolean; intoSpot: number; playing: boolean;
  mode: 'mp4' | 'youtube'; youtubeId: string; base: string | undefined;
}

/** Bottom window spot. Plays the ad clip only while the ad's spot phase is active. */
export function SpotPlayer({ ad, active, intoSpot, playing, mode, youtubeId, base }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const player = useRef<any>(null);
  const video = useRef<HTMLVideoElement>(null);
  const ready = useRef(false);
  const loadedId = useRef<string | null>(null);
  const into = useRef(intoSpot);
  into.current = intoSpot;

  useEffect(() => {
    if (mode !== 'youtube' || !host.current) return;
    let dead = false;
    const el = document.createElement('div');
    el.style.cssText = 'width:100%;height:100%';
    host.current.appendChild(el);
    loadYT().then(YT => {
      if (dead) return;
      player.current = new YT.Player(el, {
        width: '100%', height: '100%',
        playerVars: { playsinline: 1, controls: 0, rel: 0, modestbranding: 1, disablekb: 1, origin: window.location.origin },
        events: { onReady: () => { ready.current = true; } },
      });
    });
    return () => { dead = true; try { player.current?.destroy(); } catch { /* ignore */ } ready.current = false; };
  }, [mode]);

  // load and play or pause
  useEffect(() => {
    if (!ad) return;
    const [s, e] = ad.spot.source.primary;
    if (mode === 'youtube') {
      const p = player.current;
      if (!p || !ready.current) return;
      if (active) {
        if (loadedId.current !== ad.id) {
          loadedId.current = ad.id;
          p.loadVideoById({ videoId: youtubeId, startSeconds: Math.min(s + into.current, e - 0.5), endSeconds: e });
        }
        p.setVolume(100);
        if (playing) p.playVideo(); else p.pauseVideo();
      } else { loadedId.current = null; try { p.pauseVideo(); } catch { /* ignore */ } }
    } else if (video.current) {
      const v = video.current;
      if (active) {
        if (loadedId.current !== ad.id) { loadedId.current = ad.id; v.currentTime = into.current; }
        v.muted = false;
        if (playing) void v.play().catch(() => {}); else v.pause();
      } else { loadedId.current = null; v.pause(); }
    }
  }, [ad, active, playing, mode, youtubeId]);

  // drift correction
  useEffect(() => {
    if (!active || !playing || !ad) return;
    const [s, e] = ad.spot.source.primary;
    const t = setInterval(() => {
      const want = into.current;
      if (mode === 'youtube' && ready.current && player.current?.getCurrentTime) {
        const cur = player.current.getCurrentTime() - s;
        if (want < e - s - 0.5 && Math.abs(cur - want) > 0.75 && loadedId.current === ad.id) player.current.seekTo(s + want, true);
      } else if (video.current && Math.abs(video.current.currentTime - want) > 0.75) video.current.currentTime = want;
    }, 500);
    return () => clearInterval(t);
  }, [active, playing, ad, mode]);

  return (
    <div style={{ position: 'absolute', inset: 0, opacity: active ? 1 : 0, pointerEvents: 'none', background: '#000' }}>
      {mode === 'youtube'
        ? <div ref={host} style={{ width: '100%', height: '100%' }} />
        : ad && <video ref={video} src={`${base}/${ad.spot.file}`} poster={`${base}/${ad.spot.poster}`} playsInline preload="auto" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />}
    </div>
  );
}
