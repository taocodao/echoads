import type { ReactNode } from 'react';

export const metadata = {
  title: 'Arenza Loyalty Hub demo',
  robots: { index: false, follow: false },
};

export default function HubLayout({ children }: { children: ReactNode }) {
  return <div style={{ height: 'calc(100vh - 57px)', overflowY: 'auto', overflowX: 'hidden', paddingTop: 28, boxSizing: 'border-box' }}>{children}</div>;
}
