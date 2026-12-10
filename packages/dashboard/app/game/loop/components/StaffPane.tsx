'use client';
import { useState } from 'react';
import { T } from '../lib/theme';
import { cfg } from '../lib/useLoop';
import { validateToken } from '../../lib/qrToken';
import type { Action, LoopState } from '../lib/types';
import { card, ghost, green, label, primary } from './ui';

export function StaffPane({ state, dispatch }: { state: LoopState; dispatch: (a: Action) => void }) {
  const [pin, setPin] = useState('');
  const open = state.offers.filter(o => o.status === 'claimed' && (o.day === 2) === (state.phase === 'morning'));
  const [sel, setSel] = useState<string | null>(null);
  const cur = open.find(o => o.id === sel) ?? open[0];
  const passOk = cur ? validateToken(cur.token).valid : false;
  const denial = state.denials.length ? state.denials[state.denials.length - 1] : null;
  const fresh = denial && Date.now() - denial.t < 8000;
  return (
    <div style={{ ...card, marginBottom: 0 }}>
      <div style={label}>Counter device (staff)</div>
      {!cur ? <div style={{ color: T.muted }}>Counter ready. Waiting for a fan pass.</div> : (
        <>
          {open.length > 1 && (
            <select value={cur.id} onChange={e => setSel(e.target.value)} style={{ width: '100%', minHeight: 44, background: T.surface2, color: T.text, border: `1px solid ${T.border}`, borderRadius: 10, marginBottom: 8, padding: '0 8px' }}>
              {open.map(o => <option key={o.id} value={o.id}>{cfg.merchants[o.merchant].name}: {o.title}</option>)}
            </select>
          )}
          <div style={{ color: T.text, fontWeight: 700 }}>{cfg.merchants[cur.merchant].name}</div>
          <div style={{ color: T.muted, fontSize: 14, marginBottom: 6 }}>{cur.title}</div>
          <div style={{ color: passOk ? T.green : T.red, fontSize: 13, fontWeight: 700, marginBottom: 8 }}>{passOk ? 'Pass check: valid' : 'Pass check: expired, ask the fan to refresh'}</div>
          <button style={{ ...green, width: '100%', marginBottom: 8 }} onClick={() => dispatch({ type: 'confirm_visit', offerId: cur.id, method: 'tap', passOk })}>Confirm visit</button>
          <div style={{ display: 'flex', gap: 8 }}>
            <input value={pin} onChange={e => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))} inputMode="numeric" placeholder="PIN" aria-label="PIN"
              style={{ flex: 1, minHeight: 44, background: T.surface2, color: T.text, border: `1px solid ${T.border}`, borderRadius: 10, padding: '0 10px', fontSize: 16 }} />
            <button style={primary} onClick={() => { dispatch({ type: 'confirm_visit', offerId: cur.id, method: 'pin', pin, passOk }); setPin(''); }}>Enter PIN</button>
          </div>
          <div style={{ color: T.muted, fontSize: 12, marginTop: 4 }}>Demo PIN: {cfg.pin}</div>
        </>
      )}
      {fresh && denial && <div role="alert" key={denial.t} style={{ animation: 'loopShake .4s', marginTop: 10, background: 'rgba(239,68,68,.15)', color: T.red, borderRadius: 10, padding: 10, fontWeight: 700, fontSize: 14 }}>{cfg.denials[denial.reason] ?? 'Denied.'}</div>}
      {state.confirms.length > 0 && (
        <div style={{ marginTop: 12 }}>
          <div style={label}>Confirmed tonight</div>
          {state.confirms.map((c, i) => <div key={i} style={{ color: T.text, fontSize: 14, animation: 'loopFlash 1.6s ease-out', borderRadius: 6, padding: '2px 4px' }}>{cfg.merchants[c.merchant].name} ({c.method === 'pin' ? 'PIN' : 'tap'}, {c.day === 2 ? 'next morning' : 'game night'})</div>)}
        </div>
      )}
      <div style={{ marginTop: 10 }}><button style={ghost} onClick={() => dispatch({ type: 'go_counter' })}>Fan arrives at counter</button></div>
    </div>
  );
}
