'use client';
import { ReactNode } from 'react';
import { usePathname } from 'next/navigation';

// Override the root layout's <main> padding for the game page
export default function GameLayout({ children }: { children: ReactNode }) {
  const path = usePathname() || '';
  // The Loyalty Hub demo has its own back button in its control bar.
  const showBack = !path.startsWith('/game/hub');
  return (
    <div style={{ margin: '-2rem', overflow: 'hidden', height: 'calc(100vh - 57px)' }}>
      {children}
      {showBack && (
        <a href="/" style={{ position: 'fixed', left: 12, bottom: 12, zIndex: 60, background: 'rgba(20,23,32,.92)', color: '#f0f2ff', border: '1px solid rgba(255,255,255,.18)', borderRadius: 999, padding: '8px 14px', fontWeight: 700, fontSize: 13, textDecoration: 'none', fontFamily: 'system-ui, sans-serif' }}>&larr; Back to home</a>
      )}
    </div>
  );
}
