'use client';
/**
 * WalletTab.tsx — Arenza Points wallet + QR member card
 * iOS equivalent: WalletView + QRCodeView (SwiftUI)
 */
import { useState } from 'react';
import { MemberQRCard } from './MemberQRCard';
import { LocalPassFlow } from './LocalPassFlow';

const T = {
  bg: '#0d0f14', surface: '#141720', surface2: '#1a1e2a',
  border: 'rgba(255,255,255,0.08)', text: '#f0f2ff', muted: '#8892b0',
  faint: '#4a5568', orange: '#ff6b35', teal: '#00c9b1',
  gold: '#ffc107', green: '#22c55e', purple: '#7c3aed',
};

interface WalletTabProps {
  points: number;
  claimedCoupons: { businessName: string; offer: string; code?: string; claimedAt: number }[];
  joinedClubs: { businessName: string; cardName: string; emoji: string; joinedAt: number }[];
}

const SECTIONS = [
  { key: 'pass' as const,    label: '🎫 Pass'     },
  { key: 'qr' as const,      label: '📲 My QR'    },
  { key: 'points' as const,  label: '🏅 Badges'   },
  { key: 'coupons' as const, label: '🏷 Coupons'  },
  { key: 'cards' as const,   label: '🪪 Cards'    },
];
type Section = typeof SECTIONS[number]['key'];

const BADGES = [
  { name: 'Rookie', emoji: '🥉', at: 500 },
  { name: 'Starter', emoji: '🎽', at: 1000 },
  { name: 'Superfan', emoji: '📣', at: 2000 },
  { name: 'Hall of Fame', emoji: '🏆', at: 5000 },
];

