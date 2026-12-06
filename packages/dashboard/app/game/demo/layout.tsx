import type { ReactNode } from 'react';

export const metadata = {
  title: 'Arenza demo',
  robots: { index: false, follow: false },
};

export default function DemoLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
