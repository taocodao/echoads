'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SAMPLE, MIN_SPEND, COOLDOWN_MIN, WEEKLY_CAP, SCENE_COUNT, FEEDBACK_POINTS, FRIEND_POINTS, AUDIO_FOR_SCENE, SEG_COUNTS, SAMPLE_MEMBERS, RESULTS, stateAt, tierOf, nextTier, buildScenes, loadHubProgram, messagesThisWeek, type HubState, type Tab, type Program } from './lib/hub';
import { speak, stopVoice, voiceOn, setVoice } from './lib/narrator';
import narration from './lib/narration.json';

const T = { bg: '#0d0f14', surface: '#141720', s2: '#1b2030', border: 'rgba(255,255,255,0.08)', text: '#f0f2ff', muted: '#8892b0', orange: '#ff6b35', teal: '#00c9b1', gold: '#ffc107', green: '#22c55e', red: '#ef4444', purple: '#7c3aed' };
const TABS: { id: Tab; label: string }[] = [
  { id: 'program', label: 'Program' }, { id: 'members', label: 'Members' }, { id: 'messages', label: 'Messages' },
  { id: 'staff', label: 'Staff' }, { id: 'pass', label: 'Pass' }, { id: 'results', label: 'Results' },
];
const card: React.CSSProperties = { background: T.surface, border: `1px solid ${T.border}`, borderRadius: 14, padding: 14 };
const btn: React.CSSProperties = { background: T.s2, color: T.text, border: `1px solid ${T.border}`, borderRadius: 10, padding: '8px 14px', fontWeight: 700, cursor: 'pointer', fontSize: 14 };

function StaffExtras({ p }: { p: Program }) {
  const [voided, setVoided] = useState(false);
  const free = p.tiers[0].reward.replace(/^a /, '');
  return (
    <>
      <div style={card}><b>Roles</b><div style={{ color: T.muted, fontSize: 14, marginTop: 4 }}>Manager passcode: can change the program, void points and see results. Staff only passcode: can confirm visits and redeem rewards, nothing else.</div></div>
      <div style={card}><b>Void or refund</b>
        <div style={{ color: T.muted, fontSize: 14, marginTop: 4 }}>Reverses the points from one confirmed visit. Points from a purchase are held until the return window closes. A void is logged and never sends a message or a reward.</div>
        <div style={{ marginTop: 8 }}><button style={btn} onClick={() => setVoided(v => !v)}>{voided ? 'Undo the sample void' : 'Void last visit (sample)'}</button></div>
        {voided && <div style={{ color: T.green, fontSize: 14, marginTop: 6 }}>Voided. Points taken off the pass, entry logged, no message sent.</div>}
      </div>
      <div style={card}><b>15 second staff pitch</b><div style={{ color: T.muted, fontSize: 14, marginTop: 4 }}>"Join free with your phone, no app. You get {p.starter} points now, 1 point for every dollar, and your {free} is at {p.tiers[0].at}."</div>
        <div style={{ marginTop: 8 }}><b>Tent card line</b></div><div style={{ color: T.muted, fontSize: 14 }}>Scan to join. Start with {p.starter} points. Free {free} at {p.tiers[0].at}.</div></div>
    </>);
}

