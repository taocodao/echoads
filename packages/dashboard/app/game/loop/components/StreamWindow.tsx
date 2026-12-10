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

export function StreamWindow({ state }: { state: LoopState }) {
  const { home, away } = cfg.teams;
  return (
    <div style={{ width: '100%' }}>
      <div style={{ ...{ position: 'relative', aspectRatio: '16 / 9', minHeight: 170, background: 'linear-gradient(160deg,#10331f,#0b1a12)', borderRadius: 12, border: `1px solid ${T.border}`, overflow: 'hidden', color: T.text } }}>
        <div style={{ position: 'absolute', top: 8, left: 8, right: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ background: 'rgba(0,0,0,.6)', borderRadius: 8, padding: '4px 10px', fontWeight: 800, fontSize: 14 }}>
            {home} {state.score[0]} : {state.score[1]} {away}
          </div>
          <div style={{ background: 'rgba(0,0,0,.6)', borderRadius: 8, padding: '4px 8px', fontSize: 12, color: T.gold, fontWeight: 700 }}>Scripted stand-in feed</div>
        </div>
        <div style={{ position: 'absolute', left: 12, right: 12, top: '38%', fontSize: 18, fontWeight: 800 }}>{state.clockLine}</div>
        <div style={{ position: 'absolute', right: 10, bottom: 10 }}>{state.joined ? <div style={{ background: 'rgba(0,0,0,.6)', borderRadius: 8, padding: '4px 10px', fontSize: 12, fontWeight: 700 }}>Fan joined</div> : <QrSlate />}</div>
        <div style={{ position: 'absolute', left: 10, bottom: 10, fontSize: 12, color: T.muted }}>The stream stays unchanged. The phone is the second window.</div>
      </div>
    </div>
  );
}
