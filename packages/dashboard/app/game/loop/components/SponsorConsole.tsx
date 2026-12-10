'use client';
import { useMemo, useState } from 'react';
import { T } from '../lib/theme';
import { cfg } from '../lib/useLoop';
import { tally } from '../lib/machine';
import { loopSessionId, readLoopEvents } from '../lib/events';
import type { LoopState } from '../lib/types';
import { card, chip, ghost, label, primary } from './ui';

export function SponsorConsole({ state }: { state: LoopState }) {
  const [goal, setGoal] = useState<string | null>(null);
  const [drafted, setDrafted] = useState(false);
  const t = useMemo(() => {
    const sid = loopSessionId();
    return tally(readLoopEvents().filter(e => e.sessionId === sid));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);
  const shown = t.shown + state.offers.filter(o => o.source === 'pick').length;
  const prop = goal ? cfg.composer.proposals[goal] : null;
  const rows: [string, number][] = [['Offers shown', shown], ['Tasks done', t.tasks], ['Saved to pass', t.saved], ['Confirmed visits', t.confirmed], ['Next-morning visits', t.second]];
  const max = Math.max(1, ...rows.map(r => r[1]));
  return (
    <div style={{ ...card, marginBottom: 0 }}>
      <div style={label}>Sponsor console</div>
      <div style={{ color: T.muted, fontSize: 13, marginBottom: 6 }}>What do you want more of?</div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
        {cfg.composer.goals.map(g => <button key={g} onClick={() => { setGoal(g); setDrafted(false); }} style={{ ...ghost, minHeight: 44, borderColor: goal === g ? T.teal : T.border }}>{g}</button>)}
      </div>
      <button style={{ ...primary, width: '100%' }} disabled={!goal} onClick={() => setDrafted(true)}>Draft my offer</button>
      {drafted && prop && (
        <div style={{ background: T.surface2, borderRadius: 10, padding: 10, marginTop: 8, color: T.text, fontSize: 14 }}>
          <div style={{ marginBottom: 4 }}><span style={chip(T.gold)}>Scripted example, not a live model</span></div>
          <div><b>Trigger:</b> {prop.trigger}</div>
          <div><b>Boost ladder:</b> {prop.ladder}</div>
          <div><b>{prop.pick}</b></div>
        </div>
      )}
      <div style={{ ...label, marginTop: 14 }}>Live report</div>
      {rows.map(([k, v]) => (
        <div key={k} style={{ marginBottom: 6 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: T.text, fontSize: 14 }}><span>{k}</span><b>{v}</b></div>
          <div style={{ height: 6, background: T.surface2, borderRadius: 3 }}><div style={{ width: `${(v / max) * 100}%`, height: '100%', background: k === 'Confirmed visits' ? T.green : T.teal, borderRadius: 3, transition: 'width .6s' }} /></div>
        </div>
      ))}
      <div style={{ color: T.text, fontWeight: 800, marginTop: 8 }}>Billed visits: {t.billed}</div>
      <div style={{ color: T.muted, fontSize: 13 }}>Only visits confirmed at the counter are counted. Saves, taps and tasks are free. Cheat attempts denied: {t.denied}.</div>
      <a href="/game/loop/report" style={{ color: T.teal, fontSize: 14, display: 'inline-block', marginTop: 8 }}>Open the full report</a>
    </div>
  );
}