function Console({ s, p }: { s: HubState; p: Program }) {
  const SHOP = p.shop; const TIERS = p.tiers;
  if (s.tab === 'program') return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr)', gap: 10 }}>
      <div style={card}><b>{SHOP}</b> <span style={{ color: T.muted }}>{p.custom ? `your program, average check $${p.check}` : 'sample coffee shop, average check $7'}</span>
        <div style={{ color: T.muted, marginTop: 6, fontSize: 14 }}>1 point per dollar of staff confirmed spend. Minimum ${MIN_SPEND} per visit. {COOLDOWN_MIN} minute wait between scans.</div></div>
      {TIERS.map(t => (<div key={t.name} style={{ ...card, display: 'flex', justifyContent: 'space-between' }}><b>{t.name}</b><span>{t.at} points: {t.reward}</span></div>))}
      <div style={card}><b>Starter and expiry</b><div style={{ color: T.muted, fontSize: 14, marginTop: 4 }}>New members start with {p.starter} points (about {Math.round((p.starter / TIERS[0].at) * 100)}% of {TIERS[0].name}), never enough for {TIERS[0].name} on the first purchase. {p.expiry}</div>
        <div style={{ color: T.muted, fontSize: 14, marginTop: 6 }}>Points outstanding (sample): 6,420, about ${Math.round(6420 * p.costPerPoint)} at real cost.</div></div>
      <div style={card}><b>Visit rhythm and win back</b><div style={{ color: T.muted, fontSize: 14, marginTop: 4 }}>At risk after {p.atRisk} days with no visit, Lapsed after {p.lapsed} days. Set from how often a regular visits. Estimated, to be tested in the pilot.</div>
        <div style={{ color: T.muted, fontSize: 14, marginTop: 6 }}>Third visit: a zero cost badge on the pass, because the third visit is when a customer tends to become a regular.</div></div>
      <div style={card}><b>Bonuses</b><div style={{ color: T.muted, fontSize: 14, marginTop: 4 }}>Morning streak: +5 points for 3 weekday mornings. Afternoon 1.5x on Tuesday and Thursday after 2 PM.</div></div>
      <div style={card}><b>Game night</b><div style={{ color: T.muted, fontSize: 14, marginTop: 4 }}>Play earns a badge and a non cash perk, such as {p.offer}. Purchases are the only way to earn points.</div></div>
    </div>);
  if (s.tab === 'members') return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr)', gap: 10 }}>
      {s.who === 'dan' && <div style={{ ...card, borderColor: T.teal }}>Imported 40 regulars. Each starts at {p.regularStart} of {TIERS[0].at} points (60 percent of {TIERS[0].name}), not zero. Contact step: each imported regular gets one opt in request before any marketing text. Until they say yes, they only get wallet pass updates.</div>}
      {s.view === 'join' && <div style={{ ...card, borderColor: T.orange }}>QR code at the register: scan, one tap, pass saved. No app. First name and phone number, plus an optional birthday month and day. Text consent is a separate unticked box.</div>}
      {s.view === 'join' && s.consent && <div style={{ ...card, borderColor: T.teal }}>Maya ticked the text box. Saved on her member record: consent to marketing texts, time stamped {s.clock}, with the wording she saw. Opt out works any time by replying STOP. Birthday on file for 118 of 200 members (sample).</div>}
      {s.timeline.length > 0 && <div style={card}><b>Lifecycle</b>{s.timeline.map(t => <div key={t} style={{ color: T.muted, fontSize: 14, marginTop: 4 }}>{t}</div>)}</div>}
      <div style={card}><b>Segments</b>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
          {Object.entries(SEG_COUNTS).map(([k, v]) => (<span key={k} style={{ background: T.s2, borderRadius: 999, padding: '4px 12px', fontSize: 13 }}>{k} <b>{v}</b></span>))}
        </div>
        {s.sent.vip && <div style={{ marginTop: 10, color: T.green, fontSize: 14 }}>Sent to VIP (21): a perk with no cash value. Texts only go to members who ticked consent.</div>}
        {s.sent.lapsed && <div style={{ marginTop: 4, color: T.green, fontSize: 14 }}>Sent to Lapsed (36): one win back offer only.</div>}
      </div>
      {s.friend && <div style={{ ...card, borderColor: T.teal }}><b>Friend pass</b><div style={{ color: T.muted, fontSize: 14, marginTop: 4 }}>Maya shared her link. Jordan joined with a first name and phone, and staff confirmed a first purchase. Maya gets {FRIEND_POINTS} points only after that purchase. Sharing alone earns nothing, and each friend counts once.</div></div>}
      <div style={card}>{SAMPLE_MEMBERS.map(m => (<div key={m.name} style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 4, padding: '5px 0', fontSize: 14 }}><span>{m.name}</span><span style={{ color: T.muted }}>{m.seg} · {m.pts} pts · {m.note}</span></div>))}</div>
    </div>);
  if (s.tab === 'messages') return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr)', gap: 10 }}>
      <div style={{ ...card, borderColor: messagesThisWeek(s) >= WEEKLY_CAP ? T.gold : T.border }}><b>Message budget</b>
        <div style={{ color: T.muted, fontSize: 14, marginTop: 4 }}>Messages to {s.who === 'dan' ? 'Dan' : 'Maya'} this week: <b style={{ color: T.text }}>{messagesThisWeek(s)} of {WEEKLY_CAP}</b>. Quiet hours 9 PM to 8 AM: nothing is sent then. Pass updates that do not buzz the phone, like progress, do not use the allowance.</div></div>
      <div style={card}><b>Automations</b>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
          {Object.entries(s.autos).map(([k, on]) => (<span key={k} style={{ borderRadius: 999, padding: '4px 12px', fontSize: 13, background: on ? 'rgba(34,197,94,.18)' : T.s2, color: on ? T.green : T.muted, border: `1px solid ${on ? T.green : T.border}` }}>{k}: {on ? (k === 'Progress' || k === 'Reward redeemed' ? 'quiet update' : 'sent') : 'ready'}</span>))}
        </div></div>
      {s.feedback && <div style={{ ...card, borderColor: T.teal }}><b>Private feedback</b><div style={{ color: T.muted, fontSize: 14, marginTop: 4 }}>Maya, 4 of 5: "Great cookie, the line was long." Only the owner sees this. It is never posted. {FEEDBACK_POINTS} points, once a week. Not tied to a Google review.</div>
        <div style={{ color: T.muted, fontSize: 13, marginTop: 6 }}>Separate from the review ask, which is a plain text with no reward attached.</div></div>}
      {s.inbox.map(m => (<div key={m.id} style={card}><div style={{ color: T.gold, fontSize: 12, fontWeight: 700 }}>{m.kind} · {m.channel}</div><b>{m.title}</b><div style={{ color: T.muted, fontSize: 14 }}>{m.body}</div></div>))}
      <div style={{ color: T.muted, fontSize: 13 }}>Every text carries a Reply STOP line and goes only to members who ticked consent. Every email has an unsubscribe link.</div>
    </div>);
  if (s.tab === 'staff') return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr)', gap: 10 }}>
      <div style={card}><b>Cashier screen</b>
        <div style={{ marginTop: 8, display: 'grid', gap: 6, fontSize: 14 }}>
          <div>Receipt: <b>{s.staff.receipt || '...'}</b></div><div>Amount: <b>{s.staff.amount ? `$${s.staff.amount.toFixed(2)}` : '...'}</b></div>
          <div>Passcode: <b>****</b> <span style={{ color: T.muted }}>(manager or staff only)</span></div></div></div>
      <div style={{ ...card, borderColor: T.teal }}>{s.staff.result || 'Waiting for a visit'}</div>
      <div style={card}><b>Recent</b>{s.staff.log.map(l => <div key={l} style={{ color: T.muted, fontSize: 14, marginTop: 4 }}>{l}</div>)}</div>
      <StaffExtras p={p} />
    </div>);
  if (s.tab === 'pass') return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr)', gap: 10 }}>
      <div style={card}><b>Back of the pass</b><div style={{ color: T.muted, fontSize: 14, marginTop: 6 }}>Hours: {s.hours}</div>{s.note && <div style={{ color: T.muted, fontSize: 14 }}>Note: {s.note}</div>}<div style={{ color: T.muted, fontSize: 14 }}>Directions and shop link. Changes show on every pass at once.</div><div style={{ color: T.muted, fontSize: 14, marginTop: 6 }}>{p.expiry}</div></div>
      {s.thirdVisit && <div style={{ ...card, borderColor: T.teal }}>{p.thirdVisitBadge}. Zero cost, shown on the pass after the third confirmed visit.</div>}
      {s.badge && <div style={{ ...card, borderColor: T.gold }}>Game night: Maya played the shop ad and earned the {p.badge} badge and this perk: {p.offer}. No points, no cash value.</div>}
    </div>);
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr)', gap: 10 }}>
      <div style={{ ...card, color: T.gold, fontWeight: 700 }}>Illustrative numbers. Made up for a sample merchant, not results from any real business.</div>
      {RESULTS.core.map(m => (<div key={m.k} style={{ ...card, display: 'flex', justifyContent: 'space-between', gap: 8 }}><span>{m.k}</span><b style={{ color: T.teal, fontSize: 18 }}>{m.v}</b></div>))}
      <div style={card}><b>Redemption rate</b><div style={{ color: T.muted, fontSize: 14, marginTop: 4 }}>20 to 30 percent is described as healthy. A sustained 40 percent without profit growth is a warning sign.</div></div>
      <div style={card}><b>Tier mix</b><div style={{ color: T.muted, fontSize: 14, marginTop: 4 }}>{TIERS.map((t, k) => `${t.name} ${Math.round(RESULTS.tierShare[k] * 100)}%`).join(' · ')}. A top tier of roughly 2 to 5 percent is the usual target.</div></div>
      <div style={card}><b>Points outstanding</b><div style={{ color: T.muted, fontSize: 14, marginTop: 4 }}>6,420 points, about ${Math.round(6420 * p.costPerPoint)} at real cost. This is what the program owes if every member cashed in.</div></div>
      <div style={card}><b>Against a baseline</b>{RESULTS.baseline.map(m => (<div key={m.k} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, padding: '4px 0', fontSize: 14 }}><span style={{ color: T.muted }}>{m.k}</span><b>{m.v}</b></div>))}
        <div style={{ color: T.muted, fontSize: 13, marginTop: 6 }}>Where the merchant agrees, a small random group of eligible customers is held out, so the program is not credited for visits that would have happened anyway.</div></div>
    </div>);
}

