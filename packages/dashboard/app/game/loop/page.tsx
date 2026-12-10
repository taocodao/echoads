'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { IPhoneFrame } from '../components/IPhoneFrame';
import { T } from './lib/theme';
import { useLoop } from './lib/useLoop';
import { BEATS, cancelLate, runBeat, type Tab } from './lib/runOfShow';
import { speak, stopVoice } from './lib/narrator';
import { SampleBanner } from './components/SampleBanner';
import { TwoScreen } from './components/TwoScreen';
import { DirectorPanel } from './components/DirectorPanel';
import { StaffPane } from './components/StaffPane';
import { SponsorConsole } from './components/SponsorConsole';
import { Fx } from './components/Fx';

type Role = 'stage' | 'fan' | 'staff' | 'sponsor';

export default function LoopPage() {
  const { state, dispatch } = useLoop();
  const [role, setRole] = useState<Role | null>(null);
  const [beatIndex, setBeatIndex] = useState(0);
  const [auto, setAuto] = useState(false);
  const [forceTab, setForceTab] = useState<{ tab: Tab; n: number } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const idx = useRef(0);
  const runId = useRef(0);

  // Plays one beat: actions, voice over, caption and the phone tab it belongs to.
  const play = useCallback((i: number): Promise<void> => {
    runBeat(i, dispatch);
    setForceTab({ tab: BEATS[i].tab, n: Date.now() });
    idx.current = i + 1;
    setBeatIndex(i + 1);
    // Wait for the voice clip and for the beat's own follow-up actions, whichever is longer.
    const minMs = Math.max(2500, ...(BEATS[i].late ?? []).map(l => l.ms + 1800));
    return Promise.all([speak(i), new Promise<void>(r => setTimeout(r, minMs))]).then(() => undefined);
  }, [dispatch]);

  const stop = useCallback(() => { runId.current += 1; stopVoice(); setAuto(false); if (timer.current) clearTimeout(timer.current); timer.current = null; }, []);
  const step = useCallback(() => {
    if (idx.current >= BEATS.length) { setAuto(false); return; }
    const gen = ++runId.current;
    void play(idx.current).then(() => {
      if (gen !== runId.current) return;
      timer.current = setTimeout(step, 1500);
    });
  }, [play]);
  const start = useCallback(() => {
    runId.current += 1; stopVoice(); cancelLate();
    dispatch({ type: 'reset' });
    idx.current = 0; setBeatIndex(0); setAuto(true);
    timer.current = setTimeout(step, 600);
  }, [dispatch, step]);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const r = q.get('role');
    setRole(r === 'fan' || r === 'staff' || r === 'sponsor' ? r : window.innerWidth >= 1100 ? 'stage' : 'fan');
    if (q.get('auto') === '1') start();
    return () => { if (timer.current) clearTimeout(timer.current); cancelLate(); stopVoice(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!role) return null;
  const cur = beatIndex > 0 ? BEATS[beatIndex - 1] : null;
  const caption = cur ? { n: beatIndex, total: BEATS.length, title: cur.title, text: cur.text } : null;
  const shell: React.CSSProperties = { height: '100%', overflowY: 'auto', background: T.bg, fontFamily: 'Inter, system-ui, sans-serif', color: T.text };
  const glow = (on: boolean): React.CSSProperties => (on ? { outline: '3px solid rgba(255,107,53,.9)', outlineOffset: 2, borderRadius: 14, animation: 'loopGlow 1.2s infinite' } : {});

  if (role === 'fan') {
    return (
      <div style={{ ...shell, display: 'flex', flexDirection: 'column' }}>
        <Fx />
        <SampleBanner />
        <IPhoneFrame points={0}><TwoScreen state={state} dispatch={dispatch} caption={caption} forceTab={forceTab} /></IPhoneFrame>
      </div>
    );
  }
  if (role === 'staff' || role === 'sponsor') {
    return (
      <div style={shell}>
        <Fx />
        <SampleBanner />
        <div style={{ maxWidth: 480, margin: '0 auto', padding: 12 }}>
          {role === 'staff' ? <StaffPane state={state} dispatch={dispatch} /> : <SponsorConsole state={state} />}
        </div>
      </div>
    );
  }
  const col: React.CSSProperties = { flex: '1 1 340px', minWidth: 320, maxWidth: 460, display: 'flex', flexDirection: 'column', gap: 12 };
  return (
    <div style={shell}>
      <Fx />
      <SampleBanner />
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, padding: 16, justifyContent: 'center', alignItems: 'flex-start' }}>
        <div style={col}>
          <DirectorPanel dispatch={dispatch} beatIndex={beatIndex} setBeatIndex={n => { idx.current = n; setBeatIndex(n); }} onRun={i => { void play(i); }} auto={auto} onAuto={start} onStop={stop} />
        </div>
        <div style={{ ...col, flex: '0 0 420px', height: 'min(800px, calc(100vh - 110px))', border: `3px solid ${cur?.look === 'phone' ? T.orange : '#3a3a3a'}`, borderRadius: 40, overflow: 'hidden', background: T.bg, transition: 'border-color .3s' }}>
          <TwoScreen state={state} dispatch={dispatch} caption={caption} forceTab={forceTab} />
        </div>
        <div style={col}>
          <div style={glow(cur?.look === 'counter')}><StaffPane state={state} dispatch={dispatch} /></div>
          <div style={glow(cur?.look === 'report')}><SponsorConsole state={state} /></div>
        </div>
      </div>
    </div>
  );
}
