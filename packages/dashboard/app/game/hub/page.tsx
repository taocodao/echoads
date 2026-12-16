'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { SCENES, SHOP, TIERS, MIN_SPEND, COOLDOWN_MIN, SEG_COUNTS, SAMPLE_MEMBERS, METRICS, stateAt, tierOf, nextTier, REGULAR_START, STARTER, type HubState, type Tab } from './lib/hub';
import { speak, stopVoice, voiceOn, setVoice } from './lib/narrator';
import narration from './lib/narration.json';

const T = { bg: '#0d0f14', surface: '#141720', s2: '#1b2030', border: 'rgba(255,255,255,0.08)', text: '#f0f2ff', muted: '#8892b0', orange: '#ff6b35', teal: '#00c9b1', gold: '#ffc107', green: '#22c55e', red: '#ef4444', purple: '#7c3aed' };
const TABS: { id: Tab; label: string }[] = [
  { id: 'program', label: 'Program' }, { id: 'members', label: 'Members' }, { id: 'messages', label: 'Messages' },
  { id: 'staff', label: 'Staff' }, { id: 'pass', label: 'Pass' }, { id: 'results', label: 'Results' },
];
const card: React.CSSProperties = { background: T.surface, border: `1px solid ${T.border}`, borderRadius: 14, padding: 14 };
const btn: React.CSSProperties = { background: T.s2, color: T.text, border: `1px solid ${T.border}`, borderRadius: 10, padding: '8px 14px', fontWeight: 700, cursor: 'pointer', fontSize: 14 };

