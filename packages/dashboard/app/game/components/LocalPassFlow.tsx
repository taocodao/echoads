'use client';
/**
 * LocalPassFlow.tsx — Demo of the Arenza Local Pass: claim, issue, add to Wallet,
 * show at the counter, staff confirms. Preview only: nothing here is a signed pass.
 */
import { useEffect, useMemo, useState } from 'react';
import qrcode from 'qrcode-generator';

const T = {
  bg: '#0d0f14', surface: '#141720', surface2: '#1a1e2a',
  border: 'rgba(255,255,255,0.08)', text: '#f0f2ff', muted: '#8892b0',
  faint: '#4a5568', orange: '#ff6b35', teal: '#00c9b1',
  green: '#22c55e', purple: '#8b5cf6',
};

const STEPS = [
  { label: 'Claim', color: T.orange },
  { label: 'Issue', color: T.teal },
  { label: 'Add', color: T.purple },
  { label: 'Show', color: T.orange },
  { label: 'Confirm', color: T.teal },
];

const STORE_KEY = 'arenza_local_pass_demo';
const OFFER = { biz: 'Rooftop Gardens', text: 'Free appetizer with any entree' };

interface PassState { step: number; passId: string; stamps: number; used: boolean; via: string }

function randomId(n: number) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length: n }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}
function fresh(): PassState { return { step: 0, passId: randomId(10), stamps: 0, used: false, via: '' }; }

function Qr({ value, size }: { value: string; size: number }) {
  const svg = useMemo(() => {
    const q = qrcode(0, 'M'); q.addData(value); q.make();
    return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
  }, [value]);
  return <div style={{ width: size, height: size, background: '#fff', borderRadius: 8, padding: 4, boxSizing: 'border-box' }} dangerouslySetInnerHTML={{ __html: svg }} />;
}

