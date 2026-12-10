import type { CSSProperties } from 'react';
import { T } from '../lib/theme';

export const primary: CSSProperties = { background: T.orange, color: '#fff', border: 'none', borderRadius: 12, padding: '10px 16px', fontWeight: 800, fontSize: 15, cursor: 'pointer', minHeight: 44 };
export const ghost: CSSProperties = { background: T.surface2, color: T.text, border: `1px solid ${T.border}`, borderRadius: 12, padding: '8px 12px', fontWeight: 700, fontSize: 14, cursor: 'pointer', minHeight: 44 };
export const green: CSSProperties = { background: T.green, color: '#04210f', border: 'none', borderRadius: 12, padding: '10px 16px', fontWeight: 800, fontSize: 15, cursor: 'pointer', minHeight: 44 };
export const card: CSSProperties = { background: T.surface, border: `1px solid ${T.border}`, borderRadius: 14, padding: 12, marginBottom: 10, animation: 'loopIn .35s ease-out' };
export const label: CSSProperties = { fontSize: 12, fontWeight: 800, color: T.muted, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6 };
export const chip = (color: string): CSSProperties => ({ display: 'inline-block', fontSize: 12, fontWeight: 800, color: '#0d0f14', background: color, borderRadius: 8, padding: '2px 8px' });