function Console({ s }: { s: HubState }) {
  if (s.tab === 'program') return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr)', gap: 10 }}>
      <div style={card}><b>{SHOP}</b> <span style={{ color: T.muted }}>sample coffee shop, average check $7</span>
        <div style={{ color: T.muted, marginTop: 6, fontSize: 14 }}>1 point per dollar of staff confirmed spend. Minimum ${MIN_SPEND} per visit. {COOLDOWN_MIN} minute wait between scans.</div></div>
      {TIERS.map(t => (<div key={t.name} style={{ ...card, display: 'flex', justifyContent: 'space-between' }}><b>{t.name}</b><span>{t.at} points: {t.reward}</span></div>))}
      <div style={card}><b>Bonuses</b><div style={{ color: T.muted, fontSize: 14, marginTop: 4 }}>Morning streak: +5 points for 3 weekday mornings. Afternoon 1.5x on Tuesday and Thursday after 2 PM.</div></div>
      <div style={card}><b>Game night</b><div style={{ color: T.muted, fontSize: 14, marginTop: 4 }}>Play earns a badge and a non cash perk, such as Free cookie with any drink during the game. Purchases are the only way to earn points.</div></div>
    </div>);
  if (s.tab === 'members') return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr)', gap: 10 }}>
      {s.who === 'dan' && <div style={{ ...card, borderColor: T.teal }}>Imported 40 regulars. Each starts at {REGULAR_START} of {TIERS[0].at} points (60 percent of Bronze), not zero.</div>}
      {s.view === 'join' && <div style={{ ...card, borderColor: T.orange }}>QR code at the register: scan, one tap, pass saved. No app. First name and phone number only.</div>}
      {s.timeline.length > 0 && <div style={card}><b>Lifecycle</b>{s.timeline.map(t => <div key={t} style={{ color: T.muted, fontSize: 14, marginTop: 4 }}>{t}</div>)}</div>}
      <div style={card}><b>Segments</b>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
          {Object.entries(SEG_COUNTS).map(([k, v]) => (<span key={k} style={{ background: T.s2, borderRadius: 999, padding: '4px 12px', fontSize: 13 }}>{k} <b>{v}</b></span>))}
        </div>
        {s.sent.vip && <div style={{ marginTop: 10, color: T.green, fontSize: 14 }}>Sent to VIP (21): a perk with no cash value, plus Reply STOP line.</div>}
        {s.sent.lapsed && <div style={{ marginTop: 4, color: T.green, fontSize: 14 }}>Sent to Lapsed (36): one win back offer only.</div>}
      </div>
      <div style={card}>{SAMPLE_MEMBERS.map(m => (<div key={m.name} style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 4, padding: '5px 0', fontSize: 14 }}><span>{m.name}</span><span style={{ color: T.muted }}>{m.seg} · {m.pts} pts · {m.note}</span></div>))}</div>
    </div>);
  if (s.tab === 'messages') return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr)', gap: 10 }}>
      <div style={card}><b>Automations</b>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
          {Object.entries(s.autos).map(([k, on]) => (<span key={k} style={{ borderRadius: 999, padding: '4px 12px', fontSize: 13, background: on ? 'rgba(34,197,94,.18)' : T.s2, color: on ? T.green : T.muted, border: `1px solid ${on ? T.green : T.border}` }}>{k}: {on ? 'sent' : 'ready'}</span>))}
        </div></div>
      {s.inbox.map(m => (<div key={m.id} style={card}><div style={{ color: T.gold, fontSize: 12, fontWeight: 700 }}>{m.kind} · {m.channel}</div><b>{m.title}</b><div style={{ color: T.muted, fontSize: 14 }}>{m.body}</div></div>))}
      <div style={{ color: T.muted, fontSize: 13 }}>Every text carries a Reply STOP line, and every email an unsubscribe link.</div>
    </div>);
  if (s.tab === 'staff') return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr)', gap: 10 }}>
      <div style={card}><b>Cashier screen</b>
        <div style={{ marginTop: 8, display: 'grid', gap: 6, fontSize: 14 }}>
          <div>Receipt: <b>{s.staff.receipt || '...'}</b></div><div>Amount: <b>{s.staff.amount ? `$${s.staff.amount.toFixed(2)}` : '...'}</b></div>
          <div>Shop passcode: <b>****</b></div></div></div>
      <div style={{ ...card, borderColor: T.teal }}>{s.staff.result || 'Waiting for a visit'}</div>
      <div style={card}><b>Recent</b>{s.staff.log.map(l => <div key={l} style={{ color: T.muted, fontSize: 14, marginTop: 4 }}>{l}</div>)}</div>
    </div>);
  if (s.tab === 'pass') return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr)', gap: 10 }}>
      <div style={card}><b>Back of the pass</b><div style={{ color: T.muted, fontSize: 14, marginTop: 6 }}>Hours: {s.hours}</div>{s.note && <div style={{ color: T.muted, fontSize: 14 }}>Note: {s.note}</div>}<div style={{ color: T.muted, fontSize: 14 }}>Directions and shop link. Changes show on every pass at once.</div></div>
      {s.badge && <div style={{ ...card, borderColor: T.gold }}>Game night: Maya played the shop ad and earned the Halftime Latte badge and a Free cookie with any drink perk. No points, no cash value.</div>}
    </div>);
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr)', gap: 10 }}>
      <div style={{ ...card, color: T.gold, fontWeight: 700 }}>Sample data</div>
      {METRICS.map(m => (<div key={m.k} style={{ ...card, display: 'flex', justifyContent: 'space-between' }}><span>{m.k}</span><b style={{ color: T.teal, fontSize: 20 }}>{m.v}</b></div>))}
    </div>);
}

