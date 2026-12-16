import type { ReactNode } from 'react';
import { BackHome } from '../components/BackHome';

export default function Layout({ children }: { children: ReactNode }) {
  return (<>{children}<BackHome /></>);
}
