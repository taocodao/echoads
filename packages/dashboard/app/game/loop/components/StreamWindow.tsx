'use client';
import { useState } from 'react';
import { T } from '../lib/theme';
import { cfg } from '../lib/useLoop';
import type { LoopState } from '../lib/types';

function QrSlate() {
  const cells = Array.from({ length: 49 }, (_, i) => ((i * 7 + (i >> 3) * 3) % 5 < 2) || i % 8 === 0 || i < 8);
  return (
    <div style={{ position: 'relative', overflow: 'hidden', display: 'flex', alignItems: 'center', gap: 10, background: '#fff', borderRadius: 10, padding: 8, animation: 'loopNudge 1.6s infinite' }} aria-label="Sample QR slate">
      <div aria-hidden style={{ position: 'absolute', left: 0, right: 0, height: 3, background: '#ff6b35', boxShadow: '0 0 8px #ff6b35', animation: 'loopScan 1.6s linear infinite alternate' }} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 7px)', gap: 1 }} aria-hidden>
        {cells.map((on, i) => <div key={i} style={{ width: 7, height: 7, background: on ? '#111' : '#fff' }} />)}
      </div>
      <div style={{ color: '#111', fontWeight: 800, fontSize: 13, lineHeight: 1.2 }}>Scan to play<br /><span style={{ fontWeight: 600, fontSize: 11 }}>No download</span></div>
    </div>
  );
}

const VIDEO_URL = 'https://lavcma6duvpplftv.public.blob.vercel-storage.com/NFL%20video%20clips%20for%20demo.mp4';

// Top screen: the same stream clip as /game. The phone sits under it as the second screen.
export interface Caption { n: number; total: number; title: string; text: string }

export function StreamWindow({ state, caption }: { state: LoopState; caption: Caption | null }) {
  const [muted, setMuted] = useState(true);
  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', background: '#000', overflow: 'hidden', color: T.text }}>
      <video src={VIDEO_URL} autoPlay playsInline loop muted={muted} preload="auto" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      <div style={{ position: 'absolute', top: 8, left: 8, background: 'rgba(0,0,0,.65)', borderRadius: 8, padding: '3px 8px', fontSize: 12, fontWeight: 800 }}>{caption ? `Step ${caption.n} of ${caption.total}: ${caption.title}` : 'Top screen: the stream'}</div>
      <button onClick={() => setMuted(m => !m)} aria-label={muted ? 'Turn stream sound on' : 'Turn stream sound off'}
        style={{ position: 'absolute', top: 8, right: 8, minHeight: 44, minWidth: 44, borderRadius: 22, border: 'none', background: 'rgba(0,0,0,.65)', color: T.text, fontWeight: 800, cursor: 'pointer', padding: '0 12px' }}>
        {muted ? 'Sound off' : 'Sound on'}
      </button>
      {!caption && (
        <div style={{ position: 'absolute', left: 8, bottom: 8, maxWidth: '55%', background: 'rgba(0,0,0,.65)', borderRadius: 8, padding: '4px 8px', fontSize: 12, fontWeight: 700 }}>
          {state.clockLine}
          <div style={{ color: T.gold, fontWeight: 600 }}>Scripted game events on the phone</div>
        </div>
      )}
      <div style={{ position: 'absolute', right: 8, top: 60 }}>
        {state.joined ? <div key="joined" style={{ background: T.green, color: '#04210f', borderRadius: 8, padding: '4px 10px', fontSize: 12, fontWeight: 800, animation: 'loopPop .5s ease-out' }}>Fan joined</div> : <QrSlate />}
      </div>
      {caption && (
        <div key={caption.n} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, background: 'linear-gradient(transparent, rgba(0,0,0,.88) 35%)', padding: '22px 12px 8px', fontSize: 13, lineHeight: 1.35, fontWeight: 600, animation: 'loopSub .4s ease-out' }}>
          {caption.text}
        </div>
      )}
    </div>
  );
}