function Phone({ s }: { s: HubState }) {
  const who = s.who === 'dan' ? 'Dan' : 'Maya';
  const nt = nextTier(s.points);
  const pct = Math.min(100, Math.round((s.points / (nt?.at ?? TIERS[2].at)) * 100));
  const banner = s.banners[0];
  return (
    <div style={{ width: 300, height: 560, background: T.bg, borderRadius: 40, border: '3px solid #3a3a3a', boxShadow: '0 20px 60px rgba(0,0,0,.6)', overflow: 'hidden', display: 'flex', flexDirection: 'column', position: 'relative' }}>
      <div style={{ padding: '16px 14px', flex: 1, display: 'flex', flexDirection: 'column', gap: 10, overflow: 'hidden' }}>
        {banner && (s.tab === 'messages' || s.view === 'lock') && (
          <div style={{ background: 'rgba(255,255,255,.14)', borderRadius: 14, padding: 10 }}>
            <div style={{ fontSize: 11, color: T.muted, fontWeight: 700 }}>{SHOP.toUpperCase()} · {banner.channel} · now</div>
            <div style={{ fontWeight: 800, fontSize: 14 }}>{banner.title}</div><div style={{ fontSize: 13 }}>{banner.body}</div>
          </div>)}
        {s.view === 'lock' && !banner && <div style={{ textAlign: 'center', color: T.muted, marginTop: 120 }}>Lock screen<div style={{ fontSize: 34, color: T.text, fontWeight: 800 }}>{s.clock.split(', ').pop()}</div></div>}
        {s.view === 'lock' && banner && <div style={{ textAlign: 'center', color: T.muted, marginTop: 20 }}>{s.clock}</div>}
        {s.view === 'join' && (
          <div style={{ ...card, textAlign: 'center', marginTop: 30 }}>
            <div style={{ fontWeight: 800 }}>{SHOP}</div><div style={{ color: T.muted, fontSize: 13, margin: '6px 0 12px' }}>Join our rewards. {STARTER} starter points.</div>
            <div style={{ background: T.text, color: T.bg, borderRadius: 10, padding: 10, fontWeight: 800 }}>Add to Apple Wallet</div>
            <div style={{ background: T.s2, borderRadius: 10, padding: 10, fontWeight: 800, marginTop: 8 }}>Add to Google Wallet</div>
            <div style={{ color: T.muted, fontSize: 11, marginTop: 8 }}>First name and phone only. Reply STOP to opt out of texts.</div></div>)}
        {s.view === 'front' && (
          <div style={{ background: 'linear-gradient(160deg,#3b2a1d,#1b1410)', borderRadius: 18, padding: 14, border: `1px solid ${T.border}`, marginTop: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: T.muted }}><span>{SHOP}</span><span>{tierOf(s.points)}</span></div>
            <div style={{ fontSize: 34, fontWeight: 800, margin: '8px 0' }}>{s.points} <span style={{ fontSize: 14, color: T.muted }}>points</span></div>
            <div style={{ fontSize: 13 }}>{who}</div>
            <div style={{ height: 8, background: 'rgba(255,255,255,.12)', borderRadius: 4, marginTop: 10 }}><div style={{ width: `${pct}%`, height: 8, background: T.orange, borderRadius: 4 }} /></div>
            <div style={{ fontSize: 12, color: T.muted, marginTop: 6 }}>{nt ? `${nt.at - s.points} points to ${nt.reward}` : 'Top tier reached'}</div>
            {s.redeemed && <div style={{ marginTop: 8, color: T.green, fontSize: 13, fontWeight: 700 }}>Free cookie used. Code expired.</div>}
            {s.badge && <div style={{ marginTop: 8, color: T.gold, fontSize: 13, fontWeight: 700 }}>Badge: Halftime Latte</div>}
          </div>)}
        {s.view === 'back' && (
          <div style={{ ...card, marginTop: 8 }}><b>{SHOP}</b><div style={{ fontSize: 13, color: T.muted, marginTop: 8 }}>{s.hours}</div>{s.note && <div style={{ fontSize: 13, marginTop: 6 }}>{s.note}</div>}<div style={{ fontSize: 13, color: T.teal, marginTop: 8 }}>Directions · Shop link</div></div>)}
        {s.view === 'inbox' && s.inbox.slice(0, 3).map(m => (<div key={m.id} style={card}><div style={{ fontSize: 11, color: T.muted }}>{m.kind}</div><b style={{ fontSize: 13 }}>{m.title}</b></div>))}
      </div>
    </div>);
}

