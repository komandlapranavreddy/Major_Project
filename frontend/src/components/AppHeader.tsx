import type { ReactNode } from 'react';
import { ProductNav } from '@/components/ProductNav';

export function AppHeader({ center }: { center?: ReactNode }) {
  return <><ProductNav />{center && <div className="mx-auto flex max-w-7xl justify-center px-4 py-2">{center}</div>}</>;
}
