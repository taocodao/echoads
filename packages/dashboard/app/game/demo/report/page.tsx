'use client';
import { useEffect, useMemo, useState } from 'react';
import config from '../demo.config.json';
import type { DemoConfig } from '../lib/types';
import { readEvents, type DemoEvent } from '../lib/events';
import { download } from '../lib/actions';
import { T } from '../lib/theme';

const cfg = config as unknown as DemoConfig;
const TAPS = ['claim', 'link_open', 'save_address', 'join', 'call', 'calendar_add'] as const;

export default function ReportPage() {
  const [events, setEvents] = useState<DemoEvent[]>([]);
  useEffect(() => { setEvents(readEvents()); }, []);

  const rows = useMemo(() => cfg.ads.map(ad => {
    const ev = events.filter(e => e.adId === ad.id);
    const sessions = (k: string) => new Set(ev.filter(e => e.kind === k).map(e => e.sessionId));
    const starts = sessions('ad_start');
    const acted = new Set(ev.filter(e => (TAPS as readonly string[]).includes(e.kind)).map(e => e.sessionId));
    const taps = Object.fromEntries(TAPS.map(k => [k, ev.filter(e => e.kind === k).length]));
    return {
      brand: ad.brand, starts: starts.size, spots: sessions('spot_complete').size, views: sessions('cta_view').size,
      taps, rate: starts.size ? Math.round((acted.size / starts.size) * 100) : 0,
    };
  }), [events]);

  const exportCsv = () => {
    const head = ['ad', 'starts', 'spot_completions', 'button_views', ...TAPS, 'any_action_rate_pct'];
    const lines = rows.map(r => [`"${r.brand}"`, r.starts, r.spots, r.views, ...TAPS.map(k => r.taps[k]), r.rate].join(','));
    download('arenza-demo-report.csv', [head.join(','), ...lines].join('\n'), 'text/csv');
  };

  const th: React.CSSProperties = { textAlign: 'left', padding: '8px 10px', color: T.muted, fontSize: 12, borderBottom: `1px solid ${T.border}` };
  const td: React.CSSProperties = { padding: '8px 10px', fontSize: 14, color: T.text, borderBottom: `1px solid ${T.border}` };
  return (
    <div style={{ padding: 24, height: '100%', overflowY: 'auto', fontFamily: 'Inter, system-ui, sans-serif', color: T.text }}>
      <div style={{ background: T.surface2, color: T.gold, padding: 10, borderRadius: 10, fontSize: 14, marginBottom: 16 }}>
        These numbers come from demo sessions in this browser, not real viewers.
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
        <h1 style={{ fontSize: 20, margin: 0 }}>Demo report</h1>
        <button onClick={exportCsv} style={{ background: T.teal, color: '#04211d', border: 'none', borderRadius: 10, minHeight: 44, padding: '0 14px', fontWeight: 800, cursor: 'pointer' }}>Export CSV</button>
      </div>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ borderCollapse: 'collapse', minWidth: 760 }}>
          <thead><tr>
            {['Ad', 'Starts', 'Spot done', 'Buttons seen', 'Claim', 'Link', 'Address', 'Join', 'Call', 'Calendar', 'Any action'].map(h => <th key={h} style={th}>{h}</th>)}
          </tr></thead>
          <tbody>
            {rows.map(r => (
              <tr key={r.brand}>
                <td style={td}>{r.brand}</td><td style={td}>{r.starts}</td><td style={td}>{r.spots}</td><td style={td}>{r.views}</td>
                {TAPS.map(k => <td key={k} style={td}>{r.taps[k]}</td>)}
                <td style={td}>{r.rate}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