export default function HubPage() {
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [voice, setV] = useState(true);
  const run = useRef(0);
  const s = stateAt(i);

  useEffect(() => { const q = Number(new URLSearchParams(window.location.search).get('scene')); if (q >= 1 && q <= SCENES.length) setI(q - 1); setV(voiceOn()); return () => stopVoice(); }, []);

  const go = useCallback((n: number) => { run.current++; stopVoice(); setPlaying(false); setI(Math.max(0, Math.min(SCENES.length - 1, n))); }, []);
  const play = useCallback(async (from: number) => {
    const id = ++run.current; setPlaying(true);
    for (let k = from; k < SCENES.length; k++) {
      if (run.current !== id) return;
      setI(k);
      await speak(k);
      if (run.current !== id) return;
      await new Promise(r => setTimeout(r, voiceOn() ? 900 : 4500));
    }
    if (run.current === id) setPlaying(false);
  }, []);
  const pause = () => { run.current++; stopVoice(); setPlaying(false); };
  const n = narration[i];

  return (
    <div style={{ background: T.bg, color: T.text, fontFamily: 'system-ui, sans-serif' }}>
      <div role="note" style={{ background: T.s2, color: T.gold, fontSize: 12, fontWeight: 700, padding: '4px 10px', textAlign: 'center' }}>Sample data. {SHOP} is a made up coffee shop. Not a live merchant.</div>
      <div style={{ padding: '12px 16px', display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', borderBottom: `1px solid ${T.border}` }}>
        <a href="/" style={{ ...btn, textDecoration: 'none' }}>&larr; Back to home</a>
        <b style={{ marginRight: 'auto' }}>Arenza Loyalty Hub</b>
        <button style={btn} onClick={() => go(i - 1)} disabled={i === 0}>Back</button>
        {playing ? <button style={{ ...btn, background: T.orange }} onClick={pause}>Pause</button> : <button style={{ ...btn, background: T.orange }} onClick={() => play(i)}>Play</button>}
        <button style={btn} onClick={() => go(i + 1)} disabled={i === SCENES.length - 1}>Next</button>
        <button style={btn} onClick={() => go(0)}>Reset</button>
        <button style={btn} aria-pressed={voice} onClick={() => { setVoice(!voice); setV(!voice); }}>Voice {voice ? 'on' : 'off'}</button>
      </div>
      <div style={{ padding: '12px 16px', maxWidth: 980, margin: '0 auto' }}>
        <div style={{ display: 'flex', gap: 4, marginBottom: 10 }}>{SCENES.map((_, k) => (<button key={k} aria-label={`Scene ${k + 1}`} onClick={() => go(k)} style={{ flex: 1, height: 6, border: 0, borderRadius: 3, cursor: 'pointer', background: k === i ? T.orange : k < i ? T.teal : T.s2 }} />))}</div>
        <div style={{ ...card, marginBottom: 14 }}>
          <div style={{ color: T.orange, fontWeight: 800, fontSize: 12 }}>SCENE {i + 1} OF {SCENES.length} · {s.clock}</div>
          <div style={{ fontWeight: 800, fontSize: 18, margin: '2px 0 4px' }}>{n.title}</div>
          <div style={{ color: T.muted, fontSize: 14 }}>{n.text}</div>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20, alignItems: 'flex-start', justifyContent: 'center' }}>
          <div style={{ flex: '1 1 300px', minWidth: 0 }}>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>{TABS.map(t => (<span key={t.id} style={{ padding: '5px 12px', borderRadius: 999, fontSize: 13, fontWeight: 700, background: s.tab === t.id ? T.orange : T.s2, color: s.tab === t.id ? '#fff' : T.muted }}>{t.label}</span>))}</div>
            <Console s={s} />
          </div>
          <div style={{ flex: '0 0 auto' }}><Phone s={s} /></div>
        </div>
        <div style={{ textAlign: 'center', color: T.muted, fontSize: 12, margin: '18px 0' }}>Play earns badges and non cash perks only. Terms are open. <a href="/game/designer" style={{ color: T.teal }}>Design your own program</a> · <a href="/" style={{ color: T.teal }}>Back to the landing page</a></div>
      </div>
    </div>
  );
}
