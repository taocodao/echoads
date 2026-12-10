import type { ReactNode } from 'react';

export const metadata = {
  title: 'Arenza game night demo',
  robots: { index: false, follow: false },
};

export default function LoopLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
