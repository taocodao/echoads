import type { ReactNode } from 'react';

export const metadata = {
  title: 'Arenza Program Designer demo',
  robots: { index: false, follow: false },
};

export default function DesignerLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
