'use client';
/**
 * LocalPassFlow.tsx — Demo of the Arenza Local Pass: claim, issue, add to Wallet,
 * show at the counter, staff confirms. Preview only: nothing here is a signed pass.
 */
import { useEffect, useMemo, useState } from 'react';
import qrcode from 'qrcode-generator';
import { DEFAULT_PROGRAM, loadProgram, PROGRAM_KEY, type ProgramConfig } from '../lib/programDesigner';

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

const STORE_KEY = 'arenza_local_pass_demo_v3';
interface PassState { step: number; passId: string; spend: number; used: boolean; via: string; stops: string[]; feedback: boolean; weeks: number }
const STOPS = [
  { key: 'cafe', name: 'Corner Cafe', amount: 8 },
  { key: 'pizza', name: 'Mustang Pizza', amount: 24 },
  { key: 'bar', name: 'Sideline Grill', amount: 30 },
];
const BASE_FUND = 412;

function randomId(n: number) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length: n }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}
function fresh(): PassState { return { step: 0, passId: randomId(10), spend: 0, used: false, via: '', stops: [], feedback: false, weeks: 1 }; }

function Qr({ value, size }: { value: string; size: number }) {
  const svg = useMemo(() => {
    const q = qrcode(0, 'M'); q.addData(value); q.make();
    return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
  }, [value]);
  return <div style={{ width: size, height: size, background: '#fff', borderRadius: 8, padding: 4, boxSizing: 'border-box' }} dangerouslySetInnerHTML={{ __html: svg }} />;
}