export function WalletTab({ points, claimedCoupons, joinedClubs }: WalletTabProps) {
  const [activeSection, setActiveSection] = useState<Section>('pass');

  return (
    <div style={{ height: '100%', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 10 }}>

      {/* Header */}
      <div style={{ fontSize: 11, fontWeight: 700, color: T.orange, textTransform: 'uppercase', letterSpacing: '.08em' }}>
        💳 Wallet & Play Score
      </div>

      {/* Points balance card */}
      <div style={{
        padding: '14px 16px',
        background: `linear-gradient(135deg, ${T.orange}22, ${T.purple}22)`,
        border: `1px solid ${T.orange}44`, borderRadius: 14,
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      }}>
        <div>
          <div style={{ fontSize: 9, color: T.muted, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 4 }}>
            Play Score
          </div>
          <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 34, fontWeight: 900, color: T.gold, lineHeight: 1 }}>
            {points.toLocaleString()}
          </div>
          <div style={{ fontSize: 9, color: T.muted, marginTop: 4 }}>
            Leaderboard score only. It is never spent and never turns into rewards.
          </div>
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 32 }}>🏆</div>
          <div style={{ fontSize: 9, color: T.muted }}>Play Score</div>
        </div>
      </div>

      {/* Section tabs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 4 }}>
        {SECTIONS.map(s => (
          <button key={s.key} onClick={() => setActiveSection(s.key)} style={{
            padding: '6px 2px', borderRadius: 8, fontSize: 9, fontWeight: 700,
            border: `1px solid ${activeSection === s.key ? T.orange : T.border}`,
            background: activeSection === s.key ? `${T.orange}18` : 'transparent',
            color: activeSection === s.key ? T.orange : T.muted, cursor: 'pointer',
          }}>{s.label}</button>
        ))}
      </div>

      {/* ── Local Pass (claim, Wallet, counter, confirm) ── */}
      {activeSection === 'pass' && <LocalPassFlow />}

      {/* ── QR Member Card ── */}
      {activeSection === 'qr' && (
        <div>
          <MemberQRCard points={points} />
          <div style={{ marginTop: 12, textAlign: 'center' }}>
            <div style={{ fontSize: 9, color: T.faint, marginBottom: 6 }}>Business staff?</div>
            <a href="/scanner" target="_blank" rel="noopener noreferrer" style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              padding: '7px 14px', borderRadius: 8, fontSize: 10, fontWeight: 700,
              border: `1px solid ${T.teal}44`, color: T.teal, textDecoration: 'none',
              background: `${T.teal}11`,
            }}>
              📷 Open Business Scanner →
            </a>
          </div>
        </div>
      )}

      {/* ── Play Score badges (display only, nothing is spent) ── */}
      {activeSection === 'points' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ fontSize: 9, color: T.muted, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            Play Score Badges
          </div>
          <div style={{ fontSize: 9, color: T.faint, lineHeight: 1.4 }}>
            Badges show on the leaderboard. The leaderboard resets every game. Badges carry no cash value and are not store rewards. Store rewards come only from confirmed purchases on the Pass tab. Badges such as Game Night Regular, earned from purchases on the Pass tab, unlock small perks like a reserved seat.
          </div>
          {BADGES.map(b => {
            const got = points >= b.at;
            return (
              <div key={b.name} style={{
                padding: '10px 12px', background: T.surface,
                border: `1px solid ${got ? T.gold : T.border}55`,
                borderRadius: 10, display: 'flex', alignItems: 'center', gap: 10,
                opacity: got ? 1 : 0.55,
              }}>
                <span style={{ fontSize: 22 }}>{b.emoji}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: T.text }}>{b.name}</div>
                  <div style={{ fontSize: 9, color: T.muted }}>{b.at.toLocaleString()} Play Score</div>
                </div>
                <div style={{ fontSize: 9, fontWeight: 700, color: got ? T.gold : T.faint, whiteSpace: 'nowrap' }}>{got ? 'Earned' : `${Math.max(0, b.at - points).toLocaleString()} to go`}</div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── Claimed coupons ── */}
      {activeSection === 'coupons' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {claimedCoupons.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '30px 0', color: T.muted }}>
              <div style={{ fontSize: 28, marginBottom: 8 }}>🎟</div>
              <div style={{ fontSize: 11 }}>No coupons claimed yet</div>
              <div style={{ fontSize: 9, color: T.faint, marginTop: 4 }}>Claim deals from ad cards to see them here</div>
            </div>
          ) : claimedCoupons.map((c, i) => (
            <div key={i} style={{ padding: '10px 12px', background: T.surface, border: `1px solid ${T.green}33`, borderRadius: 10 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: T.text }}>{c.businessName}</div>
              <div style={{ fontSize: 10, color: T.muted, marginBottom: 6 }}>{c.offer}</div>
              {c.code && (
                <div style={{
                  display: 'inline-block', padding: '3px 10px',
                  background: `${T.green}18`, border: `1px solid ${T.green}44`,
                  borderRadius: 99, fontFamily: 'JetBrains Mono, monospace',
                  fontSize: 10, fontWeight: 700, color: T.green,
                }}>{c.code}</div>
              )}
              <div style={{ fontSize: 8, color: T.faint, marginTop: 4 }}>
                📲 Show QR at counter, staff scans it
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Loyalty cards ── */}
      {activeSection === 'cards' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {joinedClubs.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '30px 0', color: T.muted }}>
              <div style={{ fontSize: 28, marginBottom: 8 }}>🪪</div>
              <div style={{ fontSize: 11 }}>No loyalty cards yet</div>
              <div style={{ fontSize: 9, color: T.faint, marginTop: 4 }}>Join business clubs to unlock guaranteed rewards</div>
            </div>
          ) : joinedClubs.map((c, i) => (
            <div key={i} style={{
              padding: '12px 14px',
              background: `linear-gradient(135deg, ${T.purple}22, ${T.surface2})`,
              border: `1px solid ${T.purple}44`, borderRadius: 12,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <span style={{ fontSize: 22 }}>{c.emoji}</span>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: T.text }}>{c.cardName}</div>
                  <div style={{ fontSize: 9, color: T.muted }}>{c.businessName} · Member</div>
                </div>
                <span style={{ marginLeft: 'auto', fontSize: 16 }}>⭐</span>
              </div>
              <div style={{ fontSize: 9, color: T.faint }}>
                📲 Show QR at {c.businessName} so staff can confirm your purchase
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
