import { T } from '../lib/theme';
import { cfg } from '../lib/useLoop';

export function SampleBanner() {
  return (
    <div role="note" style={{ background: T.surface2, color: T.gold, fontSize: 12, fontWeight: 700, padding: '4px 10px', textAlign: 'center', flexShrink: 0 }}>
      {cfg.sampleLabel}
    </div>
  );
}
