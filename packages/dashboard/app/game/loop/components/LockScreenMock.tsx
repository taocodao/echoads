import { T } from '../lib/theme';
import { cfg } from '../lib/useLoop';
import type { PassOffer } from '../lib/types';

export function LockScreenMock({ offer }: { offer: PassOffer }) {
  return (
    <div style={{ background: 'linear-gradient(160deg,#1c2340,#0d0f14)', borderRadius: 18, padding: 14, border: `1px solid ${T.border}`, marginBottom: 10 }}>
      <div style={{ textAlign: 'center', color: T.muted, fontSize: 12, fontWeight: 700 }}>Next morning, 7:30 AM</div>
      <div style={{ textAlign: 'center', fontSize: 34, fontWeight: 800, color: T.text, margin: '2px 0 10px' }}>7:30</div>
      <div style={{ background: 'rgba(255,255,255,.12)', borderRadius: 14, padding: 10 }}>
        <div style={{ fontSize: 12, color: T.muted, fontWeight: 700 }}>{cfg.merchants[offer.merchant].name} · Mock message</div>
        <div style={{ fontWeight: 800, color: T.text, marginTop: 2 }}>{offer.title}</div>
        <div style={{ color: T.text, fontSize: 14 }}>{offer.detail}</div>
      </div>
    </div>
  );
}
