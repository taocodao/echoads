'use client';
import type { ReactNode } from 'react';
import { T } from '../lib/theme';
import type { SavedCard, SavedOffer, SavedPlace } from '../lib/types';

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,.6)', zIndex: 20, display: 'flex', alignItems: 'flex-end' }} onClick={onClose}>
      <div onClick={e => e.stopPropagation()} role="dialog" aria-label={title}
        style={{ width: '100%', maxHeight: '100%', overflowY: 'auto', background: T.surface, borderTop: `1px solid ${T.border}`, borderRadius: '18px 18px 0 0', padding: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <div style={{ fontSize: 16, fontWeight: 800, color: T.text }}>{title}</div>
          <button onClick={onClose} aria-label="Close" style={{ ...ghost, minHeight: 44, minWidth: 44 }}>Close</button>
        </div>
        {children}
      </div>
    </div>
  );
}

export const ghost: React.CSSProperties = {
  background: 'transparent', border: `1px solid ${T.border}`, color: T.text, borderRadius: 10,
  fontSize: 13, fontWeight: 600, cursor: 'pointer', padding: '0 12px',
};
export const primary: React.CSSProperties = {
  background: T.teal, border: 'none', color: '#04211d', borderRadius: 10, minHeight: 44,
  fontSize: 14, fontWeight: 800, cursor: 'pointer', padding: '0 14px',
};

export function AboutSheet({ onClose }: { onClose: () => void }) {
  return (
    <Sheet title="About this demo" onClose={onClose}>
      <p style={p}>This is a private prototype. Arenza is waiting for permission to use the game video and the sponsor spots.</p>
      <p style={p}>No business, school or producer has agreed to any offer shown here. Nothing in this demo can be redeemed.</p>
      <p style={p}>No personal information is collected. Everything you save stays in this browser.</p>
    </Sheet>
  );
}

const p: React.CSSProperties = { color: T.text, fontSize: 14, lineHeight: 1.5, margin: '0 0 10px' };

export function ClaimSheet({ brand, title, detail, code, onClose }: { brand: string; title: string; detail: string; code: string; onClose: () => void }) {
  return (
    <Sheet title={brand} onClose={onClose}>
      <span style={{ background: T.surface2, color: T.muted, fontSize: 12, padding: '3px 8px', borderRadius: 8 }}>Demo, simulated</span>
      <div style={{ fontSize: 18, fontWeight: 800, color: T.text, margin: '10px 0 4px' }}>{title}</div>
      <p style={{ ...p, color: T.muted }}>{detail}</p>
      <div style={{ border: `2px dashed ${T.teal}`, borderRadius: 12, padding: 14, textAlign: 'center', fontSize: 22, fontWeight: 900, letterSpacing: 2, color: T.teal }}>{code}</div>
      <p style={{ ...p, color: T.muted, marginTop: 10 }}>Show this to staff to redeem (demo only)</p>
    </Sheet>
  );
}

export function JoinSheet({ brand, program, perk, joined, onJoin, onClose }: { brand: string; program: string; perk: string; joined: boolean; onJoin: () => void; onClose: () => void }) {
  return (
    <Sheet title={program} onClose={onClose}>
      <p style={p}>{brand} loyalty card, shown as an example.</p>
      <p style={{ ...p, color: T.muted }}>{perk}</p>
      <button onClick={onJoin} disabled={joined} style={{ ...primary, width: '100%', opacity: joined ? 0.6 : 1 }}>{joined ? 'Joined (demo)' : 'Join (demo)'}</button>
    </Sheet>
  );
}

function Section({ title, count, children }: { title: string; count: number; children: ReactNode }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ fontSize: 12, fontWeight: 800, color: T.muted, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6 }}>{title} ({count})</div>
      {count === 0 ? <div style={{ fontSize: 13, color: T.faint }}>Nothing saved yet.</div> : children}
    </div>
  );
}

function Row({ brand, line, ts, onRemove }: { brand: string; line: string; ts: number; onRemove: () => void }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: T.surface2, borderRadius: 10, padding: '8px 10px', marginBottom: 6 }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 14, fontWeight: 700, color: T.text }}>{brand}</div>
        <div style={{ fontSize: 13, color: T.muted }}>{line}</div>
        <div style={{ fontSize: 12, color: T.faint }}>Saved {new Date(ts).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</div>
      </div>
      <button onClick={onRemove} style={{ ...ghost, minHeight: 44 }}>Remove</button>
    </div>
  );
}

export function DemoWallet(props: {
  offers: SavedOffer[]; places: SavedPlace[]; cards: SavedCard[];
  removeOffer: (id: string) => void; removePlace: (id: string) => void; removeCard: (id: string) => void; reset: () => void;
}) {
  return (
    <div style={{ padding: 14, overflowY: 'auto', height: '100%' }}>
      <div style={{ fontSize: 18, fontWeight: 800, color: T.text, marginBottom: 12 }}>Wallet</div>
      <Section title="Offers" count={props.offers.length}>
        {props.offers.map(o => <Row key={o.id} brand={o.brand} line={`${o.title}, ${o.code}`} ts={o.ts} onRemove={() => props.removeOffer(o.id)} />)}
      </Section>
      <Section title="Places" count={props.places.length}>
        {props.places.map(o => <Row key={o.id} brand={o.brand} line={o.name} ts={o.ts} onRemove={() => props.removePlace(o.id)} />)}
      </Section>
      <Section title="Cards" count={props.cards.length}>
        {props.cards.map(o => <Row key={o.id} brand={o.brand} line={o.program} ts={o.ts} onRemove={() => props.removeCard(o.id)} />)}
      </Section>
      <button onClick={props.reset} style={{ ...ghost, minHeight: 44 }}>Reset demo</button>
    </div>
  );
}