function Phone({ s, p }: { s: HubState; p: Program }) {
  const SHOP = p.shop; const TIERS = p.tiers; const STARTER = p.starter;
  const who = s.who === 'dan' ? 'Dan' : 'Maya';
  const nt = nextTier(p, s.points);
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
            <div style={{ textAlign: 'left', color: T.muted, fontSize: 11, marginTop: 10 }}>First name and phone number. Birthday month and day (optional).</div>
            <div style={{ textAlign: 'left', fontSize: 11, marginTop: 8, display: 'flex', gap: 6, alignItems: 'flex-start' }}><span style={{ border: `1px solid ${T.muted}`, borderRadius: 3, width: 12, height: 12, flex: '0 0 12px', textAlign: 'center', lineHeight: '12px', color: T.green }}>{s.consent ? 'x' : ''}</span><span style={{ color: T.muted }}>Yes, text me offers and reminders from {SHOP}. Message and data rates may apply. Reply STOP any time. Optional, unticked until the customer ticks it.</span></div>
            <div style={{ textAlign: 'left', color: T.muted, fontSize: 10, marginTop: 6 }}>We keep your name, phone and birthday to run your rewards and send the texts you chose. Opt out works any time.</div></div>)}
        {s.view === 'front' && (
          <div style={{ background: 'linear-gradient(160deg,#3b2a1d,#1b1410)', borderRadius: 18, padding: 14, border: `1px solid ${T.border}`, marginTop: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: T.muted }}><span>{SHOP}</span><span>{tierOf(p, s.points)}</span></div>
            <div style={{ fontSize: 34, fontWeight: 800, margin: '8px 0' }}>{s.points} <span style={{ fontSize: 14, color: T.muted }}>points</span></div>
            <div style={{ fontSize: 13 }}>{who}</div>
            <div style={{ height: 8, background: 'rgba(255,255,255,.12)', borderRadius: 4, marginTop: 10 }}><div style={{ width: `${pct}%`, height: 8, background: T.orange, borderRadius: 4 }} /></div>
            <div style={{ fontSize: 12, color: T.muted, marginTop: 6 }}>{nt ? `${nt.at - s.points} points to ${nt.reward}` : 'Top tier reached'}</div>
            {s.redeemed && <div style={{ marginTop: 8, color: T.green, fontSize: 13, fontWeight: 700 }}>{TIERS[0].reward.replace(/^a /, '').replace(/^./, c => c.toUpperCase())} used. Code expired.</div>}
            {s.thirdVisit && <div style={{ marginTop: 6, color: T.teal, fontSize: 12, fontWeight: 700 }}>{p.thirdVisitBadge}</div>}
            {s.badge && <div style={{ marginTop: 8, color: T.gold, fontSize: 13, fontWeight: 700 }}>Badge: {p.badge}</div>}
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
  const [prog, setProg] = useState<Program>(SAMPLE);
  const scenes = useMemo(() => buildScenes(prog), [prog]);
  const s = stateAt(i, prog);

  useEffect(() => { const q = Number(new URLSearchParams(window.location.search).get('scene')); if (q >= 1 && q <= SCENE_COUNT) setI(q - 1); setV(voiceOn()); setProg(loadHubProgram()); return () => stopVoice(); }, []);

  const go = useCallback((n: number) => { run.current++; stopVoice(); setPlaying(false); setI(Math.max(0, Math.min(SCENE_COUNT - 1, n))); }, []);
  const play = useCallback(async (from: number) => {
    const id = ++run.current; setPlaying(true);
    for (let k = from; k < SCENE_COUNT; k++) {
      if (run.current !== id) return;
      setI(k);
      const talk = !prog.custom;
      if (talk) await speak(AUDIO_FOR_SCENE[k]);
      if (run.current !== id) return;
      await new Promise(r => setTimeout(r, talk && voiceOn() ? 900 : 4500));
    }
    if (run.current === id) setPlaying(false);
  }, [prog]);
  const pause = () => { run.current++; stopVoice(); setPlaying(false); };
  const n = narration[i];

  return (
    <div style={{ background: T.bg, color: T.text, fontFamily: 'system-ui, sans-serif' }}>
      <div role="note" style={{ background: T.s2, color: T.gold, fontSize: 12, fontWeight: 700, padding: '4px 10px', textAlign: 'center' }}>Sample data. {prog.custom ? `${prog.shop} is built from the designer answers. Counts and results are illustrative.` : `${prog.shop} is a made up coffee shop.`} Not a live merchant.</div>
      <div style={{ padding: '12px 16px', display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', borderBottom: `1px solid ${T.border}` }}>
        <a href="/" style={{ ...btn, textDecoration: 'none' }}>&larr; Back to home</a>
        <b style={{ marginRight: 'auto' }}>Arenza Loyalty Hub</b>
        <button style={btn} onClick={() => go(i - 1)} disabled={i === 0}>Back</button>
        {playing ? <button style={{ ...btn, background: T.orange }} onClick={pause}>Pause</button> : <button style={{ ...btn, background: T.orange }} onClick={() => play(i)}>Play</button>}
        <button style={btn} onClick={() => go(i + 1)} disabled={i === SCENE_COUNT - 1}>Next</button>
        <button style={btn} onClick={() => go(0)}>Reset</button>
        {!prog.custom && <button style={btn} aria-pressed={voice} onClick={() => { setVoice(!voice); setV(!voice); }}>Voice {voice ? 'on' : 'off'}</button>}
      </div>
      <div style={{ padding: '12px 16px', maxWidth: 980, margin: '0 auto' }}>
        <div style={{ display: 'flex', gap: 4, marginBottom: 10 }}>{scenes.map((_, k) => (<button key={k} aria-label={`Scene ${k + 1}`} onClick={() => go(k)} style={{ flex: 1, height: 6, border: 0, borderRadius: 3, cursor: 'pointer', background: k === i ? T.orange : k < i ? T.teal : T.s2 }} />))}</div>
        <div style={{ ...card, marginBottom: 14 }}>
          <div style={{ color: T.orange, fontWeight: 800, fontSize: 12 }}>SCENE {i + 1} OF {scenes.length} · {s.clock}</div>
          <div style={{ fontWeight: 800, fontSize: 18, margin: '2px 0 4px' }}>{n.title}</div>
          {prog.custom && <div style={{ color: T.teal, fontSize: 13, marginBottom: 4 }}>Showing your program, {prog.shop}. The phone and console use your answers. The narration below and the member counts describe the sample coffee shop, and the voice over is off.</div>}
          <div style={{ color: T.muted, fontSize: 14 }}>{n.text}</div>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20, alignItems: 'flex-start', justifyContent: 'center' }}>
          <div style={{ flex: '1 1 300px', minWidth: 0 }}>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>{TABS.map(t => (<span key={t.id} style={{ padding: '5px 12px', borderRadius: 999, fontSize: 13, fontWeight: 700, background: s.tab === t.id ? T.orange : T.s2, color: s.tab === t.id ? '#fff' : T.muted }}>{t.label}</span>))}</div>
            <Console s={s} p={prog} />
          </div>
          <div style={{ flex: '0 0 auto' }}><Phone s={s} p={prog} /></div>
        </div>
        <div style={{ textAlign: 'center', color: T.muted, fontSize: 12, margin: '18px 0' }}>Play earns badges and non cash perks only. Terms are open. Wallet pass first: no app to download. <a href="/game/designer" style={{ color: T.teal }}>{prog.custom ? 'Change your program' : 'Design your own program'}</a> · <a href="/" style={{ color: T.teal }}>Back to the landing page</a></div>
      </div>
    </div>
  );
}
