import { T } from '../lib/theme';
import type { Action } from '../lib/types';
import { BEATS } from '../lib/runOfShow';
import { cfg, makeToken } from '../lib/useLoop';
import { setVoice, speak, voiceOn } from '../lib/narrator';
import { useEffect, useState } from 'react';
import { card, ghost, label, primary } from './ui';

interface Props {
  dispatch: (a: Action) => void;
  beatIndex: number; setBeatIndex: (n: number) => void;
  auto: boolean; onAuto: () => void; onStop: () => void;
}

export function DirectorPanel({ dispatch, beatIndex, setBeatIndex, auto, onAuto, onStop }: Props) {
  const [voice, setV] = useState(true);
  useEffect(() => { setV(voiceOn()); }, []);
  const run = (i: number) => { BEATS[i].actions().forEach(dispatch); void speak(i); setBeatIndex(Math.min(i + 1, BEATS.length)); };
  const done = beatIndex >= BEATS.length;
  return (
    <div style={{ ...card, marginBottom: 0 }}>
      <div style={label}>Director panel</div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
        <button style={{ ...primary, flex: 1 }} disabled={done || auto} onClick={() => run(beatIndex)}>{done ? 'Story finished' : `Next: ${BEATS[beatIndex].label}`}</button>
      </div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
        {!auto ? <button style={ghost} onClick={onAuto}>Run all</button> : <button style={ghost} onClick={onStop}>Stop</button>}
        <button style={ghost} onClick={() => dispatch({ type: 'final', branch: 'loss', token: makeToken(cfg.morning.merchant) })}>Final: loss</button>
        <button style={ghost} aria-pressed={voice} onClick={() => { setVoice(!voice); setV(!voice); }}>{voice ? 'Voice over: on' : 'Voice over: off'}</button>
        <button style={ghost} onClick={() => { dispatch({ type: 'reset' }); setBeatIndex(0); }}>Reset</button>
      </div>
      <ol style={{ margin: 0, paddingLeft: 20, color: T.muted, fontSize: 13, lineHeight: 1.7 }}>
        {BEATS.map((b, i) => (
          <li key={b.label} style={{ color: i === beatIndex ? T.text : i < beatIndex ? T.green : T.muted, fontWeight: i === beatIndex ? 800 : 500 }}>
            <button onClick={() => run(i)} style={{ background: 'none', border: 'none', color: 'inherit', font: 'inherit', cursor: 'pointer', padding: '2px 0', textAlign: 'left' }}>{b.label}</button>
          </li>
        ))}
      </ol>
    </div>
  );
}
