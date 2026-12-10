'use client';
import { useState } from 'react';
import { T } from '../lib/theme';
import { cfg } from '../lib/useLoop';
import type { LoopState } from '../lib/types';

function QrSlate() {
  const cells = Array.from({ length: 49 }, (_, i) => ((i * 7 + (i >> 3) * 3) % 5 < 2) || i % 8 === 0 || i < 8);
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#fff', borderRadius: 10, padding: 8 }} aria-label="Sample QR slate">
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 7px)', gap: 1 }} aria-hidden>
        {cells.map((on, i) => <div key={i} style={{ width: 7, height: 7, background: on ? '#111' : '#fff' }} />)}
      </div>
      <div style={{ color: '#111', fontWeight: 800, fontSize: 13, lineHeight: 1.2 }}>Scan to play<br /><span style={{ fontWeight: 600, fontSize: 11 }}>No download</span></div>
    </div>
  );
}

const VIDEO_URL = 'https://lavcma6duvpplftv.public.blob.vercel-storage.com/NFL%20video%20clips%20for%20demo.mp4';

// Top screen: the same stream clip as /game. The phone sits under it as the second screen.
export function StreamWindow({ state }: { state: LoopState }) {
  const [muted, setMuted] = useState(true);
  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', background: '#000', overflow: 'hidden', color: T.text }}>
      <video src={VIDEO_URL} autoPlay playsInline loop muted={muted} preload="auto" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      <div style={{ position: 'absolute', top: 8, left: 8, background: 'rgba(0,0,0,.65)', borderRadius: 8, padding: '3px 8px', fontSize: 12, fontWeight: 800 }}>Top screen: the stream</div>
      <button onClick={() => setMuted(m => !m)} aria-label={muted ? 'Turn stream sound on' : 'Turn stream sound off'}
        style={{ position: 'absolute', top: 8, right: 8, minHeight: 44, minWidth: 44, borderRadius: 22, border: 'none', background: 'rgba(0,0,0,.65)', color: T.text, fontWeight: 800, cursor: 'pointer', padding: '0 12px' }}>
        {muted ? 'Sound off' : 'Sound on'}
      </button>
      <div style={{ position: 'absolute', left: 8, bottom: 8, maxWidth: '55%', background: 'rgba(0,0,0,.65)', borderRadius: 8, padding: '4px 8px', fontSize: 12, fontWeight: 700 }}>
        {state.clockLine}
        <div style={{ color: T.gold, fontWeight: 600 }}>Scripted game events on the phone</div>
      </div>
      <div style={{ position: 'absolute', right: 8, bottom: 8 }}>
        {state.joined ? <div style={{ background: 'rgba(0,0,0,.65)', borderRadius: 8, padding: '4px 10px', fontSize: 12, fontWeight: 700 }}>Fan joined</div> : <QrSlate />}
      </div>
    </div>
  );
}
