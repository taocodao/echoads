'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { IPhoneFrame } from '../components/IPhoneFrame';
import { T } from './lib/theme';
import { useLoop } from './lib/useLoop';
import { BEATS } from './lib/runOfShow';
import { speak, stopVoice } from './lib/narrator';
import { SampleBanner } from './components/SampleBanner';
import { StreamWindow } from './components/StreamWindow';
import { DirectorPanel } from './components/DirectorPanel';
import { FanPhone } from './components/FanPhone';
import { StaffPane } from './components/StaffPane';
import { SponsorConsole } from './components/SponsorConsole';

type Role = 'stage' | 'fan' | 'staff' | 'sponsor';

export default function LoopPage() {
  const { state, dispatch } = useLoop();
  const [role, setRole] = useState<Role | null>(null);
  const [beatIndex, setBeatIndex] = useState(0);
  const [auto, setAuto] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const idx = useRef(0);
  const runId = useRef(0);

  const stop = useCallback(() => { runId.current += 1; stopVoice(); setAuto(false); if (timer.current) clearTimeout(timer.current); timer.current = null; }, []);
  const step = useCallback(() => {
    if (idx.current >= BEATS.length) { setAuto(false); return; }
    const i = idx.current;
    const b = BEATS[i];
    b.actions().forEach(dispatch);
    idx.current += 1;
    setBeatIndex(idx.current);
    const gen = ++runId.current;
    void speak(i).then(() => {
      if (gen !== runId.current) return;
      timer.current = setTimeout(step, Math.min(b.delay, 1200) + 500);
    });
  }, [dispatch]);
  const start = useCallback(() => {
    dispatch({ type: 'reset' });
    idx.current = 0; setBeatIndex(0); setAuto(true);
    timer.current = setTimeout(step, 600);
  }, [dispatch, step]);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const r = q.get('role');
    setRole(r === 'fan' || r === 'staff' || r === 'sponsor' ? r : window.innerWidth >= 1100 ? 'stage' : 'fan');
    if (q.get('auto') === '1') start();
    return () => { if (timer.current) clearTimeout(timer.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!role) return null;
  const shell: React.CSSProperties = { height: '100%', overflowY: 'auto', background: T.bg, fontFamily: 'Inter, system-ui, sans-serif', color: T.text };

  if (role === 'fan') {
    return (
      <div style={{ ...shell, display: 'flex', flexDirection: 'column' }}>
        <SampleBanner />
        <IPhoneFrame points={0}><FanPhone state={state} dispatch={dispatch} /></IPhoneFrame>
      </div>
    );
  }
  if (role === 'staff' || role === 'sponsor') {
    return (
      <div style={shell}>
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
      <SampleBanner />
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, padding: 16, justifyContent: 'center', alignItems: 'flex-start' }}>
        <div style={col}>
          <StreamWindow state={state} />
          <DirectorPanel dispatch={dispatch} beatIndex={beatIndex} setBeatIndex={n => { idx.current = n; setBeatIndex(n); }} auto={auto} onAuto={start} onStop={stop} />
        </div>
        <div style={{ ...col, flex: '0 0 390px', height: 760, border: `3px solid #3a3a3a`, borderRadius: 40, overflow: 'hidden', background: T.bg }}>
          <FanPhone state={state} dispatch={dispatch} />
        </div>
        <div style={col}>
          <StaffPane state={state} dispatch={dispatch} />
          <SponsorConsole state={state} />
        </div>
      </div>
    </div>
  );
}