export function LocalPassFlow() {
  const [s, setS] = useState<PassState>(fresh);
  const [prog, setProg] = useState<ProgramConfig>(DEFAULT_PROGRAM);
  const TIERS = prog.tiers;
  const OFFER = prog.offer;
  const STARTER = prog.starter;
  const GOLD = TIERS[2].at;
  const PLEDGE = prog.pledge ?? 0;
  const r5 = (n: number) => Math.max(5, Math.round(n / 5) * 5);
  const lo = r5(prog.check * 0.6), mid = r5(prog.check * 1.2), hi = r5(prog.check * 2);
  const BRACKETS = [{ label: `$${lo} to $${mid}`, credit: lo }, { label: `$${mid} to $${hi}`, credit: mid }, { label: `$${hi} and up`, credit: hi }];
  const [ready, setReady] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [receipt, setReceipt] = useState('');
  const [firstTime, setFirstTime] = useState<boolean | null>(null);
  const [amount, setAmount] = useState('30');
  useEffect(() => { setProg(loadProgram()); }, []);
  useEffect(() => { setAmount(String(Math.max(1, Math.round(prog.check)))); }, [prog.check]);
  const pts = STARTER + s.spend;
  const tierNow = [...TIERS].reverse().find(t => pts >= t.at)?.name ?? 'Starter';
  const nextTier = TIERS.find(t => pts < t.at);
  const purchases = (s.used ? 1 : 0) + s.stops.length;
  const fund = BASE_FUND + purchases * PLEDGE;
  const trailDone = s.stops.length >= 3;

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
        <div style={{ position: 'relative', height: 14, borderRadius: 4, background: 'rgba(255,255,255,0.08)', marginTop: 8 }}>
          <div style={{ position: 'absolute', inset: 0, width: `${Math.min(100, (pts / GOLD) * 100)}%`, borderRadius: 4, background: T.teal }} />
          {TIERS.map(t => <div key={t.name} style={{ position: 'absolute', top: 0, bottom: 0, left: `${(t.at / GOLD) * 100}%`, width: 2, background: T.orange }} />)}
        </div>
        <div style={{ position: 'relative', height: 12, marginTop: 2 }}>
          {TIERS.map(t => <div key={t.name} style={{ position: 'absolute', right: `${100 - (t.at / GOLD) * 100}%`, fontSize: 8, color: T.muted, whiteSpace: 'nowrap', paddingRight: 2 }}>{t.name} ${t.at}</div>)}
        </div>
        <div style={{ fontSize: 9, color: T.muted, marginTop: 3 }}>
          {pts} points · {tierNow}. {nextTier ? `Next reward at ${nextTier.at} points: ${nextTier.reward}. ${nextTier.at - pts} to go.` : 'Gold: all rewards unlocked'}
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
      <div style={{ padding: '8px 10px', background: T.surface, border: `1px solid ${T.border}`, borderRadius: 10, fontSize: 10, color: T.muted, lineHeight: 1.5 }}>
        <b style={{ color: T.text }}>{prog.merchant}</b> program: {TIERS.map(t => `${t.name} ${t.at}`).join(', ')} points.
        {prog.bonuses.length > 0 && <> Bonuses: {prog.bonuses.join(', ')}.</>}
        {prog.perks && prog.perks.length > 0 && <> Silver and Gold perks: {prog.perks.join(', ')}.</>}
        {prog.play && <> Play {prog.play.interactions} free times to unlock tonight's offer.</>}{' '}
        <a href="/game/designer" style={{ color: T.teal, fontWeight: 700 }}>{prog.templateId === 'default' ? 'Design your own program' : 'Change this program'}</a>
        {prog.templateId !== 'default' && <> · <a href="#" style={{ color: T.muted }} onClick={e => { e.preventDefault(); try { localStorage.removeItem(PROGRAM_KEY); } catch {} setProg(DEFAULT_PROGRAM); setS(fresh()); }}>Reset to the default</a></>}
      </div>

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
          <div style={{ fontSize: 10, color: T.muted }}>Check that the label matches the pass. Each offer works once. Type the check subtotal before tax and tip.</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 14, fontWeight: 800, color: T.text }}>$</span>
            <input inputMode="decimal" value={amount} onChange={e => setAmount(e.target.value.replace(/[^0-9.]/g, '').slice(0, 7))} aria-label="Check subtotal in dollars" style={{ flex: 1, padding: '8px 10px', borderRadius: 8, border: `1px solid ${T.border}`, background: T.surface2, color: T.text, fontSize: 16, fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }} />
          </div>
          <input value={receipt} onChange={e => setReceipt(e.target.value.replace(/[^0-9A-Za-z-]/g, '').slice(0, 12))} placeholder="Receipt number (matches your till report)" aria-label="Receipt number" style={{ padding: '8px 10px', borderRadius: 8, border: `1px solid ${T.border}`, background: T.surface2, color: T.text, fontSize: 13, fontFamily: 'JetBrains Mono, monospace' }} />
          <div style={{ fontSize: 10, color: T.muted }}>Is this their first time here?</div>
          <div style={{ display: 'flex', gap: 6 }}>
            {([['Yes', true], ['No', false]] as const).map(([l, v]) => (
              <button key={l} style={{ ...ghost, flex: 1, borderColor: firstTime === v ? T.teal : T.border, color: firstTime === v ? T.teal : T.text }} onClick={() => setFirstTime(v)}>{l}</button>
            ))}
          </div>
          <div style={{ fontSize: 9, color: T.muted }}>Busy counter? Tap a range instead. It credits the low end. The receipt number lets the weekly till check match entries to sales, and the first time answer tells the merchant how many new customers the pass brought in. Demo only, nothing is stored.</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 4 }}>
            {BRACKETS.map(b => <button key={b.label} style={ghost} onClick={() => setAmount(String(b.credit))}>{b.label}</button>)}
          </div>
          <button style={btn(T.teal)} disabled={!(Math.floor(Number(amount)) > 0)} onClick={() => { const d = Math.min(1000, Math.floor(Number(amount))); go(5, { spend: s.spend + d, used: true }); flash(`+${d} points`); setReceipt(''); setFirstTime(null); }}>Confirm and add {Math.floor(Number(amount)) > 0 ? Math.floor(Number(amount)) : 0} points</button>
        </div>
      )}

      {/* Step 5: pass refreshed */}
      {s.step >= 5 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ fontSize: 9, color: T.green, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Step 5 · Purchase confirmed, pass refreshed</div>
          {passCard(false)}
          <button style={ghost} onClick={() => setS(fresh())}>Replay the flow</button>
        </div>
      )}

      {s.step >= 5 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ padding: 12, background: T.surface, border: `1px solid ${T.border}`, borderRadius: 12 }}>
            <div style={{ fontSize: 9, color: T.teal, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Message after your first visit</div>
            <div style={{ fontSize: 11, color: T.text, marginTop: 4 }}>
              {nextTier ? `You are ${nextTier.at - pts} points from ${nextTier.name}: ${nextTier.reward}. One more visit gets you there.` : 'You reached Gold. Thanks for backing local.'}
            </div>
            <div style={{ fontSize: 9, color: T.faint, marginTop: 3 }}>One message, sent once. Each fan gets at most 2 a week across all merchants.</div>
          </div>

          <div style={{ padding: 12, background: T.surface, border: `1px solid ${T.border}`, borderRadius: 12 }}>
            <div style={{ fontSize: 9, color: T.muted, textTransform: 'uppercase', letterSpacing: '0.08em' }}>{prog.badge ? `${prog.badge.emoji} ${prog.badge.title}` : 'Game Night Regular'} badge</div>
            <div style={{ fontSize: 11, color: T.text, marginTop: 4 }}>A confirmed purchase in 3 game weeks in a row unlocks the badge. You are at {s.weeks} of 3.</div>
            <div style={{ display: 'flex', gap: 4, marginTop: 6 }}>
              {[1, 2, 3].map(w => <div key={w} style={{ flex: 1, height: 8, borderRadius: 4, background: w <= s.weeks ? T.teal : 'rgba(255,255,255,0.1)' }} />)}
            </div>
            {s.weeks < 3
              ? <button style={{ ...ghost, marginTop: 8 }} onClick={() => { setS(p => ({ ...p, weeks: Math.min(3, p.weeks + 1) })); flash('Next game week counted (demo)'); }}>Demo: skip to next game week with a purchase</button>
              : <div style={{ fontSize: 10, color: T.green, marginTop: 6, fontWeight: 700 }}>Earned. Perk: {prog.perks && prog.perks.length ? prog.perks[0].toLowerCase() : 'a reserved seat on game night'} at {prog.merchant}. It has no cash value and every Regular gets the same perk.</div>}
          </div>

          <div style={{ padding: 12, background: T.surface, border: `1px solid ${T.border}`, borderRadius: 12 }}>
            <div style={{ fontSize: 9, color: T.muted, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Town trail</div>
            <div style={{ fontSize: 11, color: T.text, marginTop: 4 }}>Buy at all three sponsors to earn the Town Supporter badge and 10 bonus points.</div>
            {STOPS.map(st => {
              const done = s.stops.includes(st.key);
              return (
                <div key={st.key} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 6 }}>
                  <span style={{ fontSize: 11, color: done ? T.green : T.text }}>{done ? 'Visited' : 'Not yet'} · {st.name}</span>
                  {!done && <button style={{ ...ghost, width: 'auto', padding: '4px 10px', fontSize: 10 }} onClick={() => { setS(p => ({ ...p, stops: [...p.stops, st.key], spend: p.spend + st.amount + (p.stops.length === 2 ? 10 : 0) })); flash(`+${st.amount + (s.stops.length === 2 ? 10 : 0)} points (demo purchase)`); }}>Demo: buy ${st.amount}</button>}
                </div>
              );
            })}
            {trailDone && <div style={{ fontSize: 10, color: T.green, marginTop: 8, fontWeight: 700 }}>Town Supporter badge earned. 10 bonus points added.</div>}
          </div>

          {prog.pledge !== null && <div style={{ padding: 12, background: T.surface, border: `1px solid ${T.border}`, borderRadius: 12 }}>
            <div style={{ fontSize: 9, color: T.muted, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Mustang school fund</div>
            <div style={{ fontSize: 20, fontWeight: 900, color: T.text, marginTop: 4 }}>${fund.toFixed(2)}</div>
            <div style={{ fontSize: 10, color: T.muted }}>Each sponsor gives 25 cents per confirmed purchase to the booster club. Fixed amount, no draws. Demo total.</div>
          </div>}

          <div style={{ padding: 12, background: T.surface, border: `1px solid ${T.border}`, borderRadius: 12 }}>
            <div style={{ fontSize: 9, color: T.muted, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Quick feedback</div>
            {s.feedback
              ? <div style={{ fontSize: 11, color: T.green, marginTop: 4, fontWeight: 700 }}>Thanks. 3 points added. The answers go to the merchant only.</div>
              : <>
                  <div style={{ fontSize: 11, color: T.text, marginTop: 4 }}>3 quick questions about your visit earn 3 points, once a week per merchant. Your answers are private and are not a public review.</div>
                  <button style={{ ...ghost, marginTop: 8 }} onClick={() => { setS(p => ({ ...p, feedback: true, spend: p.spend + 3 })); flash('+3 points'); }}>Demo: answer 3 questions</button>
                </>}
          </div>
        </div>
      )}

      <div style={{ fontSize: 9, color: T.faint, lineHeight: 1.4 }}>
        Points record dollars spent and never buy a chance at a prize. You start with {STARTER} points. Each confirmed dollar adds 1, and every level is a guaranteed reward. Each merchant sets its own steps, about {Math.round(TIERS[0].at / prog.check)}, {Math.round(TIERS[1].at / prog.check)} and {Math.round(TIERS[2].at / prog.check)} average checks. This demo shows a ${prog.check} check, so Bronze is ${TIERS[0].at}, Silver ${TIERS[1].at} and Gold ${TIERS[2].at}. The code on the pass holds only a random ID. The server decides what it is worth, and the staff confirmation is the purchase that counts.
      </div>

      {toast && (
        <div role="status" style={{ position: 'absolute', top: 24, left: '50%', transform: 'translateX(-50%)', background: T.green, color: '#fff', padding: '5px 12px', borderRadius: 999, fontSize: 11, fontWeight: 800, whiteSpace: 'nowrap' }}>{toast}</div>
      )}
    </div>
  );
}
