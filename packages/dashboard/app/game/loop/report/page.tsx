'use client';
import { useEffect, useMemo, useState } from 'react';
import { T } from '../lib/theme';
import { clearLoopEvents, readLoopEvents, type LoopLogEvent } from '../lib/events';
import { tally } from '../lib/machine';

export default function LoopReport() {
  const [events, setEvents] = useState<LoopLogEvent[]>([]);
  useEffect(() => { setEvents(readLoopEvents()); }, []);
  const sessions = useMemo(() => {
    const by = new Map<string, LoopLogEvent[]>();
    events.forEach(e => by.set(e.sessionId, [...(by.get(e.sessionId) ?? []), e]));
    return Array.from(by.entries()).map(([id, ev]) => ({ id, ts: ev[0].ts, t: tally(ev) }));
  }, [events]);
  const total = tally(events);
  const th: React.CSSProperties = { textAlign: 'left', padding: '8px 10px', color: T.muted, fontSize: 12, borderBottom: `1px solid ${T.border}` };
  const td: React.CSSProperties = { padding: '8px 10px', fontSize: 14, color: T.text, borderBottom: `1px solid ${T.border}` };
  const cols: [string, keyof ReturnType<typeof tally>][] = [['Joined', 'joins'], ['Offers shown', 'shown'], ['Saved', 'saved'], ['Tasks', 'tasks'], ['Confirmed visits', 'confirmed'], ['Next morning', 'second'], ['Denied', 'denied'], ['Billed visits', 'billed']];
  return (
    <div style={{ padding: 24, height: '100%', overflowY: 'auto', fontFamily: 'Inter, system-ui, sans-serif', color: T.text }}>
      <div style={{ background: T.surface2, color: T.gold, padding: 10, borderRadius: 10, fontSize: 14, marginBottom: 16 }}>Sample data from demo sessions in this browser, not real viewers.</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
        <h1 style={{ fontSize: 20, margin: 0 }}>Game night demo report</h1>
        <button onClick={() => { clearLoopEvents(); setEvents([]); }} style={{ background: T.surface2, color: T.text, border: `1px solid ${T.border}`, borderRadius: 10, minHeight: 44, padding: '0 14px', fontWeight: 700, cursor: 'pointer' }}>Clear</button>
      </div>
      <div style={{ color: T.muted, fontSize: 14, marginBottom: 12 }}>Billed visits always equal confirmed visits. Saves, taps and tasks are never billed.</div>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ borderCollapse: 'collapse', minWidth: 760 }}>
          <thead><tr><th style={th}>Session</th>{cols.map(c => <th key={c[0]} style={th}>{c[0]}</th>)}</tr></thead>
          <tbody>
            {sessions.map(s => <tr key={s.id}><td style={td}>{new Date(s.ts).toLocaleString()}</td>{cols.map(c => <td key={c[0]} style={td}>{s.t[c[1]]}</td>)}</tr>)}
            <tr><td style={{ ...td, fontWeight: 800 }}>All sessions</td>{cols.map(c => <td key={c[0]} style={{ ...td, fontWeight: 800 }}>{total[c[1]]}</td>)}</tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