export function LocalPassFlow() {
  const [s, setS] = useState<PassState>(fresh);
  const [ready, setReady] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    try { const raw = localStorage.getItem(STORE_KEY); if (raw) setS(JSON.parse(raw)); } catch {}
    setReady(true);
  }, []);
  useEffect(() => { if (ready) try { localStorage.setItem(STORE_KEY, JSON.stringify(s)); } catch {} }, [s, ready]);

  const memberLabel = `Member ${s.passId.slice(0, 4)}`;
  const token = `ARZP1.${s.passId}.${s.passId.split('').reverse().join('').slice(0, 8).toLowerCase()}`;
  const go = (step: number, patch: Partial<PassState> = {}) => setS(p => ({ ...p, step, ...patch }));
  const flash = (m: string) => { setToast(m); setTimeout(() => setToast(null), 2200); };

  const btn = (color: string): React.CSSProperties => ({
    width: '100%', padding: '9px 12px', borderRadius: 10, border: 'none', cursor: 'pointer',
    background: color, color: '#fff', fontWeight: 800, fontSize: 12,
  });
  const ghost: React.CSSProperties = {
    width: '100%', padding: '9px 12px', borderRadius: 10, cursor: 'pointer',
    background: 'transparent', border: `1px solid ${T.border}`, color: T.text, fontWeight: 700, fontSize: 12,
  };

  const passCard = (big: boolean) => (
    <div style={{ borderRadius: 16, overflow: 'hidden', border: `1px solid ${T.border}`, background: 'linear-gradient(160deg,#1b1f3a,#12141f)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', background: `linear-gradient(90deg, ${T.orange}, ${T.purple})` }}>
        <div style={{ fontWeight: 900, fontSize: 13, color: '#fff' }}>Arenza Local Pass</div>
        <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.85)', fontWeight: 700 }}>{memberLabel}</div>
      </div>
      <div style={{ padding: '10px 14px' }}>
        <div style={{ fontSize: 9, color: T.muted, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Current offer</div>
        <div style={{ fontSize: 13, fontWeight: 800, color: s.used ? T.faint : T.text, textDecoration: s.used ? 'line-through' : 'none' }}>{OFFER.text}</div>
        <div style={{ fontSize: 10, color: T.muted }}>{OFFER.biz}{s.used ? ' · Used' : ''}</div>
        <div style={{ display: 'flex', gap: 4, marginTop: 8 }}>
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} style={{ flex: 1, height: 14, borderRadius: 4, background: i < s.stamps + 2 ? T.teal : 'rgba(255,255,255,0.08)', outline: (i === 2 || i === 5 || i === 9) ? `1px solid ${T.orange}` : 'none' }} />
          ))}
        </div>
        <div style={{ fontSize: 9, color: T.muted, marginTop: 3 }}>
          {s.stamps + 2} visit points · {s.stamps + 2 >= 10 ? 'Gold' : s.stamps + 2 >= 6 ? 'Silver' : s.stamps + 2 >= 3 ? 'Bronze' : 'Starter'}. Next reward at {s.stamps + 2 < 3 ? '3 points: a free small item' : s.stamps + 2 < 6 ? '6 points: a better item' : s.stamps + 2 < 10 ? '10 points: a free entree' : 'Gold: all rewards unlocked'}
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 10 }}>
          <Qr value={token} size={big ? 170 : 110} />
        </div>
        <div style={{ textAlign: 'center', fontSize: 8, color: T.faint, marginTop: 4, fontFamily: 'JetBrains Mono, monospace', wordBreak: 'break-all' }}>{token}</div>
      </div>
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, position: 'relative' }}>
      {/* Step bar */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: 3 }}>
        {STEPS.map((st, i) => {
          const active = Math.min(s.step, 4) === i;
          const done = s.step > i;
          return (
            <div key={st.label} style={{ textAlign: 'center' }}>
              <div style={{
                height: 4, borderRadius: 2, marginBottom: 3,
                background: done || active ? st.color : 'rgba(255,255,255,0.1)', opacity: active ? 1 : done ? 0.6 : 1,
              }} />
              <div style={{ fontSize: 8, fontWeight: 700, color: active ? '#fff' : T.muted }}>{i + 1} {st.label}</div>
            </div>
          );
        })}
      </div>

      {/* Step 0: claim */}
      {s.step === 0 && (
        <div style={{ padding: 12, background: T.surface, border: `1px solid ${T.border}`, borderRadius: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ fontSize: 9, color: T.muted, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Step 1 · Claim</div>
          <div style={{ fontSize: 13, fontWeight: 800, color: T.text }}>{OFFER.text}</div>
          <div style={{ fontSize: 10, color: T.muted }}>{OFFER.biz} · Show it at the counter to use it</div>
          <button style={btn(T.orange)} onClick={() => go(1)}>Claim offer</button>
        </div>
      )}

      {/* Step 1: verify, then issue */}
      {s.step === 1 && (
        <div style={{ padding: 12, background: T.surface, border: `1px solid ${T.border}`, borderRadius: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ fontSize: 9, color: T.muted, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Step 1 · Verify it is you</div>
          <div style={{ fontSize: 11, color: T.text }}>Sign in once so your pass can be restored on a new phone.</div>
          <button style={{ ...btn('#000'), border: '1px solid rgba(255,255,255,0.25)' }} onClick={() => go(2, { via: 'apple' })}>Continue with Apple</button>
          <button style={ghost} onClick={() => go(2, { via: 'phone' })}>Use a phone code</button>
          <div style={{ fontSize: 9, color: T.faint }}>Demo: either choice continues.</div>
        </div>
      )}

      {/* Step 2: pass issued, add to Wallet */}
      {s.step === 2 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ fontSize: 9, color: T.muted, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Step 2 · Your pass is ready</div>
          {passCard(false)}
          <button style={{ ...btn('#000'), border: '1px solid rgba(255,255,255,0.3)' }} onClick={() => { go(3); flash('Added to Wallet (preview)'); }}>
             Add to Apple Wallet
          </button>
          <div style={{ fontSize: 9, color: T.faint, textAlign: 'center' }}>Preview. The real pass is signed by Arenza.</div>
        </div>
      )}

      {/* Step 3: show at counter */}
      {s.step === 3 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ fontSize: 9, color: T.muted, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Step 3 · Show at the counter</div>
          {passCard(true)}
          <div style={{ fontSize: 10, color: T.muted, textAlign: 'center' }}>Staff scan the code. The server returns your member label and the offer.</div>
          <button style={btn(T.teal)} onClick={() => go(4)}>Staff scans the code</button>
        </div>
      )}

      {/* Step 4: staff confirm */}
      {s.step === 4 && (
        <div style={{ padding: 12, background: T.surface, border: `1px solid ${T.teal}55`, borderRadius: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ fontSize: 9, color: T.teal, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Staff screen</div>
          <div style={{ fontSize: 13, fontWeight: 800, color: T.text }}>{memberLabel}</div>
          <div style={{ fontSize: 11, color: T.text }}>{OFFER.text}</div>
          <div style={{ fontSize: 10, color: T.muted }}>Check that the label matches the pass. Each offer works once.</div>
          <button style={btn(T.teal)} onClick={() => { go(5, { stamps: s.stamps + 1, used: true }); flash('Pass updated'); }}>Confirm visit</button>
        </div>
      )}

      {/* Step 5: pass refreshed */}
      {s.step >= 5 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ fontSize: 9, color: T.green, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Step 5 · Visit confirmed, pass refreshed</div>
          {passCard(false)}
          <button style={ghost} onClick={() => setS(fresh())}>Replay the flow</button>
        </div>
      )}

      <div style={{ fontSize: 9, color: T.faint, lineHeight: 1.4 }}>
        Points record visits and never buy a chance at a prize. You start with 2 points, each staff-confirmed visit adds 1, and every level is a guaranteed reward. The code on the pass holds only a random ID. The server decides what it is worth, and the staff confirm tap is the visit that counts.
      </div>

      {toast && (
        <div role="status" style={{ position: 'absolute', top: 24, left: '50%', transform: 'translateX(-50%)', background: T.green, color: '#fff', padding: '5px 12px', borderRadius: 999, fontSize: 11, fontWeight: 800, whiteSpace: 'nowrap' }}>{toast}</div>
      )}
    </div>
  );
}
